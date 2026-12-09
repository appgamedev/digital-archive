import type { Metadata } from "next";
import Link from "next/link";
import { SearchBox } from "@/components/search-box";
import { EmptyState } from "@/components/empty-state";
import { getSuggestionIndex, searchArchive } from "@/lib/data";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

const KIND = { song: "Songs", lyric: "Lyric lines", artist: "Artists", word: "Dictionary", theme: "Themes", story: "Stories" } as const;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const [hits, index] = await Promise.all([searchArchive(q, 60), getSuggestionIndex()]);
  const groups = (Object.keys(KIND) as Array<keyof typeof KIND>).map((k) => [k, hits.filter((h) => h.kind === k)] as const).filter(([, v]) => v.length);
  return (
    <div className="container max-w-4xl py-14">
      <h1 className="mb-6 text-5xl">Search</h1>
      <SearchBox key={q} index={index} defaultValue={q} size="lg" />
      <p className="mt-3 text-xs text-muted">Tip: Tigrinya script, transliteration and English all work. Variants like ቅ/ቕ, ሀ/ሐ, q/k and ts/s are matched.</p>
      <div className="mt-12">
        {!q ? (
          <p className="text-muted">Type a word above to search the whole archive.</p>
        ) : hits.length === 0 ? (
          <EmptyState title={`Nothing found for “${q}”`} body="Try another spelling, or tell us what we're missing." actionHref="/contribute?type=missing_song" actionLabel="Submit a missing song" />
        ) : (
          <div className="space-y-12">
            <p className="text-sm text-muted" aria-live="polite">{hits.length} results for “{q}”</p>
            {groups.map(([k, list]) => (
              <section key={k}>
                <h2 className="eyebrow mb-3">{KIND[k]}</h2>
                <ul className="divide-y divide-line border-y border-line">
                  {list.map((h) => (
                    <li key={h.href}>
                      <Link href={h.href} className="flex items-baseline justify-between gap-4 py-3 hover:text-accent">
                        <span lang={k === "song" || k === "word" || k === "lyric" ? "ti" : undefined} className="font-serif text-xl">{h.title}</span>
                        <span className="truncate text-sm text-muted">{h.subtitle}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
