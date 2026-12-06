begin;
create or replace function public.koruna_set_balance(desired bigint, expected bigint, token uuid)
returns void language plpgsql security definer set search_path='' as $$
declare
  mine koruna.accounts;
  previous koruna.moves;
  difference bigint;
  payer text;
  payee text;
begin
  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  if desired is null or desired not between 0 and 9999999999 or expected is null or expected not between 0 and 9007199254740991 or token is null then
    raise exception 'Neplatný zůstatek.';
  end if;
  difference := desired - expected;
  payer := case when difference > 0 then '#sim' else mine.name end;
  payee := case when difference > 0 then mine.name else '#sim' end;
  select * into previous from koruna.moves where id=token;
  if found then
    if previous.sender=payer and previous.recipient=payee and previous.amount=abs(difference) then return; end if;
    raise exception 'Neplatné potvrzení změny.';
  end if;
  if mine.balance <> expected then raise exception 'Zůstatek se mezitím změnil. Obnov přehled a zkus to znovu.'; end if;
  if difference=0 then return; end if;
  update koruna.accounts set balance=desired where owner=mine.owner;
  insert into koruna.moves(id,sender,recipient,amount) values(token,payer,payee,abs(difference));
end $$;
revoke all on function public.koruna_set_balance(bigint,bigint,uuid) from public,anon;
grant execute on function public.koruna_set_balance(bigint,bigint,uuid) to authenticated;
commit;
