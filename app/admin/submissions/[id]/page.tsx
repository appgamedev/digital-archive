import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/data";
import { ActionForm } from "@/components/admin/action-form";
import { reviewSubmission, getSubmissionFileUrl } from "@/app/admin/actions";
import { formatDate, RIGHTS_LABEL } from "@/lib/utils";
import type { Submission } from "@/lib/types";

export default async function SubmissionDetail({ params }: { params: Promise<{ id: string }> }) {
  if (isDemoMode) notFound();
  const { id } = await params;
  const sb = (await createServerSupabase())!;
  const { data } = await sb.from("submissions").select("*, songs(title_ti, slug), artists(name_en, slug)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const s = data as Submission & { songs: { title_ti: string; slug: string } | null; artists: { name_en: string; slug: string } | null };
  const fileUrl = s.attachment_path ? await getSubmissionFileUrl(s.attachment_path) : null;
  const p = s.payload as Record<string, string | undefined>;

  // Deep links that pre-fill the matching admin form.
  const createHref =
    s.type === "missing_song"
      ? `/admin/songs/new?${new URLSearchParams({ title_ti: p.title_ti ?? "", title_translit: p.title_translit ?? "", verification_status: "community_submitted" })}`
      : s.song_id && (s.type === "lyrics" || s.type === "translation")
        ? `/admin/songs/${s.song_id}/lyrics`
        : s.song_id
          ? `/admin/songs/${s.song_id}`
          : s.artist_id
            ? `/admin/artists/${s.artist_id}`
            : null;

  return (
    <div className="space-y-8">
      <Link href="/admin/submissions" className="text-xs text-muted hover:text-accent">← Submissions</Link>
      <header>
        <p className="eyebrow">{s.type.replace(/_/g, " ")} · {s.status.replace("_", " ")}</p>
        <h1 className="mt-2 text-4xl">{s.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {formatDate(s.created_at)} · {s.contributor_name ?? "Anonymous"}{s.contributor_email && ` <${s.contributor_email}>`} · {s.credit_publicly ? "wishes to be credited" : "does not want public credit"}
        </p>
      </header>
      <dl className="card grid gap-4 p-5 text-sm md:grid-cols-2">
        {s.songs && <div><dt className="label">Song</dt><dd><Link href={`/music/${s.songs.slug}`} lang="ti" className="link-underline">{s.songs.title_ti}</Link></dd></div>}
        {s.artists && <div><dt className="label">Artist</dt><dd>{s.artists.name_en}</dd></div>}
        {Object.entries(p).filter(([, v]) => v).map(([k, v]) => (
          <div key={k}><dt className="label">{k.replace(/_/g, " ")}</dt><dd lang={k === "title_ti" ? "ti" : undefined} className="break-words">{k === "source_url" ? <a href={v} target="_blank" rel="noopener noreferrer" className="link-underline">{v}</a> : v}</dd></div>
        ))}
        {s.rights && <div><dt className="label">Rights</dt><dd>{RIGHTS_LABEL[s.rights]}</dd></div>}
        {s.rights_statement && <div className="md:col-span-2"><dt className="label">Permission statement</dt><dd>{s.rights_statement}</dd></div>}
        {fileUrl && <div><dt className="label">Attachment</dt><dd><a href={fileUrl} target="_blank" rel="noopener noreferrer" className="link-underline text-accent">Open (link valid 5 min)</a></dd></div>}
      </dl>
      {s.body && <pre lang="ti" className="card whitespace-pre-wrap p-5 font-sans text-[0.95rem] leading-relaxed">{s.body}</pre>}
      {createHref && <Link href={createHref} className="link-underline inline-block text-accent">Open the related editor to apply this →</Link>}
      <section className="border-t border-line pt-6">
        <h2 className="mb-4 text-2xl">Decision</h2>
        <ActionForm action={reviewSubmission.bind(null, s.id)} submitLabel="Record decision">
          <div className="flex flex-wrap gap-4 text-sm">
            {[["approved", "Approve"], ["needs_info", "Needs more information"], ["rejected", "Reject"], ["pending", "Back to pending"]].map(([v, l]) => (
              <label key={v} className="flex items-center gap-2"><input type="radio" name="status" value={v} defaultChecked={s.status === v} /> {l}</label>
            ))}
          </div>
          <div><label className="label" htmlFor="review_note">Note to contributor (shown in their account)</label><textarea id="review_note" name="review_note" defaultValue={s.review_note ?? ""} className="field min-h-[80px]" /></div>
        </ActionForm>
      </section>
    </div>
  );
}
