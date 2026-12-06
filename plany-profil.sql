alter table koruna.accounts add column avatar text not null default 'initials', add column loan_plan jsonb;
create function public.koruna_avatar(choice text) returns void language plpgsql security definer set search_path='' as $$
begin
  if choice is null or choice not in ('initials','fox','panda','cat','owl','bear') then raise exception 'Neplatný avatar.'; end if;
  update koruna.accounts set avatar=choice where owner=auth.uid();
  if not found then raise exception 'Účet nenalezen.'; end if;
end $$;

create function public.koruna_planned_loan(units bigint, months integer, token uuid) returns void
language plpgsql security definer set search_path='' as $$
declare mine koruna.accounts; repeated boolean;
begin
  if months is null or months not in (3,6,12) or units < months then raise exception 'Zkontroluj částku a délku splácení.'; end if;
  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  select exists(select from koruna.moves where id=token) into repeated;
  perform public.koruna_loan(units,true,token);
  if not repeated then
    update koruna.accounts set loan_plan=jsonb_build_object('id',token,'principal',units,'months',months,'start',(now() at time zone 'UTC')::date) where owner=mine.owner;
  end if;
end $$;
revoke all on function public.koruna_avatar(text),public.koruna_planned_loan(bigint,integer,uuid) from public,anon;
grant execute on function public.koruna_avatar(text),public.koruna_planned_loan(bigint,integer,uuid) to authenticated;
