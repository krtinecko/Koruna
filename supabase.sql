-- Spusť jednou v prázdném projektu Supabase.
begin;
create schema koruna;
revoke all on schema koruna from public, anon, authenticated;
create table koruna.accounts (
  owner uuid primary key references auth.users(id) on delete cascade,
  name text unique not null check(name ~ '^[a-z][a-z0-9_]{2,19}$' and name <> 'koruna'),
  balance bigint not null default 1000000 check(balance between 0 and 9007199254740991),
  card text unique not null default ('SIM-' || gen_random_uuid()::text),
  frozen boolean not null default false
);
create table koruna.moves (
  id uuid primary key default gen_random_uuid(),
  sender text not null, recipient text not null, amount bigint not null check(amount>0),
  created timestamptz not null default now()
);
create function koruna.signup() returns trigger language plpgsql security definer set search_path='' as $$
declare nickname text := new.raw_user_meta_data->>'nickname';
begin
  insert into koruna.accounts(owner,name) values(new.id,nickname);
  insert into koruna.moves(sender,recipient,amount) values('koruna',nickname,1000000);
  return new;
end $$;
create trigger koruna_signup after insert on auth.users for each row execute function koruna.signup();
create function public.koruna_wallet() returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('account', to_jsonb(a)-'owner','history', coalesce((
    select jsonb_agg(jsonb_build_object('id',id,'from',sender,'to',recipient,'amount',amount,'time',created) order by created desc,id)
    from koruna.moves where sender=a.name or recipient=a.name),'[]'::jsonb))
  from koruna.accounts a where owner=auth.uid()
$$;
create function public.koruna_send(target text, units bigint, token uuid) returns void language plpgsql security definer set search_path='' as $$
declare me text; prior koruna.moves;
begin
  select name into strict me from koruna.accounts where owner=auth.uid();
  if units is null or units not between 1 and 9999999999 or target is null or target=me then raise exception 'Zkontroluj částku a příjemce.'; end if;
  perform 1 from koruna.accounts where name in(me,target) order by name for update;
  select * into prior from koruna.moves where id=token;
  if found then
    if prior.sender=me and prior.recipient=target and prior.amount=units then return; end if;
    raise exception 'Neplatný identifikátor převodu.';
  end if;
  if not exists(select 1 from koruna.accounts where name=target) then raise exception 'Účet příjemce neexistuje.'; end if;
  update koruna.accounts set balance=balance-units where name=me and balance>=units;
  if not found then raise exception 'Nedostatek virtuálních prostředků.'; end if;
  update koruna.accounts set balance=balance+units where name=target;
  insert into koruna.moves(id,sender,recipient,amount) values(token,me,target,units);
end $$;
create function public.koruna_card(paused boolean) returns void language sql security definer set search_path='' as $$
  update koruna.accounts set frozen=paused where owner=auth.uid()
$$;
revoke all on function public.koruna_wallet(),public.koruna_send(text,bigint,uuid),public.koruna_card(boolean) from public,anon;
grant execute on function public.koruna_wallet(),public.koruna_send(text,bigint,uuid),public.koruna_card(boolean) to authenticated;
commit;
