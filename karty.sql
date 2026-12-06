-- Spusť v existujícím projektu Koruna po supabase.sql.
begin;
alter table koruna.accounts add column if not exists cards jsonb not null default '{}'::jsonb;

create or replace function public.koruna_add_card(token uuid, scheme text, shade text, title text)
returns void language plpgsql security definer set search_path='' as $$
declare
  card_id text := 'SIM-' || token::text;
  saved jsonb;
  collection jsonb;
begin
  if token is null or scheme is null or scheme not in ('Visa','Mastercard','American Express')
    or shade is null or shade not in ('ocean','plum','graphite')
    or title is null or length(trim(title)) not between 1 and 32 then
    raise exception 'Zkontroluj typ, barvu a název karty.';
  end if;
  select cards into strict collection from koruna.accounts where owner=auth.uid() for update;
  saved := collection -> card_id;
  if saved is not null then
    if saved->>'scheme'=scheme and saved->>'shade'=shade and saved->>'title'=trim(title) then return; end if;
    raise exception 'Tento požadavek již byl použit.';
  end if;
  update koruna.accounts set cards=cards || jsonb_build_object(card_id,
    jsonb_build_object('id',card_id,'scheme',scheme,'shade',shade,'title',trim(title),'frozen',false,'created',now()))
    where owner=auth.uid();
end $$;

create or replace function public.koruna_pause_extra_card(card_id text, paused boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if paused is null then raise exception 'Neplatný stav.'; end if;
  update koruna.accounts set cards=jsonb_set(cards,array[card_id,'frozen'],to_jsonb(paused))
  where owner=auth.uid() and cards ? card_id;
  if not found then raise exception 'Karta nenalezena.'; end if;
end $$;
revoke all on function public.koruna_add_card(uuid,text,text,text),public.koruna_pause_extra_card(text,boolean) from public, anon;
grant execute on function public.koruna_add_card(uuid,text,text,text),public.koruna_pause_extra_card(text,boolean) to authenticated;
commit;
