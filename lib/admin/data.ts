import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { isDemoMode, loadArchive } from "@/lib/data";
import { matches } from "@/lib/normalize";
import { ENTITIES, type EntityConfig } from "@/lib/admin/entities";

type Row = Record<string, unknown> & { id: string };

const SEED_TABLE: Record<string, string> = {
  artists: "artists",
  songs: "songs",
  albums: "albums",
  vocabulary: "vocabulary",
  categories: "categories",
  editorial_articles: "editorial_articles",
  reels: "reels",
  sources: "sources",
  playlists: "playlists",
  song_categories: "song_categories",
  playlist_songs: "playlist_songs",
  lyrics: "lyrics",
  translations: "translations",
  lyric_annotations: "lyric_annotations",
  content_references: "content_references",
};

/** Reads a whole table: from Supabase (as the signed-in editor) or from the demo seed. */
export async function readTable(table: string): Promise<Row[]> {
  if (isDemoMode) {
    const a = (await loadArchive()) as unknown as Record<string, Row[]>;
    return [...(a[SEED_TABLE[table]] ?? [])];
  }
  const sb = (await createServerSupabase())!;
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...((data ?? []) as Row[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export function getEntity(key: string): EntityConfig | null {
  return ENTITIES[key] ?? null;
}

export function rowTitle(cfg: EntityConfig, row: Record<string, unknown>) {
  return cfg.titleFields.map((f) => row[f]).filter(Boolean).join(" · ") || "(untitled)";
}

export async function listRows(cfg: EntityConfig, q?: string, status?: string) {
  let rows = await readTable(cfg.table);
  if (q) rows = rows.filter((r) => matches(q, cfg.searchFields.map((f) => r[f] as string)));
  if (status) rows = rows.filter((r) => r.verification_status === status || r.status === status);
  return rows.sort((a, b) => String(a[cfg.orderBy] ?? "").localeCompare(String(b[cfg.orderBy] ?? ""), undefined, { numeric: true }));
}

export async function getRow(cfg: EntityConfig, id: string) {
  const rows = await readTable(cfg.table);
  return rows.find((r) => r.id === id) ?? null;
}

const LABEL: Record<string, (r: Row) => string> = {
  artists: (r) => `${r.name_en}${r.name_ti ? ` · ${r.name_ti}` : ""}`,
  albums: (r) => String(r.title_ti ?? r.title_en ?? r.slug),
  songs: (r) => `${r.title_ti}${r.title_translit ? ` · ${r.title_translit}` : ""}`,
  categories: (r) => `${r.name_en} · ${r.name_ti}`,
};

export async function refOptions(table: string) {
  const rows = await readTable(table);
  return rows.map((r) => ({ id: r.id, label: LABEL[table]?.(r) ?? r.id })).sort((a, b) => a.label.localeCompare(b.label));
}

export async function m2mSelected(join: { table: string; ownKey: string; otherKey: string; ordered?: boolean }, id: string) {
  const rows = (await readTable(join.table)).filter((r) => r[join.ownKey] === id);
  if (join.ordered) rows.sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0));
  return rows.map((r) => String(r[join.otherKey]));
}

export async function referencesFor(type: string, id: string) {
  const [refs, sources] = await Promise.all([readTable("content_references"), readTable("sources")]);
  return refs
    .filter((r) => r.entity_type === type && r.entity_id === id)
    .map((r) => ({
      id: r.id,
      field: (r.field as string | null) ?? null,
      locator: (r.locator as string | null) ?? null,
      source: sources.find((s) => s.id === r.source_id) ?? null,
    }));
}

export async function revisionsFor(table: string, id: string, limit = 15) {
  if (isDemoMode) return [];
  const sb = (await createServerSupabase())!;
  const { data } = await sb
    .from("revisions")
    .select("id, action, changed_at, changed_by, old_data, new_data")
    .eq("table_name", table)
    .eq("record_id", id)
    .order("changed_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

/** Keys that differ between two revision snapshots (for the history view). */
export function changedKeys(oldData: Record<string, unknown> | null, newData: Record<string, unknown> | null) {
  if (!oldData || !newData) return [];
  return Object.keys(newData).filter(
    (k) => !["updated_at", "view_count"].includes(k) && JSON.stringify(oldData[k]) !== JSON.stringify(newData[k]),
  );
}
