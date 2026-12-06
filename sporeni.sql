alter table koruna.accounts add column savings jsonb not null default '{}'::jsonb;

create function public.koruna_open_savings(pocket uuid,title text)
returns void language plpgsql security definer set search_path='' as $$
declare mine koruna.accounts;
begin
  if pocket is null or title is null or length(trim(title)) not between 1 and 32 then
    raise exception 'Zadej název spoření (1–32 znaků).';
  end if;
  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  if mine.savings ? pocket::text then
    if mine.savings->pocket::text->>'title'=trim(title) then return; end if;
    raise exception 'Podúčet již existuje.';
  end if;
  update koruna.accounts set savings=savings||jsonb_build_object(pocket::text,
    jsonb_build_object('id',pocket,'title',trim(title),'balance',0)) where owner=mine.owner;
end $$;

create function public.koruna_move_savings(pocket uuid,units bigint,deposit boolean,token uuid)
returns void language plpgsql security definer set search_path='' as $$
declare
  mine koruna.accounts;
  saved jsonb;
  delta bigint;
  payer text;
  payee text;
  label text;
  before_move koruna.moves;
begin
  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  saved := mine.savings->pocket::text;
  if saved is null or units is null or units not between 1 and 9999999999 or token is null or deposit is null then
    raise exception 'Zkontroluj spořicí účet a částku.';
  end if;
  label := '#save:'||pocket::text||':'||(saved->>'title');
  payer := case when deposit then mine.name else label end;
  payee := case when deposit then label else mine.name end;
  select * into before_move from koruna.moves where id=token;
  if found then
    if before_move.sender=payer and before_move.recipient=payee and before_move.amount=units then return; end if;
    raise exception 'Neplatné potvrzení převodu.';
  end if;
  delta := case when deposit then units else -units end;
  if mine.balance-delta not between 0 and 9007199254740991 or
     (saved->>'balance')::bigint+delta not between 0 and 9007199254740991 then
    raise exception 'Zkontroluj dostupný zůstatek.';
  end if;
  update koruna.accounts set balance=balance-delta,savings=jsonb_set(savings,array[pocket::text,'balance'],
    to_jsonb((saved->>'balance')::bigint+delta)) where owner=mine.owner;
  insert into koruna.moves(id,sender,recipient,amount) values(token,payer,payee,units);
end $$;
revoke all on function public.koruna_open_savings(uuid,text),public.koruna_move_savings(uuid,bigint,boolean,uuid) from public,anon;
grant execute on function public.koruna_open_savings(uuid,text),public.koruna_move_savings(uuid,bigint,boolean,uuid) to authenticated;
