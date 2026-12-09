import type { MetadataRoute } from "next";
import { loadArchive } from "@/lib/data";
import { SITE_URL } from "@/lib/supabase/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const a = await loadArchive();
  const u = (p: string) => `${SITE_URL}${p}`;
  const statics = ["", "/music", "/lyrics", "/artists", "/themes", "/decades", "/playlists", "/dictionary", "/stories", "/reels", "/contribute", "/about"];
  return [
    ...statics.map((p) => ({ url: u(p), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...a.songs.map((s) => ({ url: u(`/music/${s.slug}`), lastModified: s.updated_at, priority: 0.8 })),
    ...a.artists.map((x) => ({ url: u(`/artists/${x.slug}`), lastModified: x.updated_at, priority: 0.8 })),
    ...a.categories.map((c) => ({ url: u(`/themes/${c.slug}`) })),
    ...a.editorial_articles.filter((x) => x.is_published).map((x) => ({ url: u(`/stories/${x.slug}`), lastModified: x.updated_at })),
  ];
}
