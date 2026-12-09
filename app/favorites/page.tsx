import type { Metadata } from "next";
import { FavoritesList } from "./favorites-list";
import { getSession } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { RecentlyViewed } from "@/components/recently-viewed";

export const metadata: Metadata = { title: "Saved songs", robots: { index: false } };

export default async function FavoritesPage() {
  const session = await getSession().catch(() => null);
  let server: Array<{ slug: string; title_ti: string; title_translit: string | null; artist: string }> = [];
  if (session) {
    const sb = (await createServerSupabase())!;
    const { data } = await sb
      .from("favorites")
      .select("songs(slug, title_ti, title_translit, artists(name_en))")
      .eq("user_id", session.userId);
    server = (data ?? []).flatMap((r) => {
      const s = r.songs as unknown as { slug: string; title_ti: string; title_translit: string | null; artists: { name_en: string } } | null;
      return s ? [{ slug: s.slug, title_ti: s.title_ti, title_translit: s.title_translit, artist: s.artists?.name_en ?? "" }] : [];
    });
  }
  return (
    <div className="container py-14">
      <p className="eyebrow">Your collection</p>
      <h1 className="mt-3 text-5xl">Saved songs</h1>
      <p className="mt-3 text-sm text-muted">
        {session ? "Synced to your account and this browser." : "Saved in this browser. Sign in to keep them across devices."}
      </p>
      <FavoritesList server={server} />
      <RecentlyViewed />
    </div>
  );
}
