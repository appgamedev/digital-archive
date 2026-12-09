import type { Metadata } from "next";
import { LoginForms } from "./login-forms";
import { isDemoMode } from "@/lib/data";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="container flex max-w-md flex-col py-20">
      <p lang="ti" className="text-center font-ethiopic text-5xl text-accent">ፍቕሪ</p>
      <h1 className="mt-3 text-center text-4xl">Sign in</h1>
      <p className="mt-2 text-center text-sm text-muted">Save songs across devices, track your contributions, and — for editors — manage the archive.</p>
      {sp.error === "forbidden" && <p role="alert" className="mt-6 rounded-sm bg-amber-600/10 p-3 text-sm">Your account does not have editor access. Ask a Super Administrator to grant it.</p>}
      {sp.error === "callback" && <p role="alert" className="mt-6 rounded-sm bg-red-700/10 p-3 text-sm">That sign-in link is invalid or has expired.</p>}
      {isDemoMode ? (
        <p className="mt-8 rounded-sm border border-gold/50 bg-gold/10 p-4 text-sm">Demo mode: sign-in is disabled until Supabase credentials are set. See the README for setup.</p>
      ) : (
        <LoginForms next={sp.next ?? "/account"} />
      )}
    </div>
  );
}
