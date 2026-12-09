import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/data";
import { changedKeys } from "@/lib/admin/data";
import { ENTITIES } from "@/lib/admin/entities";

const TABLE_TO_KEY = Object.fromEntries(Object.values(ENTITIES).map((e) => [e.table, e.key]));

export default async function RevisionsPage({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const sp = await searchParams;
  let rows: Array<{ id: number; table_name: string; record_id: string; action: string; changed_at: string; changed_by: string | null; old_data: Record<string, unknown> | null; new_data: Record<string, unknown> | null }> = [];
  if (!isDemoMode) {
    const sb = (await createServerSupabase())!;
    let q = sb.from("revisions").select("*").order("changed_at", { ascending: false }).limit(200);
    if (sp.table) q = q.eq("table_name", sp.table);
    rows = (await q).data ?? [];
  }
  return (
    <div>
      <h1 className="text-4xl">Revision history</h1>
      <p className="mt-1 text-sm text-muted">Every insert, edit and deletion of archive content is recorded automatically by the database.</p>
      {isDemoMode ? <p className="mt-6 text-muted">Available once Supabase is connected.</p> : (
        <table className="mt-6 w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr><th className="py-2">When</th><th>Table</th><th>Action</th><th>Changed fields</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const key = TABLE_TO_KEY[r.table_name];
              const title = String((r.new_data ?? r.old_data)?.title_ti ?? (r.new_data ?? r.old_data)?.name_en ?? (r.new_data ?? r.old_data)?.title ?? r.record_id.slice(0, 8));
              return (
                <tr key={r.id}>
                  <td className="py-2 pr-4 text-muted">{new Date(r.changed_at).toLocaleString("en-GB")}</td>
                  <td className="pr-4">{key && r.action !== "DELETE" ? <Link href={`/admin/${key}/${r.record_id}`} className="link-underline" lang="ti">{title}</Link> : <span lang="ti">{title}</span>} <span className="text-muted">({r.table_name})</span></td>
                  <td className="pr-4 uppercase tracking-wider text-gold">{r.action}</td>
                  <td>{changedKeys(r.old_data, r.new_data).join(", ") || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
