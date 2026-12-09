import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import seed from "@/data/seed.json";
import { createPublicSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { matches, score } from "@/lib/normalize";
import type { Archive, Artist, Song, SongView, Category } from "@/lib/types";

/* ──────────────────────────────────────────────────────────────────────────
 * Data access
 *
 * The archive is small enough (thousands, not millions, of rows) that the
 * public site loads the published catalogue once per request and filters in
 * memory. That keeps search identical in demo mode and database mode, and
 * lets the Tigrinya-aware normaliser (lib/normalize.ts) do the matching.
 * For very large catalogues switch `searchArchive` to the `search_archive`
 * Postgres function defined in the schema.
 * ────────────────────────────────────────────────────────────────────────── */

const TABLES: Array<keyof Archive> = [
  "artists",
  "albums",
  "songs",
  "categories",
  "song_categories",
  "lyrics",
  "translations",
  "lyric_annotations",
  "vocabulary",
  "editorial_articles",
  "reels",
  "sources",
  "content_references",
  "playlists",
  "playlist_songs",
  "related_artists",
];

export const isDemoMode = !isSupabaseConfigured;

async function fetchAll(table: string) {
  const sb = createPublicSupabase()!;
  const pageSize = 1000;
  const rows: unknown[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await sb.from(table).select("*").range(from, from + pageSize - 1);
    if (error) throw new Error(`Failed to load ${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return rows;
}

/** Published catalogue, cached for 60 s and invalidated by admin saves (tag "archive"). */
const fetchArchiveCached = unstable_cache(
  async (): Promise<Archive> => {
    const entries = await Promise.all(TABLES.map(async (t) => [t, await fetchAll(t)] as const));
    return Object.fromEntries(entries) as unknown as Archive;
  },
  ["fiqri-archive"],
  { revalidate: 60, tags: ["archive"] },
);

export const loadArchive = cache(async (): Promise<Archive> => {
  if (isDemoMode) return seed as unknown as Archive;
  return fetchArchiveCached();
});

/* ─── Songs ─────────────────────────────────────────────────────────────── */

function toView(a: Archive, s: Song): SongView {
  const artist = a.artists.find((x) => x.id === s.artist_id)!;
  const lyricRows = a.lyrics.filter((l) => l.song_id === s.id && l.is_published);
  const hasTranslation = a.translations.some(
    (t) => t.is_published && lyricRows.some((l) => l.id === t.lyric_id) && t.lines.length > 0,
  );
  const catIds = a.song_categories.filter((sc) => sc.song_id === s.id).map((sc) => sc.category_id);
  return {
    ...s,
    artist,
    album: s.album_id ? (a.albums.find((al) => al.id === s.album_id) ?? null) : null,
    categories: a.categories.filter((c) => catIds.includes(c.id)),
    hasLyrics: lyricRows.some((l) => l.lines.length > 0 || l.rights === "link_only"),
    hasTranslation,
    decadeValue: s.release_year ? Math.floor(s.release_year / 10) * 10 : (s.decade ?? null),
  };
}

export async function getSongViews(): Promise<SongView[]> {
  const a = await loadArchive();
  return a.songs.filter((s) => a.artists.some((ar) => ar.id === s.artist_id)).map((s) => toView(a, s));
}

export interface SongFilters {
  q?: string;
  artist?: string;
  decade?: string;
  era?: string;
  gender?: string;
  theme?: string;
  sound?: string;
  lyrics?: string;
  translation?: string;
  status?: string;
  sort?: string;
}

export async function filterSongs(f: SongFilters): Promise<SongView[]> {
  let list = await getSongViews();
  if (f.q) list = list.filter((s) => matches(f.q!, songHaystack(s)));
  if (f.artist) list = list.filter((s) => s.artist.slug === f.artist);
  if (f.decade) list = list.filter((s) => String(s.decadeValue) === f.decade);
  if (f.era) list = list.filter((s) => s.era === f.era);
  if (f.gender) list = list.filter((s) => s.artist.gender === f.gender);
  if (f.theme) list = list.filter((s) => s.categories.some((c) => c.slug === f.theme));
  if (f.sound) list = list.filter((s) => s.sound === f.sound);
  if (f.lyrics === "1") list = list.filter((s) => s.hasLyrics);
  if (f.translation === "1") list = list.filter((s) => s.hasTranslation);
  if (f.status) list = list.filter((s) => s.verification_status === f.status);

  switch (f.sort) {
    case "title":
      list.sort((a, b) => (a.title_translit ?? a.title_ti).localeCompare(b.title_translit ?? b.title_ti));
      break;
    case "year":
      list.sort((a, b) => (a.decadeValue ?? 9999) - (b.decadeValue ?? 9999));
      break;
    case "popular":
      list.sort((a, b) => b.view_count - a.view_count);
      break;
    default:
      if (f.q) list.sort((a, b) => relevance(f.q!, b) - relevance(f.q!, a));
      else list.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  return list;
}

function songHaystack(s: SongView) {
  return [
    s.title_ti,
    s.title_translit,
    s.title_en,
    s.artist.name_en,
    s.artist.name_ti,
    s.artist.name_translit,
    s.album?.title_ti,
    s.album?.title_en,
    s.genre,
    ...s.categories.flatMap((c) => [c.name_en, c.name_ti]),
  ];
}

function relevance(q: string, s: SongView) {
  return Math.max(score(q, s.title_ti), score(q, s.title_translit), score(q, s.title_en)) + score(q, s.artist.name_en) / 2;
}

export async function getSong(slug: string) {
  const a = await loadArchive();
  const s = a.songs.find((x) => x.slug === slug);
  if (!s || !a.artists.some((ar) => ar.id === s.artist_id)) return null;
  const view = toView(a, s);
  const lyrics = a.lyrics.filter((l) => l.song_id === s.id && l.is_published);
  const translations = a.translations.filter((t) => t.is_published && lyrics.some((l) => l.id === t.lyric_id));
  const annotations = a.lyric_annotations
    .filter((n) => n.song_id === s.id)
    .sort((x, y) => (x.line_index ?? -1) - (y.line_index ?? -1));
  const refs = referencesFor(a, "song", s.id);
  const all = await getSongViews();
  const related = all
    .filter((o) => o.id !== s.id)
    .map((o) => ({
      o,
      w:
        (o.artist_id === s.artist_id ? 3 : 0) +
        o.categories.filter((c) => view.categories.some((vc) => vc.id === c.id)).length * 2 +
        (o.decadeValue && o.decadeValue === view.decadeValue ? 1 : 0),
    }))
    .filter((x) => x.w > 0)
    .sort((x, y) => y.w - x.w)
    .slice(0, 4)
    .map((x) => x.o);
  return { song: view, lyrics, translations, annotations, references: refs, related };
}

/* ─── Artists ───────────────────────────────────────────────────────────── */

export async function getArtists(q?: string, gender?: string) {
  const a = await loadArchive();
  let list = [...a.artists];
  if (q) list = list.filter((x) => matches(q, [x.name_en, x.name_ti, x.name_translit]));
  if (gender) list = list.filter((x) => x.gender === gender);
  return list
    .sort((x, y) => x.name_en.localeCompare(y.name_en))
    .map((artist) => ({ artist, songCount: a.songs.filter((s) => s.artist_id === artist.id).length }));
}

export async function getArtist(slug: string) {
  const a = await loadArchive();
  const artist = a.artists.find((x) => x.slug === slug);
  if (!artist) return null;
  const songs = (await getSongViews()).filter((s) => s.artist_id === artist.id);
  const albums = a.albums
    .filter((al) => al.artist_id === artist.id)
    .sort((x, y) => (x.release_year ?? 9999) - (y.release_year ?? 9999));
  const relatedIds = a.related_artists
    .filter((r) => r.artist_id === artist.id || r.related_artist_id === artist.id)
    .map((r) => (r.artist_id === artist.id ? r.related_artist_id : r.artist_id));
  let related: Artist[] = a.artists.filter((x) => relatedIds.includes(x.id));
  if (related.length === 0) {
    // Fallback suggestion: artists sharing romantic themes (labelled as such in the UI).
    const myThemes = new Set(songs.flatMap((s) => s.categories.map((c) => c.id)));
    const views = await getSongViews();
    related = a.artists
      .filter((x) => x.id !== artist.id)
      .map((x) => ({ x, n: views.filter((s) => s.artist_id === x.id && s.categories.some((c) => myThemes.has(c.id))).length }))
      .filter((r) => r.n > 0)
      .sort((p, q) => q.n - p.n)
      .slice(0, 4)
      .map((r) => r.x);
  }
  const timeline = buildTimeline(artist, albums, songs);
  return {
    artist,
    songs,
    albums,
    related,
    relatedIsCurated: relatedIds.length > 0,
    references: referencesFor(a, "artist", artist.id),
    timeline,
  };
}

function buildTimeline(artist: Artist, albums: Archive["albums"], songs: SongView[]) {
  const events: Array<{ year: number; label: string; href?: string; verified: boolean }> = [];
  if (artist.birth_year) events.push({ year: artist.birth_year, label: "Born", verified: artist.verification_status === "verified" });
  if (artist.active_from) events.push({ year: artist.active_from, label: "Career begins", verified: artist.verification_status === "verified" });
  albums.forEach((al) => {
    if (al.release_year)
      events.push({ year: al.release_year, label: al.title_en ?? al.title_ti ?? "Album", verified: al.verification_status === "verified" });
  });
  songs.forEach((s) => {
    if (s.release_year)
      events.push({ year: s.release_year, label: s.title_ti, href: `/music/${s.slug}`, verified: s.verification_status === "verified" });
  });
  if (artist.death_year) events.push({ year: artist.death_year, label: "Died", verified: artist.verification_status === "verified" });
  return events.sort((x, y) => x.year - y.year);
}

function referencesFor(a: Archive, type: string, entityId: string) {
  return a.content_references
    .filter((r) => r.entity_type === type && r.entity_id === entityId)
    .map((r) => ({ ...r, source: a.sources.find((s) => s.id === r.source_id) ?? null }))
    .filter((r) => r.source);
}

/* ─── Themes, dictionary, stories, reels, playlists ─────────────────────── */

export async function getCategories(): Promise<Array<Category & { count: number }>> {
  const a = await loadArchive();
  return [...a.categories]
    .sort((x, y) => x.sort_order - y.sort_order)
    .map((c) => ({ ...c, count: a.song_categories.filter((sc) => sc.category_id === c.id).length }));
}

export async function getCategory(slug: string) {
  const a = await loadArchive();
  const category = a.categories.find((c) => c.slug === slug);
  if (!category) return null;
  const notes = new Map(
    a.song_categories.filter((sc) => sc.category_id === category.id).map((sc) => [sc.song_id, sc.curator_note]),
  );
  const songs = (await getSongViews()).filter((s) => notes.has(s.id));
  return { category, songs, notes };
}

export async function getVocabulary(q?: string, letter?: string) {
  const a = await loadArchive();
  let list = [...a.vocabulary];
  if (q) list = list.filter((v) => matches(q, [v.word_ti, v.translit, v.meaning_en, v.context]));
  if (letter) list = list.filter((v) => v.translit.toUpperCase().startsWith(letter));
  return list.sort((x, y) => x.translit.localeCompare(y.translit));
}

export async function getArticles() {
  const a = await loadArchive();
  return a.editorial_articles
    .filter((x) => x.is_published)
    .sort((x, y) => (y.published_at ?? "").localeCompare(x.published_at ?? ""));
}

export async function getArticle(slug: string) {
  const a = await loadArchive();
  const article = a.editorial_articles.find((x) => x.slug === slug && x.is_published);
  if (!article) return null;
  const views = await getSongViews();
  return {
    article,
    songs: views.filter((s) => article.related_song_ids.includes(s.id)),
    artists: a.artists.filter((x) => article.related_artist_ids.includes(x.id)),
    references: referencesFor(a, "article", article.id),
  };
}

export async function getReels() {
  const a = await loadArchive();
  const views = await getSongViews();
  return a.reels
    .filter((r) => r.status === "published")
    .map((r) => ({
      reel: r,
      song: views.find((s) => s.id === r.song_id) ?? null,
      artist: a.artists.find((x) => x.id === r.artist_id) ?? null,
    }));
}

export async function getPlaylists() {
  const a = await loadArchive();
  const views = await getSongViews();
  return a.playlists
    .filter((p) => p.is_curated)
    .map((p) => ({
      playlist: p,
      songs: a.playlist_songs
        .filter((ps) => ps.playlist_id === p.id)
        .sort((x, y) => x.position - y.position)
        .map((ps) => views.find((s) => s.id === ps.song_id))
        .filter((s): s is SongView => Boolean(s)),
    }));
}

/* ─── Global search ─────────────────────────────────────────────────────── */

export type SearchHit = {
  kind: "song" | "lyric" | "artist" | "word" | "theme" | "story";
  href: string;
  title: string;
  subtitle: string;
  score: number;
};

export async function searchArchive(q: string, limit = 30): Promise<SearchHit[]> {
  if (!q.trim()) return [];
  const a = await loadArchive();
  const views = await getSongViews();
  const hits: SearchHit[] = [];
  views.forEach((s) => {
    if (matches(q, songHaystack(s)))
      hits.push({
        kind: "song",
        href: `/music/${s.slug}`,
        title: s.title_ti,
        subtitle: [s.title_translit, s.artist.name_en].filter(Boolean).join(" · "),
        score: relevance(q, s) + 5,
      });
  });
  a.artists.forEach((x) => {
    if (matches(q, [x.name_en, x.name_ti, x.name_translit]))
      hits.push({
        kind: "artist",
        href: `/artists/${x.slug}`,
        title: x.name_en,
        subtitle: x.name_ti ?? "",
        score: Math.max(score(q, x.name_en), score(q, x.name_ti), score(q, x.name_translit)) + 10,
      });
  });
  a.vocabulary.forEach((v) => {
    if (matches(q, [v.word_ti, v.translit, v.meaning_en]))
      hits.push({
        kind: "word",
        href: `/dictionary#${v.slug}`,
        title: v.word_ti,
        subtitle: `${v.translit} — ${v.meaning_en}`,
        score: Math.max(score(q, v.word_ti), score(q, v.translit), score(q, v.meaning_en)),
      });
  });
  a.categories.forEach((c) => {
    if (matches(q, [c.name_en, c.name_ti]))
      hits.push({ kind: "theme", href: `/themes/${c.slug}`, title: c.name_en, subtitle: c.name_ti, score: score(q, c.name_en) });
  });
  a.editorial_articles
    .filter((x) => x.is_published)
    .forEach((x) => {
      if (matches(q, [x.title, x.title_ti, x.dek, x.topic]))
        hits.push({ kind: "story", href: `/stories/${x.slug}`, title: x.title, subtitle: x.topic ?? "Story", score: score(q, x.title) });
    });
  (await searchLyrics(q, 20)).forEach((h) =>
    hits.push({
      kind: "lyric",
      href: `/music/${h.song.slug}?v=${encodeURIComponent(h.versionLabel)}&line=${h.lineIndex}#lyrics`,
      title: h.ti ?? h.la ?? "",
      subtitle: [h.en && `“${h.en}”`, h.song.title_ti, h.song.artist.name_en].filter(Boolean).join(" · "),
      score: h.score,
    }),
  );
  return hits.sort((x, y) => y.score - x.score).slice(0, limit);
}

