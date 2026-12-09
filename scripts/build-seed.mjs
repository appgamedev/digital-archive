#!/usr/bin/env node
/**
 * Single source of truth for starter content.
 * Writes:  data/seed.json      (used by the app in demo mode, no database)
 *          supabase/seed.sql   (loads the same records into Postgres)
 *
 * ARCHIVAL RULE: nothing here is invented. Artist names come from the project
 * brief; biographies, discographies and song facts are left EMPTY and marked
 * NEEDS REVIEW until an editor adds sourced information. Song records are
 * explicitly labelled "Sample record" placeholders – they are NOT real songs.
 *
 * Run:  node scripts/build-seed.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const id = (prefix, n) => `${prefix}000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const NOW = "2026-12-09T00:00:00.000Z";

// ─── Artists (names exactly as provided in the project brief) ─────────────
const artistList = [
  ["abraham-afewerki", "Abraham Afewerki", "ኣብርሃም ኣፈወርቂ", "Abraham Afewerqi", "male"],
  ["helen-meles", "Helen Meles", "ሄለን መለስ", "Helen Meles", "female"],
  ["osman-abdelrahim", "Osman Abdelrahim", "ዑስማን ዓብደልራሂም", "Usman Abdelrahim", "male"],
  ["bereket-mengisteab", "Bereket Mengisteab", "በረኸት መንግስታብ", "Bereket Mengistab", "male"],
  ["tewolde-redda", "Tewolde Redda", "ተወልደ ረዳ", "Tewelde Reda", "male"],
  ["tsehaytu-beraki", "Tsehaytu Beraki", "ጸሃይቱ በራኺ", "Tsehaytu Berakhi", "female"],
  ["elsa-kidane", "Elsa Kidane", "ኤልሳ ኪዳነ", "Elsa Kidane", "female"],
  ["yemane-barya", "Yemane Barya", "የማነ ባርያ", "Yemane Barya", "male"],
  ["dahab-faytinga", "Dahab Faytinga", "ደሃብ ፋይቲንጋ", "Dehab Faytinga", "female"],
  ["yohannes-tikabo", "Yohannes Tikabo", "ዮሃንስ ትካቦ", "Yohannes Tikabo", "male"],
  ["abrar-osman", "Abrar Osman", "ኣብራር ዑስማን", "Abrar Usman", "male"],
  ["tekle-tesfazghi", "Tekle Tesfazghi", "ተኽለ ተስፋዝጊ", "Tekhle Tesfazgi", "male"],
];

const artists = artistList.map(([slug, name_en, name_ti, name_translit, gender], i) => ({
  id: id("a1", i + 1),
  slug,
  name_en,
  name_ti,
  name_translit,
  gender,
  birth_year: null,
  death_year: null,
  active_from: null,
  active_to: null,
  hometown: null,
  biography: null, // intentionally empty – see verification_note
  musical_history: null,
  portrait_url: null,
  portrait_credit: null,
  portrait_license: null,
  is_featured: i === 1,
  verification_status: "needs_review",
  verification_note:
    "Starter record. Name taken from the project brief; Tigrinya spelling, transliteration and gender to be confirmed. Biography and discography not yet sourced.",
  created_at: NOW,
  updated_at: NOW,
}));

// ─── Romantic themes (names from the project brief) ───────────────────────
const categoryList = [
  ["deep-love", "Deep Love", "ጥልቂ ፍቕሪ", "Songs of profound, settled love."],
  ["missing-someone", "Missing Someone", "ናፍቖት", "Longing for someone who is absent."],
  ["heartbreak", "Heartbreak", "ስብራት ልቢ", "Love lost, betrayed or unreturned."],
  ["admiration", "Admiration", "ምድናቕ", "Praise of a beloved's beauty and character."],
  ["long-distance-love", "Long Distance Love", "ርሑቕ ፍቕሪ", "Love across borders, seas and the diaspora."],
  ["devotion", "Devotion", "ተወፋይነት", "Faithfulness and loyalty in love."],
  ["memories", "Memories", "ዝኽሪ", "Remembering people, places and times."],
  ["marriage-commitment", "Marriage and Commitment", "ሓዳርን ቃል ኪዳንን", "Weddings, vows and building a home together."],
];
const categories = categoryList.map(([slug, name_en, name_ti, description], i) => ({
  id: id("c1", i + 1),
  slug,
  name_en,
  name_ti,
  description,
  sort_order: i,
  created_at: NOW,
  updated_at: NOW,
}));

// ─── Sample song records (PLACEHOLDERS – not real songs) ──────────────────
// Each is attached to an artist only so the interface can be demonstrated.
// Delete or replace them with verified records before launch.
const sampleSpecs = [
  // artistIdx, era, sound, decade-year, themes, featured, classic
  [0, "classic", "modern", 1990, ["deep-love", "devotion"], true, true],
  [1, "classic", "traditional", 1980, ["missing-someone", "memories"], false, true],
  [2, "classic", "traditional", 1970, ["admiration"], false, true],
  [3, "classic", "traditional", 1970, ["marriage-commitment"], false, true],
  [4, "classic", "fusion", 1970, ["memories"], false, false],
  [5, "classic", "traditional", 1980, ["heartbreak", "devotion"], false, true],
  [6, "contemporary", "modern", 2000, ["long-distance-love"], false, false],
  [7, "classic", "traditional", 1980, ["admiration", "deep-love"], false, false],
  [8, "contemporary", "fusion", 2000, ["missing-someone"], false, false],
  [9, "contemporary", "modern", 2010, ["long-distance-love", "missing-someone"], false, false],
  [10, "contemporary", "modern", 2010, ["deep-love"], false, false],
  [11, "classic", "traditional", 1960, ["marriage-commitment", "memories"], false, false],
];
const ethiopicNumerals = ["፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱", "፲", "፲፩", "፲፪"];

const songs = [];
const songCategories = [];
sampleSpecs.forEach(([ai, era, sound, decade, themes, featured, classic], i) => {
  const n = String(i + 1).padStart(2, "0");
  const songId = id("b1", i + 1);
  songs.push({
    id: songId,
    slug: `sample-record-${n}`,
    artist_id: artists[ai].id,
    album_id: null,
    title_ti: `ናሙና መዝገብ ${ethiopicNumerals[i]}`,
    title_translit: `Namuna Mezgeb ${i + 1}`,
    title_en: `Sample Record ${n} (placeholder — not a real song)`,
    release_year: null, // never guessed
    decade, // approximate decade (sample value for the placeholder)
    genre: sound === "traditional" ? "Traditional Tigrinya" : sound === "fusion" ? "Tigrinya fusion" : "Modern Tigrinya",
    era,
    sound,
    description:
      "Placeholder record used to demonstrate the archive interface. Replace with a verified song title, description and source, or delete.",
    history: null,
    artwork_url: null,
    audio_url: null,
    audio_source_label: null,
    is_featured: featured,
    is_popular_classic: classic,
    verification_status: "needs_review",
    verification_note: "SAMPLE RECORD — not a real song. Do not cite.",
    view_count: 0,
    created_at: NOW,
    updated_at: new Date(Date.parse(NOW) - i * 86400000).toISOString(),
  });
  themes.forEach((slug) =>
    songCategories.push({ song_id: songId, category_id: categories.find((c) => c.slug === slug).id, curator_note: null }),
  );
});

// ─── Demonstration lyric text (NOT song lyrics) ───────────────────────────
// Five terms of endearment taken from the project brief's dictionary examples,
// arranged as lines solely to demonstrate the three-column lyric viewer.
const demoLines = {
  ti: ["ፍቕረይ", "ልበይ", "ነፍሰይ", "ዓለመይ", "ናፍቖተይ"],
  la: ["Fiqrey", "Libey", "Nefsey", "Alemey", "Nafqotey"],
  en: ["My love", "My heart", "My soul", "My world", "My longing"],
};
const lyrics = [
  {
    id: id("d1", 1),
    song_id: songs[0].id,
    version_label: "Demonstration text",
    script: "ethiopic",
    lines: demoLines.ti,
    rights: "owned_by_submitter",
    rights_holder: "ፍቕሪ Archive (interface demonstration text — not song lyrics)",
    permission_note: "Written for the archive; contains only individual dictionary words.",
    external_url: null,
    source_id: null,
    contributor_name: "ፍቕሪ Archive",
    verification_status: "needs_review",
    is_published: true,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: id("d1", 2),
    song_id: songs[0].id,
    version_label: "Demonstration text",
    script: "latin",
    lines: demoLines.la,
    rights: "owned_by_submitter",
    rights_holder: "ፍቕሪ Archive (interface demonstration text — not song lyrics)",
    permission_note: "Transliteration of the demonstration text.",
    external_url: null,
    source_id: null,
    contributor_name: "ፍቕሪ Archive",
    verification_status: "needs_review",
    is_published: true,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: id("d1", 3),
    song_id: songs[1].id,
    version_label: "Authorized source",
    script: "ethiopic",
    lines: [],
    rights: "link_only",
    rights_holder: null,
    permission_note: "Example of a link-only record: no text is stored, visitors are sent to an authorized source.",
    external_url: "https://example.org/replace-with-authorized-lyric-source",
    source_id: null,
    contributor_name: null,
    verification_status: "needs_review",
    is_published: true,
    created_at: NOW,
    updated_at: NOW,
  },
];
const translations = [
  {
    id: id("e1", 1),
    lyric_id: lyrics[0].id,
    language: "en",
    lines: demoLines.en,
    translator_name: "ፍቕሪ Archive (awaiting review by a qualified Tigrinya speaker)",
    is_original_work: true,
    reviewed_by: null,
    reviewed_at: null,
    source_id: null,
    verification_status: "needs_review",
    is_published: true,
    created_at: NOW,
    updated_at: NOW,
  },
];
const annotations = [
  {
    id: id("f1", 1),
    song_id: songs[0].id,
    line_index: 0,
    kind: "expression",
    term_ti: "-ey / -ይ",
    term_translit: "-ey",
    body:
      "Several terms of endearment in this demonstration end in the first-person possessive suffix, turning a noun into an address to the beloved (love → my love). Explanation awaiting review by a qualified Tigrinya speaker.",
    author_name: "ፍቕሪ Archive",
    verification_status: "needs_review",
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: id("f1", 2),
    song_id: songs[0].id,
    line_index: 4,
    kind: "untranslatable",
    term_ti: "ናፍቖት",
    term_translit: "nafqot",
    body:
      "Rendered here as “longing”, though English has no single exact equivalent; the word is also the name of the archive's “Missing Someone” theme. Awaiting review.",
    author_name: "ፍቕሪ Archive",
    verification_status: "needs_review",
    created_at: NOW,
    updated_at: NOW,
  },
];

// ─── Dictionary (all headwords drawn from the project brief) ──────────────
const vocabList = [
  ["fiqrey", "ፍቕረይ", "Fiqrey", "My love", "FIK-rey", "Brief spells it ፍቅረይ; reviewer to confirm ቅ/ቕ spelling. Common term of endearment."],
  ["libey", "ልበይ", "Libey", "My heart", "LIB-ey", "Term of endearment built on ልቢ (heart)."],
  ["nefsey", "ነፍሰይ", "Nefsey", "My soul", "NEF-sey", "Term of endearment built on ነፍሲ (soul)."],
  ["alemey", "ዓለመይ", "Alemey", "My world", "ʿA-le-mey", "Term of endearment built on ዓለም (world)."],
  ["nafqotey", "ናፍቖተይ", "Nafqotey", "My longing", "naf-QO-tey", "Built on ናፍቖት (longing)."],
  ["fiqri", "ፍቕሪ", "Fiqri", "Love", "FIK-ri", "The archive's name. Used throughout love songs."],
  ["nafqot", "ናፍቖት", "Nafqot", "Longing; missing someone", "naf-QOT", "Name of the ‘Missing Someone’ theme."],
  ["zikhri", "ዝኽሪ", "Zikhri", "Memory; remembrance", "ZIKH-ri", "Name of the ‘Memories’ theme."],
  ["hadar", "ሓዳር", "Hadar", "Marriage; household", "ḥa-DAR", "Appears in the ‘Marriage and Commitment’ theme."],
  ["qal-kidan", "ቃል ኪዳን", "Qal Kidan", "Covenant; solemn promise", "qal ki-DAN", "Appears in the ‘Marriage and Commitment’ theme."],
];
const vocabulary = vocabList.map(([slug, word_ti, translit, meaning_en, pronunciation, context], i) => ({
  id: id("71", i + 1),
  slug,
  word_ti,
  translit,
  meaning_en,
  pronunciation,
  part_of_speech: null,
  example_ti: null,
  example_translit: null,
  example_en: null,
  context,
  reviewed_by: null,
  verification_status: "needs_review",
  created_at: NOW,
  updated_at: NOW,
}));

// ─── Editorial articles: commissioned topics, not yet written ─────────────
const articleTopics = [
  ["history-of-eritrean-romantic-music", "The History of Eritrean Romantic Music", null, "History"],
  ["legendary-singers", "Legendary Singers", null, "Artists"],
  ["evolution-of-tigrinya-love-songs", "The Evolution of Tigrinya Love Songs", null, "History"],
  ["traditional-versus-modern", "Traditional versus Modern Romantic Music", null, "Sound"],
  ["music-across-generations", "Music from Different Generations", null, "Generations"],
  ["music-in-eritrean-weddings", "The Role of Music in Eritrean Weddings", null, "Culture"],
  ["diaspora-preservation", "How Eritrean Diaspora Communities Preserve Music", null, "Diaspora"],
  ["interviews-and-memories", "Artist Interviews and Personal Memories", null, "Oral history"],
];
const articles = articleTopics.map(([slug, title, title_ti, topic], i) => ({
  id: id("91", i + 1),
  slug,
  title,
  title_ti,
  dek: "Commissioned topic — this story has not been written yet.",
  body:
    "## In preparation\n\nThis article is a planned topic for *Stories Behind the Songs*. No text has been written yet, because every claim published here must be supported by a source.\n\n**How you can help:** if you have recordings, photographs, interviews, liner notes or first-hand memories related to this topic, please share them through the [Contribute](/contribute) page. Each contribution is reviewed by an editor before publication.",
  cover_url: null,
  cover_credit: null,
  author_name: "ፍቕሪ Editorial",
  topic,
  related_song_ids: [],
  related_artist_ids: [],
  is_published: true,
  published_at: NOW,
  verification_status: "needs_review",
  created_at: NOW,
  updated_at: NOW,
}));

// ─── Reels: one template example ─────────────────────────────────────────
const reels = [
  {
    id: id("81", 1),
    song_id: songs[0].id,
    artist_id: songs[0].artist_id,
    phrase_ti: "ናፍቖተይ",
    phrase_translit: "Nafqotey",
    phrase_en: "My longing",
    explanation: "Template example built from a dictionary word. Replace with a phrase from an authorized lyric.",
    instagram_url: null,
    caption:
      "ናፍቖተይ · Nafqotey · “My longing”\n\nA word every Tigrinya love song seems to carry. Learn more in the ፍቕሪ Love Dictionary.\n\n(Template example — awaiting review.)",
    hashtags: ["Eritrea", "Tigrinya", "EritreanMusic", "ፍቕሪ", "LoveSongs", "Asmara"],
    template: "phrase_card",
    status: "published",
    scheduled_for: null,
    created_at: NOW,
    updated_at: NOW,
  },
];

const playlists = [
  {
    id: id("61", 1),
    slug: "start-here",
    title: "Start Here",
    title_ti: null,
    description: "An introductory listening path. Currently filled with sample records — curators should replace them.",
    is_curated: true,
    owner_id: null,
    created_at: NOW,
    updated_at: NOW,
  },
];
const playlistSongs = songs.slice(0, 5).map((s, i) => ({ playlist_id: playlists[0].id, song_id: s.id, position: i }));

const seed = {
  generated_at: NOW,
  notice: "Starter content. Every record is NEEDS REVIEW; song records are placeholders, not real songs.",
  artists,
  albums: [],
  songs,
  categories,
  song_categories: songCategories,
  lyrics,
  translations,
  lyric_annotations: annotations,
  vocabulary,
  editorial_articles: articles,
  reels,
  sources: [],
  content_references: [],
  playlists,
  playlist_songs: playlistSongs,
  related_artists: [],
};

mkdirSync(join(root, "data"), { recursive: true });
writeFileSync(join(root, "data/seed.json"), JSON.stringify(seed, null, 2) + "\n");

// ─── SQL ─────────────────────────────────────────────────────────────────
const lit = (v) => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "object") return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};
const pgArray = (arr, type) => `array[${arr.map(lit).join(",")}]::${type}[]`;
function insert(table, rows, { arrays = {}, omit = [], conflict = "id" } = {}) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]).filter((c) => !omit.includes(c));
  const values = rows
    .map((r) => "  (" + cols.map((c) => (arrays[c] ? pgArray(r[c], arrays[c]) : lit(r[c]))).join(", ") + ")")
    .join(",\n");
  return `insert into public.${table} (${cols.join(", ")}) values\n${values}\non conflict (${conflict}) do nothing;\n\n`;
}

const sql =
  `-- GENERATED by scripts/build-seed.mjs — do not edit by hand.\n` +
  `-- Starter content: every record is NEEDS REVIEW. Song rows are placeholders, NOT real songs.\n\n` +
  insert("artists", artists) +
  insert("categories", categories) +
  insert("songs", songs) +
  insert("song_categories", songCategories, { conflict: "song_id, category_id" }) +
  insert("lyrics", lyrics) +
  insert("translations", translations) +
  insert("lyric_annotations", annotations) +
  insert("vocabulary", vocabulary) +
  insert("editorial_articles", articles, { arrays: { related_song_ids: "uuid", related_artist_ids: "uuid" } }) +
  insert("reels", reels, { arrays: { hashtags: "text" } }) +
  insert("playlists", playlists) +
  insert("playlist_songs", playlistSongs, { conflict: "playlist_id, song_id" });

writeFileSync(join(root, "supabase/seed.sql"), sql);
console.log(`Seed written: ${artists.length} artists, ${songs.length} sample songs, ${vocabulary.length} words.`);
