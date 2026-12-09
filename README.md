# ፍቕሪ — Eritrean Love Music Archive

> *Preserving the voices, melodies, and stories of Eritrean love.*

A digital archive of Eritrean Tigrinya romantic music: songs, singers, lyrics (only where permitted), English translations, transliterations, a Tigrinya love dictionary, editorial histories and short‑form "Archive to Reels" storytelling — with every record labelled by how well it is verified.

**Stack:** Next.js 15 (App Router, Server Actions) · TypeScript · React 19 · Tailwind CSS · shadcn‑style UI primitives · Supabase (Postgres, Auth, Storage) · Vercel.

---

## ⚠️ About the starter content

This is a preservation project, so nothing has been invented:

| Content | Status in this repository |
|---|---|
| **12 artists** | Names (English + Tigrinya) exactly as given in the project brief. **No biographies, dates or discographies** — pages show a labelled placeholder until an editor adds sourced facts. All marked *Needs review*. |
| **12 songs** | **Placeholders, not real songs.** Titled "ናሙና መዝገብ / Sample Record NN", badged *Sample record*, attached to artists only so the interface can be demonstrated. Delete or replace them before launch. |
| **Lyrics** | No song lyrics. One demonstration "lyric" made only of the five dictionary words from the brief (ፍቕረይ, ልበይ, ነፍሰይ, ዓለመይ, ናፍቖተይ), plus one *link‑only* example. |
| **Dictionary** | 10 headwords, all taken from the brief (its examples and theme names). Example sentences left empty. All *Needs review* until a qualified Tigrinya speaker checks them (the brief spells ፍቅረይ; the seed uses ፍቕረይ — reviewer to confirm). |
| **Stories** | The 8 commissioned topics from the brief, each published as an "In preparation — contributions welcome" stub. |
| **Imagery** | No photographs. Artwork falls back to generated typographic covers; the hero is an original SVG (Asmara arcades, Red Sea horizon, palms, jebena). Add only photographs you have permission to publish. |
| **Tigrinya UI labels** | A few navigation labels (ደርፍታት, ደረፍቲ, መዝገበ ቃላት, ዛንታታት) should be reviewed by a native speaker. |

All starter content lives in one place — `scripts/build-seed.mjs` — which generates both `data/seed.json` (demo mode) and `supabase/seed.sql`.

---

## Features

**Public site**
- **Homepage** — editorial hero, search with live suggestions, Explore buttons, featured singer & song, recently added, popular classics, themes, featured lyrics/dictionary, recently viewed.
- **Music library** (`/music`) — search + filters for artist, decade, classic/contemporary, male/female singer, theme, traditional/modern sound, lyrics available, translation available, verification status; grid/list views; sorting. Filters work without JavaScript and auto‑apply with it.
- **Tigrinya‑aware search** — matches Ge'ez script, transliteration and English. Folds homophone letter families (ሀ/ሐ/ኀ, ሰ/ሠ, አ/ዐ, ጸ/ፀ) and common typing variants (ቅ/ቕ, ክ/ኽ, q/k, kh/k, ts/s, geminates). See `lib/normalize.ts` and its tests.
- **Song pages** — title in three forms, facts, description, story, authorized audio link, sources, related songs, JSON‑LD, save, share, copy title.
- **Lyric viewer** — side‑by‑side or single‑column Tigrinya / transliteration / English; tap a line to highlight it in every column; notes on expressions, metaphors, cultural references and untranslatable words; copy phrase; downloadable lyric card (only for owned/licensed/public‑domain text); rights and translator credits on every version; link‑only mode.
- **Artists** — portrait (with credit/licence), biography, musical history, known recordings, discography, timeline (verified dates only), related artists, sources.
- **Themes**, **Decades**, **Playlists**, **Tigrinya Love Dictionary** (A–Z + search, copy word), **Stories Behind the Songs**, **From the Archive to Reels** (Instagram embeds, caption + hashtags copy).
- **Contribute** — eight submission types, rights/permission declaration, private file upload, honeypot, server‑side validation, contributor credit preference. Everything is moderated.
- Favorites (browser + synced to account when signed in), recently viewed, dark mode, mobile navigation, loading / empty / error / 404 states, sitemap, robots, Open Graph image.

**Admin dashboard** (`/admin`)
- Overview: counts, verification progress, pending submissions, recent edits.
- CRUD for **artists, songs, albums, dictionary, themes, stories, reels, sources, playlists** — image uploads to Supabase Storage, theme/playlist assignment, feature flags, verification status.
- **Lyrics editor** per song: multiple versions, script, rights basis (enforced: link‑only needs a URL, excerpts ≤ 4 lines), translations (only users flagged *qualified Tigrinya speaker* can mark them verified), line notes.
- **Citations** on every record, linked to a shared bibliography.
- **Submissions** moderation (approve / needs info / reject + note shown to the contributor), with deep links that pre‑fill the right editor.
- **Prepare a Reel** from any song: pre‑fills phrase (from a permitted lyric), caption template and hashtags.
- **Revision history**: every insert/update/delete is captured by a database trigger.
- **Roles**: Super Administrator · Editor · Contributor (managed at `/admin/users`).

