-- ════════════════════════════════════════════════════════════════════════
--  Short excerpts: quoted for commentary and translation only.
--  Enforced in the database so no client (admin UI, API, SQL editor) can
--  store a longer passage under the short_excerpt rights basis.
--  Keep in sync with MAX_EXCERPT_LINES in lib/utils.ts.
-- ════════════════════════════════════════════════════════════════════════

alter table public.lyrics drop constraint if exists lyrics_short_excerpt_limit;
alter table public.lyrics add constraint lyrics_short_excerpt_limit
  check (rights <> 'short_excerpt' or (jsonb_array_length(lines) between 1 and 2 and external_url is not null));

-- Translations of an excerpt may not be longer than the excerpt itself.
create or replace function private.check_translation_length() returns trigger
language plpgsql security definer set search_path = public as $$
declare src public.lyrics%rowtype;
begin
  select * into src from public.lyrics where id = new.lyric_id;
  if src.rights = 'short_excerpt' and jsonb_array_length(new.lines) > jsonb_array_length(src.lines) then
    raise exception 'Translation of a short excerpt cannot be longer than the excerpt (% lines)', jsonb_array_length(src.lines);
  end if;
  return new;
end $$;
revoke execute on function private.check_translation_length() from public, anon, authenticated;

drop trigger if exists translations_excerpt_length on public.translations;
create trigger translations_excerpt_length before insert or update on public.translations
  for each row execute function private.check_translation_length();

-- Fast lookup of excerpts for the lyrics search page.
create index if not exists lyrics_rights_idx on public.lyrics(rights) where is_published;
