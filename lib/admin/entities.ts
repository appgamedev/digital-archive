/**
 * Declarative admin configuration. Each entity gets list / create / edit
 * pages and a server action generated from these field definitions.
 */
export type FieldType =
  | "text"
  | "ti" // Ethiopic text input
  | "textarea"
  | "markdown"
  | "number"
  | "select"
  | "checkbox"
  | "status"
  | "ref"
  | "image"
  | "tags"
  | "uuidlist"
  | "datetime"
  | "m2m"
  | "slug";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: Array<[string, string]>;
  /** For ref / uuidlist / m2m: which entity to choose from. */
  refTable?: "artists" | "albums" | "songs" | "categories";
  /** For image: storage bucket. */
  bucket?: "artist-portraits" | "album-artwork" | "archive-photos";
  /** For m2m: join table + key names. */
  join?: { table: string; ownKey: string; otherKey: string; ordered?: boolean };
  /** For slug: field to derive from. */
  from?: string;
  wide?: boolean;
}

export interface EntityConfig {
  key: string;
  table: string;
  label: string;
  plural: string;
  /** Used for content_references.entity_type; omit to hide citations. */
  referenceType?: string;
  titleFields: string[];
  listColumns: Array<{ name: string; label: string }>;
  searchFields: string[];
  orderBy: string;
  fields: Field[];
  publicPath?: (row: Record<string, unknown>) => string | null;
  superAdminOnlyDelete?: boolean;
}

const STATUS: Field = {
  name: "verification_status",
  label: "Verification status",
  type: "status",
  required: true,
  help: "VERIFIED only when supported by reliable sources or authorized material.",
};

