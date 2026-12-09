-- ════════════════════════════════════════════════════════════════════════
--  Row-level security + storage buckets
--  Roles: super_admin (everything, manages users) · editor (all content,
--  moderation) · contributor (signed-in visitor; may submit & favourite).
--  Anonymous visitors: read published content, submit contributions.
-- ════════════════════════════════════════════════════════════════════════

alter table public.users              enable row level security;
alter table public.sources            enable row level security;
alter table public.artists            enable row level security;
alter table public.related_artists    enable row level security;
alter table public.albums             enable row level security;
alter table public.songs              enable row level security;
alter table public.lyrics             enable row level security;
alter table public.translations       enable row level security;
alter table public.lyric_annotations  enable row level security;
alter table public.vocabulary         enable row level security;
alter table public.categories         enable row level security;
alter table public.song_categories    enable row level security;
alter table public.content_references enable row level security;
alter table public.submissions        enable row level security;
alter table public.editorial_articles enable row level security;
alter table public.reels              enable row level security;
alter table public.favorites          enable row level security;
alter table public.playlists          enable row level security;
alter table public.playlist_songs     enable row level security;
alter table public.revisions          enable row level security;

-- users ------------------------------------------------------------------
drop policy if exists users_self_read on public.users;
create policy users_self_read on public.users for select
  using (id = auth.uid() or public.is_editor());
drop policy if exists users_self_update on public.users;
create policy users_self_update on public.users for update
  using (id = auth.uid()) with check (id = auth.uid() and role = public.app_role());  -- users cannot promote themselves
drop policy if exists users_admin_all on public.users;
create policy users_admin_all on public.users for all
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Public-read, editor-write catalogue tables ------------------------------
do $$
declare t text;
begin
  foreach t in array array['sources','artists','related_artists','albums','songs','lyric_annotations',
                           'vocabulary','categories','song_categories','content_references']
  loop
    execute format('drop policy if exists %1$s_public_read on public.%1$s', t);
    execute format('create policy %1$s_public_read on public.%1$s for select using (true)', t);
    execute format('drop policy if exists %1$s_editor_write on public.%1$s', t);
    execute format('create policy %1$s_editor_write on public.%1$s for all using (public.is_editor()) with check (public.is_editor())', t);
  end loop;
end $$;

-- Lyrics & translations: only published rows are public -----------------
drop policy if exists lyrics_public_read on public.lyrics;
create policy lyrics_public_read on public.lyrics for select using (is_published or public.is_editor());
drop policy if exists lyrics_editor_write on public.lyrics;
create policy lyrics_editor_write on public.lyrics for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists translations_public_read on public.translations;
create policy translations_public_read on public.translations for select using (is_published or public.is_editor());
drop policy if exists translations_editor_write on public.translations;
create policy translations_editor_write on public.translations for all using (public.is_editor()) with check (public.is_editor());

-- Editorial articles ------------------------------------------------------
drop policy if exists articles_public_read on public.editorial_articles;
create policy articles_public_read on public.editorial_articles for select using (is_published or public.is_editor());
drop policy if exists articles_editor_write on public.editorial_articles;
create policy articles_editor_write on public.editorial_articles for all using (public.is_editor()) with check (public.is_editor());

-- Reels -------------------------------------------------------------------
drop policy if exists reels_public_read on public.reels;
create policy reels_public_read on public.reels for select using (status = 'published' or public.is_editor());
drop policy if exists reels_editor_write on public.reels;
create policy reels_editor_write on public.reels for all using (public.is_editor()) with check (public.is_editor());

-- Submissions: anyone may create; only editors read/moderate --------------
drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions for insert
  with check (status = 'pending' and reviewed_by is null and (submitted_by is null or submitted_by = auth.uid()));
drop policy if exists submissions_own_read on public.submissions;
create policy submissions_own_read on public.submissions for select
  using (submitted_by = auth.uid() or public.is_editor());
drop policy if exists submissions_editor_update on public.submissions;
create policy submissions_editor_update on public.submissions for update
  using (public.is_editor()) with check (public.is_editor());
drop policy if exists submissions_admin_delete on public.submissions;
create policy submissions_admin_delete on public.submissions for delete using (public.is_super_admin());

-- Favorites: private per user ---------------------------------------------
drop policy if exists favorites_own on public.favorites;
create policy favorites_own on public.favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Playlists: curated ones public; personal ones private --------------------
drop policy if exists playlists_read on public.playlists;
create policy playlists_read on public.playlists for select using (is_curated or owner_id = auth.uid() or public.is_editor());
drop policy if exists playlists_owner_write on public.playlists;
create policy playlists_owner_write on public.playlists for all
  using (owner_id = auth.uid() or public.is_editor())
  with check ((owner_id = auth.uid() and not is_curated) or public.is_editor());

drop policy if exists playlist_songs_read on public.playlist_songs;
create policy playlist_songs_read on public.playlist_songs for select using (
  exists (select 1 from public.playlists p where p.id = playlist_id and (p.is_curated or p.owner_id = auth.uid() or public.is_editor())));
drop policy if exists playlist_songs_write on public.playlist_songs;
create policy playlist_songs_write on public.playlist_songs for all using (
  exists (select 1 from public.playlists p where p.id = playlist_id and (p.owner_id = auth.uid() or public.is_editor())))
  with check (
  exists (select 1 from public.playlists p where p.id = playlist_id and (p.owner_id = auth.uid() or public.is_editor())));

-- Revisions: editors read; written only by trigger ------------------------
drop policy if exists revisions_editor_read on public.revisions;
create policy revisions_editor_read on public.revisions for select using (public.is_editor());

-- ─── Storage ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public) values
  ('artist-portraits', 'artist-portraits', true),
  ('album-artwork',    'album-artwork',    true),
  ('archive-photos',   'archive-photos',   true),
  ('submission-files', 'submission-files', false)
on conflict (id) do nothing;

drop policy if exists "public read media" on storage.objects;
create policy "public read media" on storage.objects for select
  using (bucket_id in ('artist-portraits','album-artwork','archive-photos'));

drop policy if exists "editors manage media" on storage.objects;
create policy "editors manage media" on storage.objects for all
  using (bucket_id in ('artist-portraits','album-artwork','archive-photos','submission-files') and public.is_editor())
  with check (bucket_id in ('artist-portraits','album-artwork','archive-photos','submission-files') and public.is_editor());

drop policy if exists "anyone uploads submission files" on storage.objects;
create policy "anyone uploads submission files" on storage.objects for insert
  with check (bucket_id = 'submission-files');
