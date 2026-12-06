create or replace function public.koruna_avatar(choice text)
returns void language plpgsql security definer set search_path='' as $$
declare photo bytea;
begin
  if choice is null then raise exception 'Vyber profilovku.'; end if;
  if choice not in ('initials','fox','panda','cat','owl','bear') then
    if length(choice)>131095 or left(choice,23)<>'data:image/jpeg;base64,' then
      raise exception 'Použij malou JPEG profilovku.';
    end if;
    photo:=decode(substr(choice,24),'base64');
    if octet_length(photo)<4 or substring(photo from 1 for 3)<>decode('ffd8ff','hex')
       or substring(photo from octet_length(photo)-1 for 2)<>decode('ffd9','hex') then
      raise exception 'Neplatná JPEG profilovka.';
    end if;
  end if;
  update koruna.accounts set avatar=choice where owner=auth.uid();
  if not found then raise exception 'Účet nenalezen.'; end if;
end $$;
revoke all on function public.koruna_avatar(text) from public,anon;
grant execute on function public.koruna_avatar(text) to authenticated;
