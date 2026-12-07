-- Odebrání virtuálních karet včetně původní karty existujícího účtu.
alter table koruna.accounts add column primary_card_removed boolean not null default false;

create function public.koruna_remove_card(card_id text)
returns void language plpgsql security definer set search_path='' as $$
declare
  mine koruna.accounts;
begin
  if auth.uid() is null or card_id is null or card_id='' then
    raise exception 'Neplatný požadavek.';
  end if;

  select * into strict mine from koruna.accounts where owner=auth.uid() for update;
  if mine.card=card_id then
    -- Zachovej původní identifikátor kvůli kompatibilitě se staršími verzemi aplikace.
    update koruna.accounts set primary_card_removed=true,frozen=true
      where owner=mine.owner and not primary_card_removed;
  elsif mine.cards ? card_id then
    update koruna.accounts set cards=cards-card_id where owner=mine.owner;
  end if;
end $$;

create or replace function public.koruna_card(paused boolean)
returns void language sql security definer set search_path='' as $$
  update koruna.accounts set frozen=paused
    where owner=auth.uid() and not primary_card_removed;
$$;

revoke all on function public.koruna_remove_card(text) from public,anon;
grant execute on function public.koruna_remove_card(text) to authenticated;