export const ENTITIES: Record<string, EntityConfig> = {
  artists: {
    key: "artists",
    table: "artists",
    label: "Artist",
    plural: "Artists",
    referenceType: "artist",
    titleFields: ["name_en", "name_ti"],
    listColumns: [
      { name: "name_en", label: "Name" },
      { name: "name_ti", label: "ትግርኛ" },
      { name: "verification_status", label: "Status" },
      { name: "is_featured", label: "Featured" },
    ],
    searchFields: ["name_en", "name_ti", "name_translit"],
    orderBy: "name_en",
    publicPath: (r) => `/artists/${r.slug}`,
    fields: [
      { name: "name_en", label: "Name (English)", type: "text", required: true },
      { name: "name_ti", label: "Name (Tigrinya)", type: "ti" },
      { name: "name_translit", label: "Transliteration", type: "text" },
      { name: "slug", label: "URL slug", type: "slug", from: "name_en", required: true },
      { name: "gender", label: "Singer", type: "select", options: [["female", "Female"], ["male", "Male"], ["group", "Group"], ["unknown", "Unknown"]] },
      { name: "hometown", label: "Hometown", type: "text" },
      { name: "birth_year", label: "Birth year", type: "number" },
      { name: "death_year", label: "Death year", type: "number" },
      { name: "active_from", label: "Active from", type: "number" },
      { name: "active_to", label: "Active to", type: "number" },
      { name: "biography", label: "Biography", type: "markdown", wide: true, help: "Only sourced facts. Add citations below after saving." },
      { name: "musical_history", label: "Musical history", type: "markdown", wide: true },
      { name: "portrait_url", label: "Portrait", type: "image", bucket: "artist-portraits", help: "Only photographs you have permission to publish." },
      { name: "portrait_credit", label: "Portrait credit", type: "text" },
      { name: "portrait_license", label: "Portrait licence / permission", type: "text" },
      { name: "is_featured", label: "Feature on homepage", type: "checkbox" },
      STATUS,
      { name: "verification_note", label: "Verification note", type: "textarea" },
    ],
  },
  songs: {
    key: "songs",
    table: "songs",
    label: "Song",
    plural: "Songs",
    referenceType: "song",
    titleFields: ["title_ti", "title_translit"],
    listColumns: [
      { name: "title_ti", label: "Title" },
      { name: "title_translit", label: "Transliteration" },
      { name: "artist_id", label: "Artist" },
      { name: "verification_status", label: "Status" },
    ],
    searchFields: ["title_ti", "title_translit", "title_en"],
    orderBy: "title_translit",
    publicPath: (r) => `/music/${r.slug}`,
    fields: [
      { name: "title_ti", label: "Title (Tigrinya)", type: "ti", required: true },
      { name: "title_translit", label: "Title (transliteration)", type: "text" },
      { name: "title_en", label: "English title / meaning", type: "text", help: "Only if known." },
      { name: "slug", label: "URL slug", type: "slug", from: "title_translit", required: true },
      { name: "artist_id", label: "Artist", type: "ref", refTable: "artists", required: true },
      { name: "album_id", label: "Album", type: "ref", refTable: "albums" },
      { name: "release_year", label: "Release year (verified only)", type: "number" },
      { name: "decade", label: "Approximate decade", type: "number", help: "e.g. 1980 — used when the exact year is unknown." },
      { name: "genre", label: "Genre", type: "text" },
      { name: "era", label: "Classic or contemporary", type: "select", options: [["classic", "Classic"], ["contemporary", "Contemporary"]] },
      { name: "sound", label: "Sound", type: "select", options: [["traditional", "Traditional"], ["modern", "Modern"], ["fusion", "Fusion"]] },
      {
        name: "categories",
        label: "Romantic themes",
        type: "m2m",
        refTable: "categories",
        join: { table: "song_categories", ownKey: "song_id", otherKey: "category_id" },
        wide: true,
      },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "history", label: "Story behind the song", type: "markdown", wide: true },
      { name: "artwork_url", label: "Album artwork", type: "image", bucket: "album-artwork" },
      { name: "audio_url", label: "Authorized audio link", type: "text", help: "Official channel or licensed platform only." },
      { name: "audio_source_label", label: "Audio source label", type: "text", help: "e.g. Official YouTube channel" },
      { name: "is_featured", label: "Featured song", type: "checkbox" },
      { name: "is_popular_classic", label: "Popular romantic classic", type: "checkbox" },
      STATUS,
      { name: "verification_note", label: "Verification note", type: "textarea" },
    ],
  },
  albums: {
    key: "albums",
    table: "albums",
    label: "Album",
    plural: "Albums",
    referenceType: "album",
    titleFields: ["title_ti", "title_en"],
    listColumns: [
      { name: "title_ti", label: "Title" },
      { name: "artist_id", label: "Artist" },
      { name: "release_year", label: "Year" },
      { name: "verification_status", label: "Status" },
    ],
    searchFields: ["title_ti", "title_en", "title_translit"],
    orderBy: "release_year",
    fields: [
      { name: "title_ti", label: "Title (Tigrinya)", type: "ti" },
      { name: "title_translit", label: "Transliteration", type: "text" },
      { name: "title_en", label: "Title (English)", type: "text" },
      { name: "slug", label: "URL slug", type: "slug", from: "title_translit", required: true },
      { name: "artist_id", label: "Artist", type: "ref", refTable: "artists" },
      { name: "release_year", label: "Release year", type: "number" },
      { name: "label", label: "Record label", type: "text" },
      { name: "format", label: "Format", type: "text", help: "Cassette, LP, CD, digital…" },
      { name: "artwork_url", label: "Artwork", type: "image", bucket: "album-artwork" },
      { name: "artwork_credit", label: "Artwork credit", type: "text" },
      STATUS,
    ],
  },
  vocabulary: {
    key: "vocabulary",
    table: "vocabulary",
    label: "Dictionary entry",
    plural: "Dictionary",
    referenceType: "vocabulary",
    titleFields: ["word_ti", "translit"],
    listColumns: [
      { name: "word_ti", label: "Word" },
      { name: "translit", label: "Transliteration" },
      { name: "meaning_en", label: "Meaning" },
      { name: "verification_status", label: "Status" },
    ],
    searchFields: ["word_ti", "translit", "meaning_en"],
    orderBy: "translit",
    publicPath: (r) => `/dictionary#${r.slug}`,
    fields: [
      { name: "word_ti", label: "Word (Tigrinya)", type: "ti", required: true },
      { name: "translit", label: "Transliteration", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "translit", required: true },
      { name: "meaning_en", label: "English translation", type: "text", required: true },
      { name: "pronunciation", label: "Pronunciation guide", type: "text" },
      { name: "part_of_speech", label: "Part of speech", type: "text" },
      { name: "example_ti", label: "Example (Tigrinya)", type: "ti" },
      { name: "example_translit", label: "Example (transliteration)", type: "text" },
      { name: "example_en", label: "Example (English)", type: "text" },
      { name: "context", label: "Romantic / cultural context", type: "textarea", wide: true },
      { ...STATUS, help: "Mark VERIFIED only after review by a qualified Tigrinya speaker." },
    ],
  },
  categories: {
    key: "categories",
    table: "categories",
    label: "Theme",
    plural: "Themes",
    titleFields: ["name_en", "name_ti"],
    listColumns: [
      { name: "name_en", label: "Name" },
      { name: "name_ti", label: "ትግርኛ" },
      { name: "sort_order", label: "Order" },
    ],
    searchFields: ["name_en", "name_ti"],
    orderBy: "sort_order",
    publicPath: (r) => `/themes/${r.slug}`,
    fields: [
      { name: "name_en", label: "Name (English)", type: "text", required: true },
      { name: "name_ti", label: "Name (Tigrinya)", type: "ti", required: true },
      { name: "slug", label: "Slug", type: "slug", from: "name_en", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "sort_order", label: "Sort order", type: "number" },
    ],
  },
  articles: {
    key: "articles",
    table: "editorial_articles",
    label: "Article",
    plural: "Stories",
    referenceType: "article",
    titleFields: ["title"],
    listColumns: [
      { name: "title", label: "Title" },
      { name: "topic", label: "Topic" },
      { name: "is_published", label: "Published" },
      { name: "verification_status", label: "Status" },
    ],
    searchFields: ["title", "title_ti", "topic"],
    orderBy: "title",
    publicPath: (r) => (r.is_published ? `/stories/${r.slug}` : null),
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "title_ti", label: "Title (Tigrinya)", type: "ti" },
      { name: "slug", label: "Slug", type: "slug", from: "title", required: true },
      { name: "dek", label: "Standfirst", type: "textarea" },
      { name: "topic", label: "Topic", type: "text" },
      { name: "author_name", label: "Author", type: "text" },
      { name: "body", label: "Body (Markdown)", type: "markdown", wide: true },
      { name: "cover_url", label: "Cover image", type: "image", bucket: "archive-photos" },
      { name: "cover_credit", label: "Cover credit", type: "text" },
      { name: "related_song_ids", label: "Related songs", type: "uuidlist", refTable: "songs", wide: true },
      { name: "related_artist_ids", label: "Related artists", type: "uuidlist", refTable: "artists", wide: true },
      { name: "is_published", label: "Published", type: "checkbox" },
      { name: "published_at", label: "Publish date", type: "datetime" },
      STATUS,
    ],
  },
  reels: {
    key: "reels",
    table: "reels",
    label: "Reel",
    plural: "Reels",
    referenceType: "reel",
    titleFields: ["phrase_ti", "phrase_en"],
    listColumns: [
      { name: "phrase_ti", label: "Phrase" },
      { name: "phrase_en", label: "English" },
      { name: "template", label: "Template" },
      { name: "status", label: "Status" },
    ],
    searchFields: ["phrase_ti", "phrase_translit", "phrase_en", "caption"],
    orderBy: "created_at",
    fields: [
      { name: "song_id", label: "Song", type: "ref", refTable: "songs" },
      { name: "artist_id", label: "Artist", type: "ref", refTable: "artists" },
      { name: "template", label: "Template", type: "select", options: [["phrase_card", "Phrase card"], ["artist_spotlight", "Artist spotlight"], ["story_behind", "Story behind the song"], ["on_this_day", "On this day"]] },
      { name: "phrase_ti", label: "Tigrinya phrase", type: "ti", help: "From authorized lyrics only, or a dictionary word." },
      { name: "phrase_translit", label: "Transliteration", type: "text" },
      { name: "phrase_en", label: "English translation", type: "text" },
      { name: "explanation", label: "Short explanation", type: "textarea", wide: true },
      { name: "instagram_url", label: "Instagram Reel URL", type: "text", help: "https://www.instagram.com/reel/…" },
      { name: "caption", label: "Caption", type: "textarea", wide: true },
      { name: "hashtags", label: "Hashtags (comma separated, no #)", type: "tags", wide: true },
      { name: "status", label: "Status", type: "select", options: [["draft", "Draft"], ["scheduled", "Scheduled"], ["published", "Published"]] },
      { name: "scheduled_for", label: "Scheduled for", type: "datetime" },
    ],
  },
  sources: {
    key: "sources",
    table: "sources",
    label: "Source",
    plural: "Sources",
    titleFields: ["title"],
    listColumns: [
      { name: "title", label: "Title" },
      { name: "source_type", label: "Type" },
      { name: "author", label: "Author" },
      { name: "published_on", label: "Date" },
    ],
    searchFields: ["title", "author", "publisher"],
    orderBy: "title",
    superAdminOnlyDelete: true,
    fields: [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      {
        name: "source_type",
        label: "Type",
        type: "select",
        options: [["book", "Book"], ["article", "Article"], ["interview", "Interview"], ["liner_notes", "Liner notes"], ["recording", "Recording"], ["broadcast", "Broadcast"], ["website", "Website"], ["archive", "Archive"], ["oral_history", "Oral history"], ["other", "Other"]],
      },
      { name: "author", label: "Author", type: "text" },
      { name: "publisher", label: "Publisher", type: "text" },
      { name: "url", label: "URL", type: "text" },
      { name: "published_on", label: "Published (free text, e.g. c. 1975)", type: "text" },
      { name: "accessed_on", label: "Accessed on (YYYY-MM-DD)", type: "text" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
    ],
  },
  playlists: {
    key: "playlists",
    table: "playlists",
    label: "Playlist",
    plural: "Playlists",
    titleFields: ["title"],
    listColumns: [
      { name: "title", label: "Title" },
      { name: "is_curated", label: "Curated" },
    ],
    searchFields: ["title", "title_ti"],
    orderBy: "title",
    publicPath: (r) => `/playlists#${r.slug}`,
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "title_ti", label: "Title (Tigrinya)", type: "ti" },
      { name: "slug", label: "Slug", type: "slug", from: "title", required: true },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "is_curated", label: "Public curated playlist", type: "checkbox" },
      {
        name: "songs",
        label: "Songs (in order)",
        type: "m2m",
        refTable: "songs",
        join: { table: "playlist_songs", ownKey: "playlist_id", otherKey: "song_id", ordered: true },
        wide: true,
      },
    ],
  },
};

export const STATUS_OPTIONS: Array<[string, string]> = [
  ["needs_review", "Needs review"],
  ["community_submitted", "Community submitted"],
  ["verified", "Verified"],
];
