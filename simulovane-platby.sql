begin;

create schema if not exists koruna_rpc;
revoke all on schema koruna_rpc from public, anon, authenticated;
grant usage on schema koruna_rpc to authenticated;

create or replace function koruna_rpc.simulate_payment(
  recipient_kind text, recipient_name text, logo text, units bigint, token uuid
) returns void language plpgsql security definer set search_path='' as $$
declare
  mine koruna.accounts;
  previous koruna.moves;
  destination text;
begin
  recipient_name := btrim(recipient_name);
  if recipient_kind is null or recipient_kind not in ('merchant','person')
    or recipient_name is null or char_length(recipient_name) not between 1 and 48
    or recipient_name ~ '[[:cntrl:]]' or logo is null or logo !~ '^[a-z0-9-]{1,32}$'
    or units is null or units not between 1 and 9999999999 or token is null then
    raise exception 'Zkontroluj částku a simulovaného příjemce.';
  end if;

  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  destination := '#demo:' || recipient_kind || ':' || logo || ':' || recipient_name;

  select * into previous from koruna.moves where id=token;
  if found then
    if previous.sender=mine.name and previous.recipient=destination and previous.amount=units then return; end if;
    raise exception 'Neplatné potvrzení simulované platby.';
  end if;

  if mine.balance<units then raise exception 'Nedostatek virtuálních prostředků.'; end if;
  update koruna.accounts set balance=balance-units where owner=mine.owner;
  insert into koruna.moves(id,sender,recipient,amount) values(token,mine.name,destination,units);
end $$;

revoke all on function koruna_rpc.simulate_payment(text,text,text,bigint,uuid) from public,anon;
grant execute on function koruna_rpc.simulate_payment(text,text,text,bigint,uuid) to authenticated;

create or replace function public.koruna_simulate_payment(
  recipient_kind text, recipient_name text, logo text, units bigint, token uuid
) returns void language sql security invoker set search_path='' as $$
  select koruna_rpc.simulate_payment(recipient_kind,recipient_name,logo,units,token)
$$;

revoke all on function public.koruna_simulate_payment(text,text,text,bigint,uuid) from public,anon;
grant execute on function public.koruna_simulate_payment(text,text,text,bigint,uuid) to authenticated;

commit;
