"use server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function toggleFavoriteAction(songId: string, saved: boolean) {
  const sb = await createServerSupabase();
  if (!sb) return { ok: false, reason: "demo" };
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, reason: "signed_out" };
  const res = saved
    ? await sb.from("favorites").upsert({ user_id: user.id, song_id: songId })
    : await sb.from("favorites").delete().eq("user_id", user.id).eq("song_id", songId);
  return { ok: !res.error };
}

export async function recordView(slug: string) {
  const sb = await createServerSupabase();
  if (!sb) return;
  await sb.rpc("increment_song_view", { song_slug: slug });
}
