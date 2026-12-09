import type { Metadata } from "next";
import Link from "next/link";
import { Clapperboard } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { EmptyState } from "@/components/empty-state";
import { getReels } from "@/lib/data";

export const metadata: Metadata = { title: "From the Archive to Reels", description: "Short-form music storytelling from the ፍቕሪ archive." };

/** Accepts only canonical instagram.com reel/post URLs and returns the embed URL. */
function embedUrl(url: string | null) {
  if (!url) return null;
  const m = url.match(/^https:\/\/(www\.)?instagram\.com\/(reel|p)\/([A-Za-z0-9_-]+)\/?/);
  return m ? `https://www.instagram.com/${m[2]}/${m[3]}/embed` : null;
}

export default async function ReelsPage() {
  const reels = await getReels();
  return (
    <div className="container py-14">
      <header className="mb-12 max-w-2xl">
        <p className="eyebrow">Short-form storytelling</p>
        <h1 className="mt-3 text-5xl md:text-6xl">From the Archive to Reels</h1>
        <p className="mt-4 text-muted">One phrase, one song, one story — shared on Instagram and preserved here with its translation and context.</p>
      </header>
      {reels.length === 0 ? (
        <EmptyState title="No reels published yet" />
      ) : (
        <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-3">
          {reels.map(({ reel, song, artist }) => {
            const embed = embedUrl(reel.instagram_url);
            const tags = reel.hashtags.map((h) => `#${h}`).join(" ");
            return (
              <article key={reel.id} className="card overflow-hidden">
                {embed ? (
                  <iframe src={embed} title={`Instagram reel: ${reel.phrase_en ?? reel.phrase_ti}`} className="aspect-[9/16] w-full border-0" loading="lazy" allowFullScreen />
                ) : (
                  <div className="relative flex aspect-[9/16] flex-col items-center justify-center bg-burgundy-900 p-8 text-center text-cream-50">
                    <div className="asmara-pattern absolute inset-0 opacity-30" aria-hidden />
                    <p className="relative text-[0.65rem] uppercase tracking-eyebrow text-brass-300">ፍቕሪ · Archive to Reels</p>
                    <p lang="ti" className="relative mt-8 font-ethiopic text-6xl">{reel.phrase_ti}</p>
                    <p className="relative mt-4 font-serif text-2xl italic text-cream-200">{reel.phrase_translit}</p>
                    <p className="relative mt-2 font-serif text-xl text-brass-300">“{reel.phrase_en}”</p>
                    <p className="relative mt-10 text-xs text-cream-200">Preview · Instagram link not yet added</p>
                  </div>
                )}
                <div className="space-y-3 p-5">
                  <p className="text-sm">
                    {artist && <Link href={`/artists/${artist.slug}`} className="link-underline">{artist.name_en}</Link>}
                    {song && <> · <Link href={`/music/${song.slug}`} className="link-underline" lang="ti">{song.title_ti}</Link></>}
                  </p>
                  {reel.explanation && <p className="text-sm text-muted">{reel.explanation}</p>}
                  {reel.caption && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-accent">Caption &amp; hashtags</summary>
                      <p className="mt-2 whitespace-pre-line">{reel.caption}</p>
                      <p className="mt-2 text-gold">{tags}</p>
                      <CopyButton text={`${reel.caption}\n\n${tags}`} label="Copy caption" className="mt-2" />
                    </details>
                  )}
                  {reel.instagram_url && (
                    <a href={reel.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-accent">
                      <Clapperboard className="h-4 w-4" /> View on Instagram
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
