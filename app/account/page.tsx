import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession, isEditorRole } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

const ROLE = { super_admin: "Super Administrator", editor: "Editor", contributor: "Contributor" };

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");
  const sb = (await createServerSupabase())!;
  const { data: subs } = await sb.from("submissions").select("id,type,title,status,created_at,review_note").eq("submitted_by", session.userId).order("created_at", { ascending: false });
  return (
    <div className="container max-w-3xl py-14">
      <p className="eyebrow">Account</p>
      <h1 className="mt-3 text-5xl">{session.profile?.display_name ?? session.email}</h1>
      <p className="mt-2 text-muted">{session.email} · {ROLE[session.profile?.role ?? "contributor"]}</p>
      <div className="mt-6 flex gap-3">
        {isEditorRole(session.profile?.role) && <Button asChild><Link href="/admin">Open admin dashboard</Link></Button>}
        <Button asChild variant="outline"><Link href="/favorites">Saved songs</Link></Button>
        <form action={signOut}><Button variant="ghost" type="submit">Sign out</Button></form>
      </div>
      <h2 className="mt-14 text-3xl">Your contributions</h2>
      {!subs?.length ? (
        <p className="mt-4 text-muted">None yet. <Link href="/contribute" className="link-underline text-accent">Contribute</Link></p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {subs.map((s) => (
            <li key={s.id} className="py-3 text-sm">
              <div className="flex justify-between gap-4"><span className="font-medium">{s.title}</span><span className="uppercase tracking-wider text-gold">{s.status.replace("_", " ")}</span></div>
              <p className="text-muted">{s.type.replace(/_/g, " ")} · {formatDate(s.created_at)}</p>
              {s.review_note && <p className="mt-1">Editor: {s.review_note}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
