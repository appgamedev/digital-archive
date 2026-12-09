-- ════════════════════════════════════════════════════════════════════════
--  ፍቕሪ — Eritrean Love Music Archive · core schema
--  Postgres / Supabase. Run with `supabase db push` or paste into SQL editor.
-- ════════════════════════════════════════════════════════════════════════

-- Supabase convention: extensions live in the `extensions` schema.
create schema if not exists extensions;
create extension if not exists "pgcrypto" with schema extensions;
create extension if not exists "pg_trgm"  with schema extensions;
create extension if not exists "unaccent" with schema extensions;

-- ─── Enums ──────────────────────────────────────────────────────────────
do $$ begin
  create type public.user_role as enum ('super_admin', 'editor', 'contributor');
exception when duplicate_object then null; end $$;

do $$ begin
  -- VERIFIED · COMMUNITY SUBMITTED · NEEDS REVIEW (archival standard, §16)
  create type public.verification_status as enum ('verified', 'community_submitted', 'needs_review');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lyric_rights as enum (
    'owned_by_submitter',   -- submitter is the rights holder
    'licensed',             -- written permission from rights holder on file
    'public_domain',
    'short_excerpt',        -- brief excerpt for commentary
    'link_only'             -- no text stored; link to an authorized source
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_type as enum (
    'missing_song', 'artist_info', 'song_correction', 'lyrics', 'translation',
    'historical_photo', 'audio_reference', 'personal_memory'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_status as enum ('pending', 'approved', 'rejected', 'needs_info');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.singer_gender as enum ('male', 'female', 'group', 'unknown');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.era as enum ('classic', 'contemporary');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sound as enum ('traditional', 'modern', 'fusion');
exception when duplicate_object then null; end $$;

-- ─── Helpers ────────────────────────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- ─── users (profiles linked to auth.users) ──────────────────────────────
create table if not exists public.users (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  display_name  text,
  role          public.user_role not null default 'contributor',
  bio           text,
  speaks_tigrinya boolean not null default false,   -- qualified reviewers for translations
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Role lookup used by RLS. SECURITY DEFINER so policies can read users table.
create or replace function public.app_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('editor','super_admin') from public.users where id = auth.uid()), false)
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from public.users where id = auth.uid()), false)
$$;

-- Auto-create profile on sign-up. The first user ever becomes super_admin.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, display_name, role)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    case when (select count(*) from public.users) = 0 then 'super_admin'::public.user_role
         else 'contributor'::public.user_role end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── sources (bibliography) ─────────────────────────────────────────────
