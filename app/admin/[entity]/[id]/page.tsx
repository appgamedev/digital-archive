import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntity, getRow, m2mSelected, refOptions, referencesFor, revisionsFor, readTable, rowTitle, changedKeys } from "@/lib/admin/data";
import { EntityForm } from "@/components/admin/entity-form";
import { ActionForm, ConfirmButton } from "@/components/admin/action-form";
import { addReference, deleteEntity, deleteReference } from "@/app/admin/actions";
import { isDemoMode } from "@/lib/data";
import { formatDate } from "@/lib/utils";

type Params = Promise<{ entity: string; id: string }>;
type SP = Promise<Record<string, string | undefined>>;

export default async function EntityEdit({ params, searchParams }: { params: Params; searchParams: SP }) {
  const { entity, id } = await params;
  const sp = await searchParams;
  const cfg = getEntity(entity);
  if (!cfg) notFound();
  const isNew = id === "new";
  const row = isNew ? null : await getRow(cfg, id);
  if (!isNew && !row) notFound();

  // Options for reference / list fields
  const refTables = [...new Set(cfg.fields.filter((f) => f.refTable).map((f) => f.refTable!))];
  const options = Object.fromEntries(await Promise.all(refTables.map(async (t) => [t, await refOptions(t)] as const)));
  const m2mValues: Record<string, string[]> = {};
  for (const f of cfg.fields.filter((f) => f.type === "m2m")) m2mValues[f.name] = row ? await m2mSelected(f.join!, row.id) : [];

  // Prefill new records from query string (e.g. from a submission or "Prepare Reel")
  let values: Record<string, unknown> = row ?? {};
  if (isNew) {
    values = Object.fromEntries(cfg.fields.filter((f) => sp[f.name]).map((f) => [f.name, sp[f.name]]));
    if (cfg.key === "reels" && sp.from_song) values = { ...values, ...(await reelDefaults(sp.from_song)) };
    if (!values.verification_status) values.verification_status = "needs_review";
  }

  const refs = !isNew && cfg.referenceType ? await referencesFor(cfg.referenceType, id) : [];
  const sources = cfg.referenceType && !isNew ? await readTable("sources") : [];
  const revisions = !isNew ? await revisionsFor(cfg.table, id) : [];
  const publicHref = row && cfg.publicPath ? cfg.publicPath(row) : null;
  const backTo = `/admin/${cfg.key}/${id}`;

  return (
    <div className="space-y-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href={`/admin/${cfg.key}`} className="text-xs text-muted hover:text-accent">← {cfg.plural}</Link>
          <h1 className="mt-2 text-4xl" lang="ti">{isNew ? `New ${cfg.label.toLowerCase()}` : rowTitle(cfg, row!)}</h1>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          {publicHref && <Link href={publicHref} className="link-underline">View on site</Link>}
          {cfg.key === "songs" && !isNew && (
            <>
              <Link href={`/admin/songs/${id}/lyrics`} className="link-underline text-accent">Lyrics, translations &amp; notes →</Link>
              <Link href={`/admin/reels/new?from_song=${id}`} className="link-underline text-accent">Prepare a Reel →</Link>
            </>
          )}
        </div>
      </header>
      {sp.saved && <p className="rounded-sm bg-emerald-700/10 p-3 text-sm">Created.</p>}
      {sp.error && <p className="rounded-sm bg-red-700/10 p-3 text-sm">{sp.error === "forbidden" ? "Only a Super Administrator can delete this." : sp.error}</p>}

      <EntityForm entityKey={cfg.key} id={isNew ? null : id} fields={cfg.fields} values={values} options={options} m2mValues={m2mValues} demo={isDemoMode} />

      {cfg.referenceType && !isNew && (
        <section className="border-t border-line pt-8">
          <h2 className="mb-1 text-2xl">Citations</h2>
          <p className="mb-4 text-sm text-muted">Every record should have a source. Link this record to entries under <Link href="/admin/sources" className="link-underline">Sources</Link>.</p>
          {refs.length > 0 && (
            <ul className="mb-6 divide-y divide-line border-y border-line text-sm">
              {refs.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 py-2">
                  <span><strong>{String(r.source?.title ?? "Missing source")}</strong>{r.field ? ` — ${r.field}` : ""}{r.locator ? `, ${r.locator}` : ""}</span>
                  <form action={deleteReference.bind(null, r.id, backTo)}><button className="text-xs text-red-700 hover:underline" disabled={isDemoMode}>Remove</button></form>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addReference.bind(null, cfg.referenceType, id, backTo)} submitLabel="Add citation" className="grid gap-3 md:grid-cols-4 md:items-end" disabled={isDemoMode}>
            <div className="md:col-span-2">
              <label className="label" htmlFor="source_id">Source</label>
              <select id="source_id" name="source_id" className="field">
                <option value="">Choose…</option>
                {sources.map((s) => <option key={s.id} value={s.id}>{String(s.title)}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="field">Supports field</label><input id="field" name="field" placeholder="e.g. release_year" className="field" /></div>
            <div><label className="label" htmlFor="locator">Page / timestamp</label><input id="locator" name="locator" className="field" /></div>
          </ActionForm>
        </section>
      )}

      {!isNew && (
        <section className="border-t border-line pt-8">
          <h2 className="mb-3 text-2xl">Revision history</h2>
          {revisions.length === 0 ? <p className="text-sm text-muted">{isDemoMode ? "Revisions are recorded by the database." : "No revisions yet."}</p> : (
            <ol className="space-y-2 text-sm">
              {revisions.map((r) => (
                <li key={r.id} className="flex gap-3">
                  <span className="w-44 shrink-0 text-muted">{formatDate(r.changed_at)} {new Date(r.changed_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="w-16 shrink-0 uppercase tracking-wider text-gold">{r.action}</span>
                  <span>{changedKeys(r.old_data, r.new_data).join(", ") || "—"}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {!isNew && (
        <section className="border-t border-line pt-8">
          <form action={deleteEntity.bind(null, cfg.key, id)}>
            <ConfirmButton label={`Delete ${cfg.label.toLowerCase()}`} message={`Delete “${rowTitle(cfg, row!)}” permanently? Its revision history is kept, but the record and its links are removed. This cannot be undone.`} disabled={isDemoMode} />
          </form>
        </section>
      )}
    </div>
  );
}

/** Builds Reel defaults from a song record: phrase from its published lyric, caption template, hashtags. */
async function reelDefaults(songId: string) {
  const [songs, artists, lyrics, translations] = await Promise.all(["songs", "artists", "lyrics", "translations"].map(readTable));
  const song = songs.find((s) => s.id === songId);
  if (!song) return {};
  const artist = artists.find((a) => a.id === song.artist_id);
  const orig = lyrics.find((l) => l.song_id === songId && l.script === "ethiopic" && (l.lines as string[]).length && ["owned_by_submitter", "licensed", "public_domain", "short_excerpt"].includes(String(l.rights)));
  const lat = lyrics.find((l) => l.song_id === songId && l.script === "latin" && l.version_label === orig?.version_label);
  const tr = orig ? translations.find((t) => t.lyric_id === orig.id) : undefined;
  const phrase_ti = (orig?.lines as string[] | undefined)?.[0] ?? "";
  const phrase_translit = (lat?.lines as string[] | undefined)?.[0] ?? "";
  const phrase_en = (tr?.lines as string[] | undefined)?.[0] ?? "";
  const artistName = String(artist?.name_en ?? "");
  return {
    song_id: songId,
    artist_id: song.artist_id,
    template: "phrase_card",
    phrase_ti,
    phrase_translit,
    phrase_en,
    caption: `${phrase_ti}${phrase_translit ? ` · ${phrase_translit}` : ""}${phrase_en ? ` · “${phrase_en}”` : ""}\n\nFrom “${song.title_ti}”${song.title_translit ? ` (${song.title_translit})` : ""} by ${artistName}.\n\n[Add a short explanation of the phrase here.]\n\nFull translation and notes in the ፍቕሪ Archive.`,
    hashtags: ["Eritrea", "Tigrinya", "EritreanMusic", "ፍቕሪ", artistName.replace(/\s+/g, "")].filter(Boolean),
    status: "draft",
  };
}
