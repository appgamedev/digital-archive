import type { Metadata } from "next";
import Link from "next/link";
import { SongRow } from "@/components/song-card";
import { EmptyState } from "@/components/empty-state";
import { getSongViews } from "@/lib/data";

export const metadata: Metadata = { title: "Decades", description: "Explore Eritrean love songs decade by decade." };

export default async function DecadesPage() {
  const songs = await getSongViews();
  const byDecade = new Map<number, typeof songs>();
  songs.forEach((s) => s.decadeValue && byDecade.set(s.decadeValue, [...(byDecade.get(s.decadeValue) ?? []), s]));
  const decades = [...byDecade.keys()].sort();
  const undated = songs.filter((s) => !s.decadeValue).length;
  return (
    <div className="container py-14">
      <header className="mb-12">
        <p className="eyebrow">Decade by decade</p>
        <h1 className="mt-3 text-5xl md:text-6xl">Through the years</h1>
        <p className="mt-3 text-muted">Exact years are shown only when verified; otherwise an approximate decade is used. {undated > 0 && `${undated} records are not yet dated.`}</p>
      </header>
      {decades.length === 0 ? (
        <EmptyState title="No dated records yet" />
      ) : (
        <>
          <nav aria-label="Jump to decade" className="sticky top-16 z-10 -mx-5 mb-10 flex gap-2 overflow-x-auto bg-background/90 px-5 py-3 backdrop-blur">
            {decades.map((d) => <a key={d} href={`#d${d}`} className="rounded-full border border-line px-4 py-1 font-serif text-lg hover:border-accent">{d}s</a>)}
          </nav>
          <div className="space-y-16">
            {decades.map((d) => (
              <section key={d} id={`d${d}`} className="scroll-mt-32 grid gap-6 md:grid-cols-[180px_1fr]">
                <h2 className="font-serif text-6xl text-gold">{d}s</h2>
                <div>
                  <ol>{byDecade.get(d)!.map((s) => <SongRow key={s.id} song={s} />)}</ol>
                  <Link href={`/music?decade=${d}`} className="link-underline mt-3 inline-block text-sm text-accent">Filter the library by the {d}s →</Link>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
