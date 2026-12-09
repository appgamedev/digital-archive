import { requireSuperAdmin } from "@/lib/auth";
import { isDemoMode } from "@/lib/data";
import { updateUser } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import type { Profile } from "@/lib/types";

export default async function UsersPage() {
  if (isDemoMode) return <div><h1 className="text-4xl">Users &amp; roles</h1><p className="mt-4 text-muted">User management requires Supabase Auth.</p></div>;
  const { sb, session } = await requireSuperAdmin();
  const { data } = await sb.from("users").select("*").order("created_at");
  const users = (data ?? []) as Profile[];
  return (
    <div>
      <h1 className="text-4xl">Users &amp; roles</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        <strong>Super Administrator</strong>: everything, including roles. <strong>Editor</strong>: all content and moderation. <strong>Contributor</strong>: submits and saves songs.
        Tick “Qualified Tigrinya speaker” to allow someone to verify translations.
      </p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {users.map((u) => (
          <li key={u.id}>
            <form action={updateUser.bind(null, u.id)} className="flex flex-wrap items-center gap-4 py-3 text-sm">
              <span className="min-w-[220px] flex-1"><strong>{u.display_name}</strong> <span className="text-muted">{u.email}</span></span>
              <select name="role" defaultValue={u.role} className="field w-auto" disabled={u.id === session.userId}>
                <option value="contributor">Contributor</option>
                <option value="editor">Editor</option>
                <option value="super_admin">Super Administrator</option>
              </select>
              {u.id === session.userId && <input type="hidden" name="role" value={u.role} />}
              <label className="flex items-center gap-2"><input type="checkbox" name="speaks_tigrinya" defaultChecked={u.speaks_tigrinya} /> Qualified Tigrinya speaker</label>
              <Button size="sm" variant="outline" type="submit">Update</Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
