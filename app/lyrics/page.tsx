import type { Metadata } from "next";
import Link from "next/link";
import { AutoFilterForm } from "@/components/filter-form";
import { EmptyState } from "@/components/empty-state";
import { CopyButton } from "@/components/copy-button";
import { searchLyrics } from "@/lib/data";
import { MAX_EXCERPT_LINES } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Lyrics",
  description: "Search lines from Eritrean love songs in Tigrinya, transliteration and English, with translations and notes on their meaning.",
};

export default async function LyricsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const hits = await searchLyrics(q.trim(), 80);

  return (
    <div className="container max-w-5xl py-14">
      <header className="mb-10 grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-end">
        <div>
          <p className="eyebrow">Lyrics</p>
          <h1 className="mt-3 text-5xl md:text-6xl">Search the words</h1>
          <p className="mt-4 max-w-xl text-muted">
            Find a line you remember — in Tigrinya script, Latin letters or English — and see its translation and what it means.
          </p>
        </div>
        <AutoFilterForm key={q}>
          <label htmlFor="lq" className="label">Search lyric lines</label>
          <input id="lq" name="q" type="search" defaultValue={q} placeholder="ናፍቖት, nafqot, longing…" className="field h-12 text-base" />
        </AutoFilterForm>
      </header>

      <p className="mb-8 rounded-sm border border-line bg-surface/60 px-4 py-3 text-sm text-muted">
        Songs appear in full only when the rights holder has given permission. Otherwise you&apos;ll see a short excerpt of at most {MAX_EXCERPT_LINES} lines,
        credited and linked to the full recording, with a translation and notes.{" "}
        <Link href="/contribute?type=lyrics" className="link-underline text-accent">Share an excerpt or lyrics you own →</Link>
      </p>

      {hits.length === 0 ? (
        q ? (
          <EmptyState
            title={`No lyric lines match “${q}”`}
            body="Try another spelling, or search song titles instead."
            actionHref={`/search?q=${encodeURIComponent(q)}`}
            actionLabel="Search the whole archive"
          />
        ) : (
          <EmptyState title="No lyrics published yet" body="Excerpts and permitted lyrics will appear here as editors add them." actionHref="/contribute?type=lyrics" actionLabel="Contribute an excerpt" />
        )
      ) : (
        <>
          <h2 className="eyebrow mb-4" aria-live="polite">
            {q ? `${hits.length} ${hits.length === 1 ? "line" : "lines"} matching “${q}”` : "Recently added"}
          </h2>
          <ul className="divide-y divide-line border-y border-line">
            {hits.map((h) => (
              <li key={`${h.song.id}-${h.versionLabel}-${h.lineIndex}`} className="group relative grid gap-2 py-5 md:grid-cols-[1fr_220px]">
                <div>
                  {h.ti && (
                    <p lang="ti" className="font-ethiopic text-2xl leading-snug">
                      <Link href={`/music/${h.song.slug}?v=${encodeURIComponent(h.versionLabel)}&line=${h.lineIndex}#lyrics`} className="after:absolute after:inset-0">
                        {h.ti}
                      </Link>
                    </p>
                  )}
                  {h.la && <p className="italic text-muted">{h.la}</p>}
                  {h.en && <p>“{h.en}”</p>}
                </div>
                <div className="text-sm md:text-right">
                  <p lang="ti" className="font-serif text-lg">{h.song.title_ti}</p>
                  <p className="text-muted">{h.song.artist.name_en}</p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-gold">{h.rights === "short_excerpt" ? "Excerpt" : h.versionLabel}</p>
                  {h.ti && <CopyButton text={h.ti} label="Copy" className="relative z-10 mt-2" />}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