/** Lightweight index shipped to the client for instant search suggestions. */
export async function getSuggestionIndex() {
  const a = await loadArchive();
  return [
    ...a.songs.map((s) => ({ k: "song" as const, h: `/music/${s.slug}`, t: s.title_ti, s: s.title_translit ?? "" })),
    ...a.artists.map((x) => ({ k: "artist" as const, h: `/artists/${x.slug}`, t: x.name_en, s: x.name_ti ?? "" })),
    ...a.vocabulary.map((v) => ({ k: "word" as const, h: `/dictionary#${v.slug}`, t: v.word_ti, s: `${v.translit} — ${v.meaning_en}` })),
    ...a.categories.map((c) => ({ k: "theme" as const, h: `/themes/${c.slug}`, t: c.name_en, s: c.name_ti })),
  ];
}

export async function getDecades() {
  const views = await getSongViews();
  const map = new Map<number, number>();
  views.forEach((s) => s.decadeValue && map.set(s.decadeValue, (map.get(s.decadeValue) ?? 0) + 1));
  return [...map.entries()].sort((x, y) => x[0] - y[0]).map(([decade, count]) => ({ decade, count }));
}

/* ─── Lyric line search ─────────────────────────────────────────────────── */

export type LyricHit = {
  song: SongView;
  versionLabel: string;
  rights: string;
  lineIndex: number;
  ti: string | null;
  la: string | null;
  en: string | null;
  createdAt: string;
  score: number;
};

