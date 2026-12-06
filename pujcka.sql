alter table koruna.accounts add column debt bigint not null default 0 check(debt between 0 and 9999999999);
create function public.koruna_loan(units bigint, borrow boolean, token uuid)
returns void language plpgsql security definer set search_path='' as $$
declare mine koruna.accounts; prior koruna.moves; payer text; payee text; delta bigint;
begin
  if units is null or units not between 1 and 9999999999 or borrow is null or token is null then raise exception 'Neplatná částka.'; end if;
  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  payer:=case when borrow then '#loan' else mine.name end;
  payee:=case when borrow then mine.name else '#loan' end;
  select * into prior from koruna.moves where id=token;
  if found then
    if prior.sender=payer and prior.recipient=payee and prior.amount=units then return; end if;
    raise exception 'Neplatné potvrzení.';
  end if;
  if borrow and mine.debt>0 then raise exception 'Nejdřív splať aktuální půjčku.'; end if;
  if not borrow and units>mine.debt then raise exception 'Splátka přesahuje zbývající dluh.'; end if;
  delta:=case when borrow then units else -units end;
  if mine.balance+delta not between 0 and 9007199254740991 then raise exception 'Zkontroluj zůstatek běžného účtu.'; end if;
  update koruna.accounts set balance=balance+delta,debt=debt+delta where owner=mine.owner;
  insert into koruna.moves(id,sender,recipient,amount) values(token,payer,payee,units);
end $$;
revoke all on function public.koruna_loan(bigint,boolean,uuid) from public,anon;
grant execute on function public.koruna_loan(bigint,boolean,uuid) to authenticated;
