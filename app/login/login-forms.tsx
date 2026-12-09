"use client";
import { useActionState, useState } from "react";
import { signIn, signUp, sendMagicLink, type AuthState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LoginForms({ next }: { next: string }) {
  const [tab, setTab] = useState<"in" | "up" | "link">("in");
  const [inState, inAction, inPending] = useActionState<AuthState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<AuthState, FormData>(signUp, {});
  const [lkState, lkAction, lkPending] = useActionState<AuthState, FormData>(sendMagicLink, {});
  const state = tab === "in" ? inState : tab === "up" ? upState : lkState;
  return (
    <div className="mt-8">
      <div role="tablist" className="mb-6 grid grid-cols-3 rounded-full border border-line p-1 text-sm">
        {([["in", "Sign in"], ["up", "Create account"], ["link", "Email link"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-full py-1.5", tab === k && "bg-accent text-accent-foreground")}>{l}</button>
        ))}
      </div>
      {state.error && <p role="alert" className="mb-4 rounded-sm bg-red-700/10 p-3 text-sm">{state.error}</p>}
      {state.message && <p role="status" className="mb-4 rounded-sm bg-emerald-700/10 p-3 text-sm">{state.message}</p>}
      <form action={tab === "in" ? inAction : tab === "up" ? upAction : lkAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {tab === "up" && (
          <div><label className="label" htmlFor="display_name">Display name</label><input id="display_name" name="display_name" className="field" autoComplete="name" /></div>
        )}
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="field" autoComplete="email" /></div>
        {tab !== "link" && (
          <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required minLength={tab === "up" ? 8 : undefined} className="field" autoComplete={tab === "up" ? "new-password" : "current-password"} /></div>
        )}
        <Button type="submit" className="w-full" disabled={inPending || upPending || lkPending}>
          {tab === "in" ? "Sign in" : tab === "up" ? "Create account" : "Send sign-in link"}
        </Button>
      </form>
    </div>
  );
}
