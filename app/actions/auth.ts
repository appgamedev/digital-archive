"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createServerSupabase } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string };

const safeNext = (n: FormDataEntryValue | null) => {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const sb = await createServerSupabase();
  if (!sb) return { error: "Authentication is unavailable in demo mode. Configure Supabase in .env.local." };
  const { error } = await sb.auth.signInWithPassword({
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
  });
  if (error) return { error: error.message };
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const sb = await createServerSupabase();
  if (!sb) return { error: "Authentication is unavailable in demo mode." };
  const origin = (await headers()).get("origin") ?? "";
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  const { error } = await sb.auth.signUp({
    email: String(form.get("email") ?? ""),
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: { display_name: String(form.get("display_name") ?? "") },
    },
  });
  if (error) return { error: error.message };
  return { message: "Check your email to confirm your account." };
}

export async function sendMagicLink(_: AuthState, form: FormData): Promise<AuthState> {
  const sb = await createServerSupabase();
  if (!sb) return { error: "Authentication is unavailable in demo mode." };
  const origin = (await headers()).get("origin") ?? "";
  const { error } = await sb.auth.signInWithOtp({
    email: String(form.get("email") ?? ""),
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`, shouldCreateUser: false },
  });
  if (error) return { error: error.message };
  return { message: "A sign-in link is on its way to your inbox." };
}

export async function signOut() {
  const sb = await createServerSupabase();
  await sb?.auth.signOut();
  redirect("/");
}
