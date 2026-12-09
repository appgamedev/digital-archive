import Link from "next/link";
import { notFound } from "next/navigation";
import { readTable } from "@/lib/admin/data";
import { ActionForm, ConfirmButton } from "@/components/admin/action-form";
import { deleteAnnotation, deleteLyric, deleteTranslation, saveAnnotation, saveExcerpt, saveLyric, saveTranslation } from "@/app/admin/actions";
import { VerificationBadge } from "@/components/verification-badge";
import { STATUS_OPTIONS } from "@/lib/admin/entities";
import { isDemoMode } from "@/lib/data";
import { MAX_EXCERPT_LINES, RIGHTS_LABEL } from "@/lib/utils";
import type { Lyric, Translation, Annotation, VerificationStatus } from "@/lib/types";

const KINDS = [["expression", "Romantic expression"], ["metaphor", "Metaphor"], ["cultural_reference", "Cultural reference"], ["emotional_meaning", "Emotional meaning"], ["untranslatable", "No direct English equivalent"]];

function StatusSelect({ value }: { value?: string }) {
  return (
    <select name="verification_status" defaultValue={value ?? "needs_review"} className="field">
      {STATUS_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

function LyricFields({ l, sources }: { l?: Lyric; sources: Array<Record<string, unknown>> }) {
  return (
    <>
      {l && <input type="hidden" name="id" value={l.id} />}
      <div className="grid gap-3 md:grid-cols-3">
        <div><label className="label">Version label</label><input name="version_label" defaultValue={l?.version_label ?? "Original"} className="field" /></div>
        <div>
          <label className="label">Script</label>
          <select name="script" defaultValue={l?.script ?? "ethiopic"} className="field"><option value="ethiopic">Tigrinya (Ge&apos;ez)</option><option value="latin">Transliteration (Latin)</option></select>
        </div>
        <div>
          <label className="label">Rights basis *</label>
          <select name="rights" defaultValue={l?.rights ?? ""} className="field" required>
            <option value="">Choose…</option>
            {Object.entries(RIGHTS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Lines (one per line; keep line numbers aligned across scripts and translation)</label>
        <textarea name="lines" defaultValue={l?.lines.join("\n")} lang={l?.script === "latin" ? undefined : "ti"} className="field min-h-[180px] font-ethiopic" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div><label className="label">Rights holder</label><input name="rights_holder" defaultValue={l?.rights_holder ?? ""} className="field" /></div>
        <div><label className="label">Authorized source URL</label><input name="external_url" defaultValue={l?.external_url ?? ""} className="field" /></div>
        <div><label className="label">Permission note (internal)</label><input name="permission_note" defaultValue={l?.permission_note ?? ""} className="field" /></div>
        <div><label className="label">Contributor credit</label><input name="contributor_name" defaultValue={l?.contributor_name ?? ""} className="field" /></div>
        <div>
          <label className="label">Source</label>
          <select name="source_id" defaultValue={l?.source_id ?? ""} className="field"><option value="">—</option>{sources.map((s) => <option key={String(s.id)} value={String(s.id)}>{String(s.title)}</option>)}</select>
        </div>
        <div><label className="label">Verification</label><StatusSelect value={l?.verification_status} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={l?.is_published ?? false} /> Published (visible on the site)</label>
    </>
  );
}

export default async function LyricsAdmin({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await params;
  if (entity !== "songs") notFound();
  const [songs, lyricsAll, translationsAll, notesAll, sources] = await Promise.all(["songs", "lyrics", "translations", "lyric_annotations", "sources"].map(readTable));
  const song = songs.find((s) => s.id === id);
  if (!song) notFound();
  const lyrics = lyricsAll.filter((l) => l.song_id === id) as unknown as Lyric[];
  const translations = translationsAll.filter((t) => lyrics.some((l) => l.id === t.lyric_id)) as unknown as Translation[];
  const notes = (notesAll.filter((n) => n.song_id === id) as unknown as Annotation[]).sort((a, b) => (a.line_index ?? -1) - (b.line_index ?? -1));

  return (
    <div className="space-y-14">
      <header>
        <Link href={`/admin/songs/${id}`} className="text-xs text-muted hover:text-accent">← Song details</Link>
        <h1 lang="ti" className="mt-2 text-4xl">{String(song.title_ti)}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Only publish lyrics that are owned by the submitter, licensed, public domain, or a short excerpt for commentary — or store a link to an authorized source. Never paste lyrics scraped from other websites.
        </p>
      </header>

      <section className="rounded-sm border border-gold/50 bg-gold/5 p-5">
        <h2 className="text-2xl">Add a short excerpt</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Quote at most {MAX_EXCERPT_LINES} lines, only to explain or translate them. Always credit the songwriter or performer and link to where the full song
          can be heard or read. Don&apos;t paste a whole verse or chorus. Do not copy unattributed text from comments or posts; check it against the recording.
        </p>
        <div className="mt-5">
          <ActionForm action={saveExcerpt.bind(null, id)} submitLabel="Add excerpt" disabled={isDemoMode}>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="label" htmlFor="ex-ti">Tigrinya (1–{MAX_EXCERPT_LINES} lines) *</label>
                <textarea id="ex-ti" name="lines_ti" rows={MAX_EXCERPT_LINES} lang="ti" className="field min-h-0 font-ethiopic text-lg" required />
              </div>
              <div>
                <label className="label" htmlFor="ex-la">Transliteration</label>
                <textarea id="ex-la" name="lines_la" rows={MAX_EXCERPT_LINES} className="field min-h-0 italic" />
              </div>
              <div>
                <label className="label" htmlFor="ex-en">English translation</label>
                <textarea id="ex-en" name="lines_en" rows={MAX_EXCERPT_LINES} className="field min-h-0" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="ex-note">What the lines mean *</label>
              <textarea id="ex-note" name="note" className="field min-h-[80px]" placeholder="Explain the imagery, expressions or emotion in these lines." required />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div><label className="label" htmlFor="ex-credit">Credit: songwriter / performer *</label><input id="ex-credit" name="rights_holder" className="field" required /></div>
              <div><label className="label" htmlFor="ex-src">Link to the full song *</label><input id="ex-src" name="external_url" type="url" placeholder="https://… (official recording or authorized source)" className="field" required /></div>
              <div><label className="label" htmlFor="ex-by">Contributor credit</label><input id="ex-by" name="contributor_name" className="field" /></div>
              <div><label className="label" htmlFor="ex-tr">Translator</label><input id="ex-tr" name="translator_name" className="field" /></div>
              <div><label className="label" htmlFor="ex-label">Label</label><input id="ex-label" name="version_label" defaultValue="Excerpt" className="field" /></div>
              <div><label className="label">Verification</label><StatusSelect /></div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked /> Publish on the song page</label>
          </ActionForm>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl">Lyric versions</h2>
        <div className="space-y-6">
          {lyrics.map((l) => (
            <details key={l.id} className="card p-5">
              <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                <strong>{l.version_label}</strong>
                <span className="text-sm text-muted">{l.script === "ethiopic" ? "Tigrinya" : "Transliteration"} · {RIGHTS_LABEL[l.rights]} · {l.lines.length} lines</span>
                <VerificationBadge status={l.verification_status} />
                {!l.is_published && <span className="text-xs uppercase text-muted">Unpublished</span>}
              </summary>
              <div className="mt-5 space-y-4">
                <ActionForm action={saveLyric.bind(null, id)} disabled={isDemoMode}><LyricFields l={l} sources={sources} /></ActionForm>
                <form action={deleteLyric.bind(null, id, l.id)}><ConfirmButton label="Delete version" disabled={isDemoMode} /></form>
              </div>
            </details>
          ))}
          <details className="card p-5" open={lyrics.length === 0}>
            <summary className="cursor-pointer font-medium text-accent">+ Add lyric version</summary>
            <div className="mt-5"><ActionForm action={saveLyric.bind(null, id)} submitLabel="Add version" disabled={isDemoMode}><LyricFields sources={sources} /></ActionForm></div>
          </details>
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-2xl">English translations</h2>
        <p className="mb-4 text-sm text-muted">Translations can only be marked Verified by a user flagged as a qualified Tigrinya speaker.</p>
        <div className="space-y-6">
          {[...translations, null].map((t, i) => (
            <details key={t?.id ?? "new"} className="card p-5" open={!t && translations.length === 0 && lyrics.length > 0}>
              <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                {t ? (<><strong>{lyrics.find((l) => l.id === t.lyric_id)?.version_label}</strong><span className="text-sm text-muted">{t.translator_name ?? "Uncredited"} · {t.lines.length} lines</span><VerificationBadge status={t.verification_status as VerificationStatus} /></>) : <span className="font-medium text-accent">+ Add translation</span>}
              </summary>
              <div className="mt-5 space-y-4">
                <ActionForm action={saveTranslation.bind(null, id)} submitLabel={t ? "Save" : "Add translation"} disabled={isDemoMode || lyrics.length === 0}>
                  {t && <input type="hidden" name="id" value={t.id} />}
                  <div className="grid gap-3 md:grid-cols-3">
                    <div>
                      <label className="label">Translates</label>
                      <select name="lyric_id" defaultValue={t?.lyric_id ?? lyrics[0]?.id} className="field">
                        {lyrics.map((l) => <option key={l.id} value={l.id}>{l.version_label} ({l.script})</option>)}
                      </select>
                    </div>
                    <div><label className="label">Translator</label><input name="translator_name" defaultValue={t?.translator_name ?? ""} className="field" /></div>
                    <div><label className="label">Verification</label><StatusSelect value={t?.verification_status} /></div>
                  </div>
                  <div><label className="label">Lines (aligned with the original)</label><textarea name="lines" defaultValue={t?.lines.join("\n")} className="field min-h-[160px]" /></div>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_original_work" defaultChecked={t?.is_original_work ?? true} /> Original translation by the credited translator</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={t?.is_published ?? false} /> Published</label>
                </ActionForm>
                {t && <form action={deleteTranslation.bind(null, id, t.id)}><ConfirmButton label="Delete translation" disabled={isDemoMode} /></form>}
              </div>
              <span className="sr-only">{i}</span>
            </details>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl">Notes on meaning</h2>
        <ul className="mb-6 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="card flex items-start justify-between gap-4 p-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wider text-gold">{KINDS.find((k) => k[0] === n.kind)?.[1]}{n.line_index !== null && ` · line ${n.line_index + 1}`}</p>
                {n.term_ti && <p lang="ti" className="mt-1 text-lg">{n.term_ti} <span className="text-sm italic text-muted">{n.term_translit}</span></p>}
                <p className="mt-1">{n.body}</p>
              </div>
              <form action={deleteAnnotation.bind(null, id, n.id)}><button className="text-xs text-red-700 hover:underline" disabled={isDemoMode}>Remove</button></form>
            </li>
          ))}
        </ul>
        <details className="card p-5">
          <summary className="cursor-pointer font-medium text-accent">+ Add note</summary>
          <div className="mt-5">
            <ActionForm action={saveAnnotation.bind(null, id)} submitLabel="Add note" disabled={isDemoMode}>
              <div className="grid gap-3 md:grid-cols-4">
                <div><label className="label">Line no. (blank = whole song)</label><input name="line_index" type="number" min={1} className="field" /></div>
                <div><label className="label">Kind</label><select name="kind" className="field">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <div><label className="label">Term (Tigrinya)</label><input name="term_ti" lang="ti" className="field" /></div>
                <div><label className="label">Term (transliteration)</label><input name="term_translit" className="field" /></div>
              </div>
              <div><label className="label">Explanation</label><textarea name="body" className="field" /></div>
              <div className="grid gap-3 md:grid-cols-2">
                <div><label className="label">Author</label><input name="author_name" className="field" /></div>
                <div><label className="label">Verification</label><StatusSelect /></div>
              </div>
            </ActionForm>
          </div>
        </details>
      </section>
    </div>
  );
}