/**
 * Searches published lyric lines (Tigrinya, transliteration, English
 * translation). With no query, returns the most recently added lines so the
 * page has something to browse.
 */
export async function searchLyrics(q: string, limit = 60): Promise<LyricHit[]> {
  const a = await loadArchive();
  const views = new Map((await getSongViews()).map((s) => [s.id, s]));
  const published = a.lyrics.filter((l) => l.is_published && l.rights !== "link_only" && l.lines.length > 0);
  const groups = new Map<string, typeof published>();
  published.forEach((l) => {
    const k = `${l.song_id}::${l.version_label}`;
    groups.set(k, [...(groups.get(k) ?? []), l]);
  });

  const hits: LyricHit[] = [];
  for (const group of groups.values()) {
    const song = views.get(group[0].song_id);
    if (!song) continue;
    const orig = group.find((l) => l.script === "ethiopic") ?? group[0];
    const lat = group.find((l) => l.script === "latin" && l !== orig);
    const tr = a.translations.find((t) => t.is_published && group.some((g) => g.id === t.lyric_id) && t.language === "en");
    const n = Math.max(orig.lines.length, lat?.lines.length ?? 0);
    for (let i = 0; i < n; i++) {
      const ti = orig.script === "ethiopic" ? (orig.lines[i] ?? null) : null;
      const la = lat?.lines[i] ?? (orig.script === "latin" ? (orig.lines[i] ?? null) : null);
      const en = tr?.lines[i] ?? null;
      if (q && !matches(q, [ti, la, en])) continue;
      hits.push({
        song,
        versionLabel: orig.version_label,
        rights: orig.rights,
        lineIndex: i,
        ti,
        la,
        en,
        createdAt: orig.created_at,
        score: q ? Math.max(score(q, ti), score(q, la), score(q, en)) : 0,
      });
      if (!q) break; // browsing: one line per version is enough
    }
  }
  return hits
    .sort((x, y) => (q ? y.score - x.score : y.createdAt.localeCompare(x.createdAt)))
    .slice(0, limit);
}