---

## Quick start (demo mode — no database)

```bash
npm install
npm run dev
# http://localhost:3000
```

With no Supabase variables the site runs read‑only from `data/seed.json`. The admin dashboard is browsable; saving, sign‑in and storing submissions are disabled with clear notices.

```bash
npm test          # search normalisation tests
npm run typecheck
npm run lint
npm run build
```

---

## Database setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
3. Apply the schema — either:
   - **CLI:** `npx supabase link --project-ref <ref>` then `npx supabase db push`, or
   - **Dashboard:** SQL Editor → run the files in `supabase/migrations/` in order (`…0001_schema`, `…0002_rls_and_storage`, `…0003_harden_functions`).
4. *(Optional)* load starter content: run `supabase/seed.sql` in the SQL editor. Remember the songs are placeholders.
5. Auth → URL Configuration: set Site URL to your domain and add `https://<domain>/auth/callback` as a redirect URL.
6. Start the app and **create the first account at `/login` → Create account. The first user ever is automatically a Super Administrator.** Everyone after that is a Contributor until promoted at `/admin/users`.

Migrations are idempotent and were tested against Postgres 16 (including RLS behaviour, role self‑promotion prevention, and revision logging). Extensions live in the `extensions` schema, and the SECURITY DEFINER helpers used by RLS and triggers live in a non-exposed `private` schema so they can't be called through the REST API; only `public.increment_song_view` is intentionally public.

### Schema overview

| Table | Purpose |
|---|---|
| `users` | Profile per `auth.users` row: role, display name, `speaks_tigrinya` reviewer flag |
| `artists`, `albums`, `songs` | Catalogue. `songs.release_year` only when verified; `songs.decade` for approximate dating |
| `lyrics` | One row per version and script; `lines` JSON array aligned by index; `rights` (owned / licensed / public domain / short excerpt / link only), rights holder, permission note, publish flag |
| `translations` | English line arrays per lyric version, translator, reviewer, publish flag |
| `lyric_annotations` | Line or whole‑song notes (expression, metaphor, cultural reference, emotional meaning, untranslatable) |
| `vocabulary` | Love dictionary |
| `categories`, `song_categories` | Romantic themes |
| `sources`, `content_references` | Bibliography + polymorphic citations (`references` is a reserved word in SQL, hence the name) |
| `submissions` | Community contributions; private attachments in the `submission-files` bucket |
| `editorial_articles`, `reels` | Stories and Reels |
| `favorites`, `playlists`, `playlist_songs` | Saved songs and curated playlists |
| `revisions` | Automatic audit trail (old/new JSON, editor, time) |

Every content table carries `verification_status` (`verified` · `community_submitted` · `needs_review`), UUID keys and `created_at`/`updated_at`.

**Storage buckets:** `artist-portraits`, `album-artwork`, `archive-photos` (public read, editor write) and `submission-files` (private; anyone may upload, editors read via 5‑minute signed URLs).

---

## Deployment (Vercel)

1. Push this repository to GitHub and import it in Vercel.
2. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SITE_URL` = your production URL).
3. Deploy. Public catalogue data is cached for 60 seconds and refreshed immediately whenever an editor saves.

---

## Administration guide

- **Adding a real song:** Admin → Songs → New. Fill Tigrinya title, transliteration, artist. Leave release year empty unless verified (use *Approximate decade* instead). Save, then add a citation, then open *Lyrics, translations & notes*.
- **Lyrics:** never paste lyrics copied from other websites. Choose the rights basis honestly. If you don't have permission, add a *link‑only* version pointing to an authorized source. Tick *Published* to show it.
- **Verifying:** set *Verified* only when the record is supported by a cited source or authorized material. Translations require a reviewer with the *Qualified Tigrinya speaker* flag.
- **Submissions:** review, apply the change in the linked editor, then record the decision. Contributors see the decision and note in their account.
- **Removing sample data:** Admin → Songs → delete each "Sample Record", or run `delete from songs where slug like 'sample-record-%';`.

---

## Project structure

```
app/                 routes (public pages, /admin, server actions, auth callback, SEO)
components/          UI (lyric viewer, search, cards, admin forms) + components/ui primitives
lib/                 data access, Supabase clients, auth guards, search normalisation, types
lib/admin/           declarative admin entity config + data helpers
supabase/            migrations + generated seed.sql
scripts/             build-seed.mjs (single source for starter content)
data/seed.json       generated demo data
tests/               node:test unit tests
```

### Notes
- Fonts (Cormorant Garamond, Inter, Noto Serif/Sans Ethiopic) load from Google Fonts; Noto Ethiopic covers the full Ge'ez block.
- Site search runs in the app using `lib/normalize.ts`. A `search_archive()` Postgres function is also provided for very large catalogues; it uses trigram similarity but does not fold Ethiopic letter variants.

*Preserve the music. Preserve the language. Preserve the memories.*
