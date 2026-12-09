import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/data";
import { formatDate, cn } from "@/lib/utils";

const STATUSES = ["pending", "needs_info", "approved", "rejected"];

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<{ status?: string; type?: string }> }) {
  const sp = await searchParams;
  const status = sp.status ?? "pending";
  let rows: Array<{ id: string; title: string; type: string; status: string; contributor_name: string | null; created_at: string }> = [];
  if (!isDemoMode) {
    const sb = (await createServerSupabase())!;
    let q = sb.from("submissions").select("id,title,type,status,contributor_name,created_at").order("created_at", { ascending: status === "pending" });
    if (status !== "all") q = q.eq("status", status);
    if (sp.type) q = q.eq("type", sp.type);
    rows = (await q.limit(200)).data ?? [];
  }
  return (
    <div>
      <h1 className="text-4xl">Community submissions</h1>
      <p className="mt-1 text-sm text-muted">Every contribution is reviewed before anything is published. Approving a submission records your decision; apply the change to the relevant record, then mark it Community submitted or Verified.</p>
      <nav className="my-6 flex flex-wrap gap-2">
        {[...STATUSES, "all"].map((s) => (
          <Link key={s} href={`/admin/submissions?status=${s}`} className={cn("rounded-full border px-4 py-1 text-sm capitalize", status === s ? "border-accent bg-accent text-accent-foreground" : "border-line")}>{s.replace("_", " ")}</Link>
        ))}
      </nav>
      {isDemoMode ? <p className="text-muted">Submissions are stored in Supabase; none in demo mode.</p> : rows.length === 0 ? <p className="text-muted">Nothing here.</p> : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/submissions/${r.id}`} className="grid gap-1 py-3 hover:bg-surface/60 sm:grid-cols-[1fr_160px_120px]">
                <span className="font-medium">{r.title}</span>
                <span className="text-sm capitalize text-muted">{r.type.replace(/_/g, " ")}</span>
                <span className="text-sm text-muted">{formatDate(r.created_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
