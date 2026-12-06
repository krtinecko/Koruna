create function public.koruna_close_savings(pocket uuid,token uuid)
returns void language plpgsql security definer set search_path='' as $$
declare
  mine koruna.accounts;
  saved jsonb;
  units bigint;
  label text;
begin
  if auth.uid() is null or pocket is null or token is null then
    raise exception 'Neplatný požadavek.';
  end if;
  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  saved:=mine.savings->pocket::text;
  -- A repeated close has no effect, including after a lost response.
  if saved is null then return; end if;
  units:=(saved->>'balance')::bigint;
  if units<0 or mine.balance+units>9007199254740991 then raise exception 'Neplatný zůstatek.'; end if;
  if exists(select from koruna.moves where id=token) then raise exception 'Neplatné potvrzení.'; end if;
  update koruna.accounts set balance=balance+units,savings=savings-pocket::text where owner=mine.owner;
  if units>0 then
    label:='#save:'||pocket::text||':'||(saved->>'title');
    insert into koruna.moves(id,sender,recipient,amount) values(token,label,mine.name,units);
  end if;
end $$;
revoke all on function public.koruna_close_savings(uuid,uuid) from public,anon;
grant execute on function public.koruna_close_savings(uuid,uuid) to authenticated;
