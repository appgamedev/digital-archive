export type VerificationStatus = "verified" | "community_submitted" | "needs_review";
export type UserRole = "super_admin" | "editor" | "contributor";
export type LyricRights = "owned_by_submitter" | "licensed" | "public_domain" | "short_excerpt" | "link_only";
export type SubmissionType =
  | "missing_song"
  | "artist_info"
  | "song_correction"
  | "lyrics"
  | "translation"
  | "historical_photo"
  | "audio_reference"
  | "personal_memory";
export type SubmissionStatus = "pending" | "approved" | "rejected" | "needs_info";

interface Timestamps {
  created_at: string;
  updated_at: string;
}

export interface Artist extends Timestamps {
  id: string;
  slug: string;
  name_en: string;
  name_ti: string | null;
  name_translit: string | null;
  gender: "male" | "female" | "group" | "unknown";
  birth_year: number | null;
  death_year: number | null;
  active_from: number | null;
  active_to: number | null;
  hometown: string | null;
  biography: string | null;
  musical_history: string | null;
  portrait_url: string | null;
  portrait_credit: string | null;
  portrait_license: string | null;
  is_featured: boolean;
  verification_status: VerificationStatus;
  verification_note: string | null;
}

export interface Album extends Timestamps {
  id: string;
  slug: string;
  artist_id: string | null;
  title_en: string | null;
  title_ti: string | null;
  title_translit: string | null;
  release_year: number | null;
  label: string | null;
  format: string | null;
  artwork_url: string | null;
  artwork_credit: string | null;
  verification_status: VerificationStatus;
}

export interface Song extends Timestamps {
  id: string;
  slug: string;
  artist_id: string;
  album_id: string | null;
  title_ti: string;
  title_translit: string | null;
  title_en: string | null;
  release_year: number | null;
  decade: number | null;
  genre: string | null;
  era: "classic" | "contemporary" | null;
  sound: "traditional" | "modern" | "fusion" | null;
  description: string | null;
  history: string | null;
  artwork_url: string | null;
  audio_url: string | null;
  audio_source_label: string | null;
  is_featured: boolean;
  is_popular_classic: boolean;
  verification_status: VerificationStatus;
  verification_note: string | null;
  view_count: number;
}

export interface Lyric extends Timestamps {
  id: string;
  song_id: string;
  version_label: string;
  script: "ethiopic" | "latin";
  lines: string[];
  rights: LyricRights;
  rights_holder: string | null;
  permission_note: string | null;
  external_url: string | null;
  source_id: string | null;
  contributor_name: string | null;
  verification_status: VerificationStatus;
  is_published: boolean;
}

export interface Translation extends Timestamps {
  id: string;
  lyric_id: string;
  language: string;
  lines: string[];
  translator_name: string | null;
  is_original_work: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  source_id: string | null;
  verification_status: VerificationStatus;
  is_published: boolean;
}

export interface Annotation extends Timestamps {
  id: string;
  song_id: string;
  line_index: number | null;
  kind: "expression" | "metaphor" | "cultural_reference" | "emotional_meaning" | "untranslatable";
  term_ti: string | null;
  term_translit: string | null;
  body: string;
  author_name: string | null;
  verification_status: VerificationStatus;
}

export interface Category extends Timestamps {
  id: string;
  slug: string;
  name_en: string;
  name_ti: string;
  description: string | null;
  sort_order: number;
}

export interface SongCategory {
  song_id: string;
  category_id: string;
  curator_note: string | null;
}

export interface Vocabulary extends Timestamps {
  id: string;
  slug: string;
  word_ti: string;
  translit: string;
  meaning_en: string;
  pronunciation: string | null;
  part_of_speech: string | null;
  example_ti: string | null;
  example_translit: string | null;
  example_en: string | null;
  context: string | null;
  reviewed_by: string | null;
  verification_status: VerificationStatus;
}

export interface Article extends Timestamps {
  id: string;
  slug: string;
  title: string;
  title_ti: string | null;
  dek: string | null;
  body: string;
  cover_url: string | null;
  cover_credit: string | null;
  author_name: string | null;
  topic: string | null;
  related_song_ids: string[];
  related_artist_ids: string[];
  is_published: boolean;
  published_at: string | null;
  verification_status: VerificationStatus;
}

export interface Reel extends Timestamps {
  id: string;
  song_id: string | null;
  artist_id: string | null;
  phrase_ti: string | null;
  phrase_translit: string | null;
  phrase_en: string | null;
  explanation: string | null;
  instagram_url: string | null;
  caption: string | null;
  hashtags: string[];
  template: "phrase_card" | "artist_spotlight" | "story_behind" | "on_this_day";
  status: "draft" | "scheduled" | "published";
  scheduled_for: string | null;
}

export interface Source extends Timestamps {
  id: string;
  title: string;
  source_type: string;
  author: string | null;
  publisher: string | null;
  url: string | null;
  published_on: string | null;
  accessed_on: string | null;
  notes: string | null;
}

export interface ContentReference {
  id: string;
  source_id: string;
  entity_type: string;
  entity_id: string;
  field: string | null;
  locator: string | null;
  note: string | null;
}

export interface Playlist extends Timestamps {
  id: string;
  slug: string;
  title: string;
  title_ti: string | null;
  description: string | null;
  is_curated: boolean;
  owner_id: string | null;
}

export interface PlaylistSong {
  playlist_id: string;
  song_id: string;
  position: number;
}

export interface RelatedArtist {
  artist_id: string;
  related_artist_id: string;
  note: string | null;
}

export interface Submission extends Timestamps {
  id: string;
  type: SubmissionType;
  status: SubmissionStatus;
  song_id: string | null;
  artist_id: string | null;
  title: string;
  body: string | null;
  payload: Record<string, unknown>;
  rights: LyricRights | null;
  rights_statement: string | null;
  attachment_path: string | null;
  contributor_name: string | null;
  contributor_email: string | null;
  credit_publicly: boolean;
  submitted_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
}

export interface Profile extends Timestamps {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  bio: string | null;
  speaks_tigrinya: boolean;
}

/** Everything the public site needs, loaded once per request. */
export interface Archive {
  artists: Artist[];
  albums: Album[];
  songs: Song[];
  categories: Category[];
  song_categories: SongCategory[];
  lyrics: Lyric[];
  translations: Translation[];
  lyric_annotations: Annotation[];
  vocabulary: Vocabulary[];
  editorial_articles: Article[];
  reels: Reel[];
  sources: Source[];
  content_references: ContentReference[];
  playlists: Playlist[];
  playlist_songs: PlaylistSong[];
  related_artists: RelatedArtist[];
}

/** Song joined with its artist and derived availability flags. */
export interface SongView extends Song {
  artist: Artist;
  album: Album | null;
  categories: Category[];
  hasLyrics: boolean;
  hasTranslation: boolean;
  decadeValue: number | null;
}
