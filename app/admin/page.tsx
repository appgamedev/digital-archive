import Link from "next/link";
import { readTable, changedKeys } from "@/lib/admin/data";
import { isDemoMode } from "@/lib/data";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const [songs, artists, vocab, articles, reels] = await Promise.all(["songs", "artists", "vocabulary", "editorial_articles", "reels"].map(readTable));
  let pending: Array<{ id: string; title: string; type: string; created_at: string }> = [];
  let revisions: Array<{ id: number; table_name: string; record_id: string; action: string; changed_at: string; old_data: Record<string, unknown> | null; new_data: Record<string, unknown> | null }> = [];
  if (!isDemoMode) {
    const sb = (await createServerSupabase())!;
    const [p, r] = await Promise.all([
      sb.from("submissions").select("id,title,type,created_at").eq("status", "pending").order("created_at").limit(8),
      sb.from("revisions").select("id,table_name,record_id,action,changed_at,old_data,new_data").order("changed_at", { ascending: false }).limit(10),
    ]);
    pending = p.data ?? [];
    revisions = r.data ?? [];
  }
  const all = [...songs, ...artists, ...vocab];
  const count = (s: string) => all.filter((r) => r.verification_status === s).length;
  const stats = [
    ["Songs", songs.length, "/admin/songs"],
    ["Artists", artists.length, "/admin/artists"],
    ["Dictionary", vocab.length, "/admin/vocabulary"],
    ["Stories", articles.length, "/admin/articles"],
    ["Reels", reels.length, "/admin/reels"],
    ["Pending submissions", isDemoMode ? "—" : pending.length, "/admin/submissions"],
  ] as const;

  return (
    <div className="space-y-12">
      {sp.error === "super_admin_only" && <p className="rounded-sm bg-amber-600/10 p-3 text-sm">That page is for Super Administrators only.</p>}
      <header>
        <h1 className="text-4xl">Archive overview</h1>
        <p className="mt-1 text-muted">Accuracy before completeness.</p>
      </header>
      <section className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map(([l, n, h]) => (
          <Link key={l} href={h} className="card p-5 hover:border-gold">
            <p className="font-serif text-4xl text-accent">{n}</p>
            <p className="text-sm text-muted">{l}</p>
          </Link>
        ))}
      </section>
      <section>
        <h2 className="mb-3 text-2xl">Verification</h2>
        <div className="flex h-3 overflow-hidden rounded-full bg-line" aria-hidden>
          {[["verified", "bg-emerald-600"], ["community_submitted", "bg-sky-600"], ["needs_review", "bg-amber-500"]].map(([s, c]) => (
            <div key={s} className={c} style={{ width: `${(count(s) / Math.max(all.length, 1)) * 100}%` }} />
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">
          {count("verified")} verified · {count("community_submitted")} community submitted · {count("needs_review")} need review (songs, artists, dictionary)
        </p>
      </section>
      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-2xl">Waiting for review</h2>
          {pending.length === 0 ? <p className="text-sm text-muted">No pending submissions.</p> : (
            <ul className="divide-y divide-line border-y border-line">
              {pending.map((p) => (
                <li key={p.id}><Link href={`/admin/submissions/${p.id}`} className="flex justify-between gap-4 py-2 text-sm hover:text-accent"><span>{p.title}</span><span className="text-muted">{p.type.replace(/_/g, " ")}</span></Link></li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-2xl">Recent edits</h2>
          {revisions.length === 0 ? <p className="text-sm text-muted">No revisions recorded yet.</p> : (
            <ul className="divide-y divide-line border-y border-line text-sm">
              {revisions.map((r) => (
                <li key={r.id} className="py-2">
                  <span className="uppercase tracking-wider text-gold">{r.action}</span> {r.table_name}
                  <span className="text-muted"> · {changedKeys(r.old_data, r.new_data).slice(0, 4).join(", ")} · {formatDate(r.changed_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
