import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export async function getSession(): Promise<{ userId: string; email: string | null; profile: Profile | null } | null> {
  const sb = await createServerSupabase();
  if (!sb) return null;
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data: profile } = await sb.from("users").select("*").eq("id", user.id).maybeSingle();
  return { userId: user.id, email: user.email ?? null, profile: (profile as Profile) ?? null };
}

export function isEditorRole(role?: string | null) {
  return role === "editor" || role === "super_admin";
}

/** Guard for admin pages and actions. Redirects visitors without editor rights. */
export async function requireEditor() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (!isEditorRole(session.profile?.role)) redirect("/login?error=forbidden");
  const sb = (await createServerSupabase())!;
  return { session, sb };
}

export async function requireSuperAdmin() {
  const ctx = await requireEditor();
  if (ctx.session.profile?.role !== "super_admin") redirect("/admin?error=super_admin_only");
  return ctx;
}
