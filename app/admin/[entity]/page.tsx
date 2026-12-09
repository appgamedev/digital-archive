import Link from "next/link";
import { notFound } from "next/navigation";
import { getEntity, listRows, readTable, rowTitle } from "@/lib/admin/data";
import { VerificationBadge } from "@/components/verification-badge";
import { Button } from "@/components/ui/button";
import type { VerificationStatus } from "@/lib/types";

export default async function EntityList({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ q?: string; status?: string; deleted?: string }> }) {
  const { entity } = await params;
  const sp = await searchParams;
  const cfg = getEntity(entity);
  if (!cfg) notFound();
  const [rows, artists] = await Promise.all([listRows(cfg, sp.q, sp.status), readTable("artists")]);
  const artistName = new Map(artists.map((a) => [a.id, String(a.name_en)]));
  const hasStatus = cfg.fields.some((f) => f.name === "verification_status");

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">{cfg.plural}</h1>
          <p className="text-sm text-muted">{rows.length} records</p>
        </div>
        <Button asChild><Link href={`/admin/${cfg.key}/new`}>New {cfg.label.toLowerCase()}</Link></Button>
      </header>
      {sp.deleted && <p className="mb-4 rounded-sm bg-emerald-700/10 p-3 text-sm">Deleted.</p>}
      <form className="mb-6 flex flex-wrap gap-2">
        <input name="q" type="search" defaultValue={sp.q} placeholder="Search…" className="field w-64" />
        {hasStatus && (
          <select name="status" defaultValue={sp.status ?? ""} className="field w-auto">
            <option value="">Any status</option>
            <option value="verified">Verified</option>
            <option value="community_submitted">Community submitted</option>
            <option value="needs_review">Needs review</option>
          </select>
        )}
        <Button type="submit" variant="outline" size="sm" className="h-10">Filter</Button>
      </form>
      <div className="overflow-x-auto rounded-sm border border-line">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-xs uppercase tracking-wider text-muted">
            <tr>{cfg.listColumns.map((c) => <th key={c.name} className="px-4 py-3 font-medium">{c.label}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td colSpan={cfg.listColumns.length} className="px-4 py-10 text-center text-muted">No records.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-surface/60">
                {cfg.listColumns.map((c, i) => {
                  const v = r[c.name];
                  let cell: React.ReactNode = v === null || v === undefined || v === "" ? <span className="text-muted">—</span> : String(v);
                  if (c.name === "verification_status") cell = <VerificationBadge status={v as VerificationStatus} />;
                  else if (c.name === "artist_id") cell = artistName.get(String(v)) ?? "—";
                  else if (typeof v === "boolean") cell = v ? "Yes" : "—";
                  return (
                    <td key={c.name} className="px-4 py-3" lang={/_ti$/.test(c.name) ? "ti" : undefined}>
                      {i === 0 ? <Link href={`/admin/${cfg.key}/${r.id}`} className="font-medium text-accent hover:underline">{v ? cell : rowTitle(cfg, r)}</Link> : cell}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
