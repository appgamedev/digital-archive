import Link from "next/link";
import { requireEditor } from "@/lib/auth";
import { isDemoMode } from "@/lib/data";
import { ENTITIES } from "@/lib/admin/entities";

export const metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let role = "demo";
  if (!isDemoMode) {
    const { session } = await requireEditor();
    role = session.profile?.role ?? "contributor";
  }
  const nav = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/submissions", label: "Submissions" },
    ...Object.values(ENTITIES).map((e) => ({ href: `/admin/${e.key}`, label: e.plural })),
    { href: "/admin/revisions", label: "Revision history" },
    ...(role === "super_admin" || role === "demo" ? [{ href: "/admin/users", label: "Users & roles" }] : []),
  ];
  return (
    <div className="container grid gap-10 py-10 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="eyebrow mb-1">Admin</p>
        <p className="mb-6 text-xs text-muted">{role === "demo" ? "Demo mode (read-only)" : role.replace("_", " ")}</p>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 rounded-sm px-3 py-2 text-sm hover:bg-surface">{n.label}</Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        {isDemoMode && (
          <p className="mb-6 rounded-sm border border-gold/50 bg-gold/10 p-4 text-sm">
            <strong>Demo mode.</strong> You are viewing the dashboard with bundled sample data. Sign-in, editing and moderation require Supabase — see the README.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