create table if not exists public.sources (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  source_type    text not null default 'other'
                 check (source_type in ('book','article','interview','liner_notes','recording','broadcast','website','archive','oral_history','other')),
  author         text,
  publisher      text,
  url            text,
  published_on   text,             -- free text: archival dates are often partial ("c. 1975")
  accessed_on    date,
  notes          text,
  created_by     uuid references public.users(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ─── artists ────────────────────────────────────────────────────────────
create table if not exists public.artists (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  name_en             text not null,
  name_ti             text,
  name_translit       text,
  gender              public.singer_gender not null default 'unknown',
  birth_year          int,
  death_year          int,
  active_from         int,
  active_to           int,
  hometown            text,
  biography           text,
  musical_history     text,
  portrait_url        text,
  portrait_credit     text,
  portrait_license    text,
  is_featured         boolean not null default false,
  verification_status public.verification_status not null default 'needs_review',
  verification_note   text,
  created_by          uuid references public.users(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists public.related_artists (
  artist_id         uuid references public.artists(id) on delete cascade,
  related_artist_id uuid references public.artists(id) on delete cascade,
  note              text,
  primary key (artist_id, related_artist_id),
  check (artist_id <> related_artist_id)
);

-- ─── albums ─────────────────────────────────────────────────────────────
create table if not exists public.albums (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  artist_id           uuid references public.artists(id) on delete set null,
  title_en            text,
  title_ti            text,
  title_translit      text,
  release_year        int,
  label               text,
  format              text,          -- cassette, LP, CD, digital…
  artwork_url         text,
  artwork_credit      text,
  verification_status public.verification_status not null default 'needs_review',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ─── songs ──────────────────────────────────────────────────────────────
create table if not exists public.songs (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  artist_id           uuid not null references public.artists(id) on delete restrict,
  album_id            uuid references public.albums(id) on delete set null,
  title_ti            text not null,
  title_translit      text,
  title_en            text,          -- English title or meaning, only if known
  release_year        int,           -- only if verified
  decade              int check (decade is null or decade % 10 = 0), -- approximate decade when exact year is unknown
  genre               text,
  era                 public.era,
  sound               public.sound,
  description         text,
  history             text,          -- "story behind the song"
  artwork_url         text,
  audio_url           text,          -- authorized audio link only
  audio_source_label  text,          -- e.g. "Official YouTube channel"
  is_featured         boolean not null default false,
  is_popular_classic  boolean not null default false,
  verification_status public.verification_status not null default 'needs_review',
  verification_note   text,
  view_count          int not null default 0,
  created_by          uuid references public.users(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- Generated search document covering Ethiopic, transliteration and English.
  search_doc          tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title_ti,'')), 'A') ||
    setweight(to_tsvector('simple', coalesce(title_translit,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(title_en,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'C')
  ) stored
);

-- ─── lyrics (one row per version; a song may have many) ─────────────────
create table if not exists public.lyrics (
  id                  uuid primary key default gen_random_uuid(),
  song_id             uuid not null references public.songs(id) on delete cascade,
  version_label       text not null default 'Original',   -- e.g. "Studio 1978", "Live"
  script              text not null default 'ethiopic' check (script in ('ethiopic','latin')),
  lines               jsonb not null default '[]'::jsonb, -- array of strings, aligned by index
  rights              public.lyric_rights not null,
  rights_holder       text,
  permission_note     text,          -- how permission was obtained / reference to document
  external_url        text,          -- authorized lyric source (required for link_only)
  source_id           uuid references public.sources(id) on delete set null,
  contributor_name    text,          -- attribution shown publicly
  submitted_by        uuid references public.users(id),
  verification_status public.verification_status not null default 'needs_review',
  is_published        boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (rights <> 'link_only' or external_url is not null),
  check (jsonb_typeof(lines) = 'array')
);

-- ─── translations (English, linked to a lyric version) ──────────────────
create table if not exists public.translations (
  id                  uuid primary key default gen_random_uuid(),
  lyric_id            uuid not null references public.lyrics(id) on delete cascade,
  language            text not null default 'en',
  lines               jsonb not null default '[]'::jsonb,
  translator_name     text,
  is_original_work    boolean not null default true,  -- original translation by contributor
  reviewed_by         uuid references public.users(id), -- qualified Tigrinya speaker
  reviewed_at         timestamptz,
  source_id           uuid references public.sources(id) on delete set null,
  verification_status public.verification_status not null default 'needs_review',
  is_published        boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (jsonb_typeof(lines) = 'array')
);

-- Line-level commentary: metaphors, cultural references, untranslatable words.
create table if not exists public.lyric_annotations (
  id                  uuid primary key default gen_random_uuid(),
  song_id             uuid not null references public.songs(id) on delete cascade,
  line_index          int,           -- null = whole-song note
  kind                text not null default 'expression'
                      check (kind in ('expression','metaphor','cultural_reference','emotional_meaning','untranslatable')),
  term_ti             text,
  term_translit       text,
  body                text not null,
  author_name         text,
  verification_status public.verification_status not null default 'needs_review',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ─── vocabulary (Tigrinya Love Dictionary) ──────────────────────────────
create table if not exists public.vocabulary (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  word_ti             text not null,
  translit            text not null,
  meaning_en          text not null,
  pronunciation       text,
  part_of_speech      text,
  example_ti          text,
  example_translit    text,
  example_en          text,
  context             text,
  reviewed_by         uuid references public.users(id),
  verification_status public.verification_status not null default 'needs_review',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ─── categories (romantic themes) ───────────────────────────────────────
create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name_en       text not null,
  name_ti       text not null,
  description   text,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.song_categories (
  song_id      uuid references public.songs(id) on delete cascade,
  category_id  uuid references public.categories(id) on delete cascade,
  curator_note text,
  primary key (song_id, category_id)
);

-- ─── content_references ─────────────────────────────────────────────────
-- ("references" is a reserved word in SQL, so the spec's `references` table
--  is named content_references.) Polymorphic citation: any record → source.
create table if not exists public.content_references (
  id           uuid primary key default gen_random_uuid(),
  source_id    uuid not null references public.sources(id) on delete cascade,
  entity_type  text not null check (entity_type in ('artist','song','album','lyric','translation','vocabulary','article','reel')),
  entity_id    uuid not null,
  field        text,          -- which claim is supported, e.g. 'release_year'
  locator      text,          -- page number, timestamp…
  note         text,
  created_at   timestamptz not null default now()
);
create index if not exists content_references_entity_idx on public.content_references(entity_type, entity_id);

-- ─── submissions (community contributions; always moderated) ────────────
create table if not exists public.submissions (
  id                uuid primary key default gen_random_uuid(),
  type              public.submission_type not null,
  status            public.submission_status not null default 'pending',
  song_id           uuid references public.songs(id) on delete set null,
  artist_id         uuid references public.artists(id) on delete set null,
  title             text not null,
  body              text,
  payload           jsonb not null default '{}'::jsonb,  -- type-specific structured fields
  rights            public.lyric_rights,
  rights_statement  text,                                -- submitter's permission declaration
  attachment_path   text,                                -- private storage path
  contributor_name  text,
  contributor_email text,
  credit_publicly   boolean not null default true,
  submitted_by      uuid references public.users(id),
  reviewed_by       uuid references public.users(id),
  reviewed_at       timestamptz,
  review_note       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ─── editorial_articles ("Stories Behind the Songs") ────────────────────
create table if not exists public.editorial_articles (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  title               text not null,
  title_ti            text,
  dek                 text,
  body                text not null default '',   -- Markdown
  cover_url           text,
  cover_credit        text,
  author_name         text,
  topic               text,
  related_song_ids    uuid[] not null default '{}',
  related_artist_ids  uuid[] not null default '{}',
  is_published        boolean not null default false,
  published_at        timestamptz,
  verification_status public.verification_status not null default 'needs_review',
  created_by          uuid references public.users(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ─── reels ("From the Archive to Reels") ────────────────────────────────
create table if not exists public.reels (
  id                  uuid primary key default gen_random_uuid(),
  song_id             uuid references public.songs(id) on delete set null,
  artist_id           uuid references public.artists(id) on delete set null,
  phrase_ti           text,
  phrase_translit     text,
  phrase_en           text,
  explanation         text,
  instagram_url       text,          -- https://www.instagram.com/reel/<id>/
  caption             text,
  hashtags            text[] not null default '{}',
  template            text not null default 'phrase_card'
                      check (template in ('phrase_card','artist_spotlight','story_behind','on_this_day')),
  status              text not null default 'draft' check (status in ('draft','scheduled','published')),
  scheduled_for       timestamptz,
  created_by          uuid references public.users(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ─── favorites / playlists ──────────────────────────────────────────────
create table if not exists public.favorites (
  user_id     uuid references public.users(id) on delete cascade,
  song_id     uuid references public.songs(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, song_id)
);

create table if not exists public.playlists (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  title         text not null,
  title_ti      text,
  description   text,
  is_curated    boolean not null default true,
  owner_id      uuid references public.users(id) on delete cascade,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.playlist_songs (
  playlist_id uuid references public.playlists(id) on delete cascade,
  song_id     uuid references public.songs(id) on delete cascade,
  position    int not null default 0,
  primary key (playlist_id, song_id)
);

-- ─── revisions (audit trail for every content edit, §16) ────────────────
create table if not exists public.revisions (
  id           bigint generated always as identity primary key,
  table_name   text not null,
  record_id    uuid not null,
  action       text not null check (action in ('INSERT','UPDATE','DELETE')),
  old_data     jsonb,
  new_data     jsonb,
  changed_by   uuid,
  changed_at   timestamptz not null default now()
);
create index if not exists revisions_record_idx on public.revisions(table_name, record_id, changed_at desc);

create or replace function public.log_revision() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Ignore view-counter bumps so the audit trail only records editorial changes.
  if tg_op = 'UPDATE' and
     (to_jsonb(new) - 'view_count' - 'updated_at' - 'search_doc') =
     (to_jsonb(old) - 'view_count' - 'updated_at' - 'search_doc') then
    return new;
  end if;
  insert into public.revisions(table_name, record_id, action, old_data, new_data, changed_by)
  values (
    tg_table_name,
    coalesce(new.id, old.id),
    tg_op,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) - 'search_doc' end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) - 'search_doc' end,
    auth.uid()
  );
  return coalesce(new, old);
end $$;

-- Attach updated_at + revision triggers to content tables.
do $$
declare t text;
begin
  foreach t in array array['users','sources','artists','albums','songs','lyrics','translations',
                           'lyric_annotations','vocabulary','categories','submissions',
                           'editorial_articles','reels','playlists']
  loop
    execute format('drop trigger if exists %1$s_touch on public.%1$s', t);
    execute format('create trigger %1$s_touch before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;

  foreach t in array array['sources','artists','albums','songs','lyrics','translations',
                           'lyric_annotations','vocabulary','categories','editorial_articles','reels']
  loop
    execute format('drop trigger if exists %1$s_revision on public.%1$s', t);
    execute format('create trigger %1$s_revision after insert or update or delete on public.%1$s for each row execute function public.log_revision()', t);
  end loop;
end $$;

-- ─── Indexes ────────────────────────────────────────────────────────────
create index if not exists songs_search_idx        on public.songs using gin(search_doc);
create index if not exists songs_title_ti_trgm     on public.songs using gin(title_ti extensions.gin_trgm_ops);
create index if not exists songs_title_tr_trgm     on public.songs using gin(title_translit extensions.gin_trgm_ops);
create index if not exists songs_artist_idx        on public.songs(artist_id);
create index if not exists songs_year_idx          on public.songs(release_year);
create index if not exists artists_name_trgm       on public.artists using gin(name_en extensions.gin_trgm_ops);
create index if not exists artists_name_ti_trgm    on public.artists using gin(name_ti extensions.gin_trgm_ops);
create index if not exists vocabulary_word_trgm    on public.vocabulary using gin(word_ti extensions.gin_trgm_ops);
create index if not exists lyrics_song_idx         on public.lyrics(song_id);
create index if not exists translations_lyric_idx  on public.translations(lyric_id);
create index if not exists submissions_status_idx  on public.submissions(status, created_at desc);

-- ─── Search RPC (Tigrinya script + transliteration + English) ───────────
create or replace function public.search_archive(q text, max_results int default 20)
returns table (kind text, id uuid, slug text, title text, subtitle text, rank real)
language sql stable set search_path = public, extensions as $$
  with term as (select trim(q) as t)
  select 'song', s.id, s.slug, s.title_ti, coalesce(s.title_translit,'') || ' · ' || a.name_en,
         greatest(similarity(s.title_ti, t), similarity(coalesce(s.title_translit,''), t),
                  similarity(coalesce(s.title_en,''), t), ts_rank(s.search_doc, plainto_tsquery('simple', t)))
  from public.songs s join public.artists a on a.id = s.artist_id, term
  where s.title_ti ilike '%'||t||'%' or s.title_translit ilike '%'||t||'%' or s.title_en ilike '%'||t||'%'
        or s.search_doc @@ plainto_tsquery('simple', t) or similarity(coalesce(s.title_translit,''), t) > 0.3
  union all
  select 'artist', a.id, a.slug, a.name_en, coalesce(a.name_ti,''),
         greatest(similarity(a.name_en, t), similarity(coalesce(a.name_ti,''), t))
  from public.artists a, term
  where a.name_en ilike '%'||t||'%' or a.name_ti ilike '%'||t||'%' or a.name_translit ilike '%'||t||'%'
        or similarity(a.name_en, t) > 0.3
  union all
  select 'word', v.id, v.slug, v.word_ti, v.translit || ' — ' || v.meaning_en,
         greatest(similarity(v.word_ti, t), similarity(v.translit, t), similarity(v.meaning_en, t))
  from public.vocabulary v, term
  where v.word_ti ilike '%'||t||'%' or v.translit ilike '%'||t||'%' or v.meaning_en ilike '%'||t||'%'
  order by 6 desc
  limit max_results
$$;

-- View counter callable by anonymous visitors without granting UPDATE.
create or replace function public.increment_song_view(song_slug text) returns void
language sql security definer set search_path = public as $$
  update public.songs set view_count = view_count + 1 where slug = song_slug
$$;
