import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SongCard } from "@/components/song-card";
import { EmptyState } from "@/components/empty-state";
import { getCategory, getCategories } from "@/lib/data";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const d = await getCategory((await params).slug);
  if (!d) notFound();
  return { title: `${d.category.name_en} · ${d.category.name_ti}`, description: d.category.description ?? undefined };
}

export default async function ThemePage({ params }: { params: Params }) {
  const d = await getCategory((await params).slug);
  if (!d) notFound();
  const all = await getCategories();
  return (
    <div className="container py-14">
      <Link href="/themes" className="text-xs text-muted hover:text-accent">← All themes</Link>
      <header className="mb-12 mt-4 border-b border-line pb-10">
        <p lang="ti" className="font-ethiopic text-6xl text-accent md:text-7xl">{d.category.name_ti}</p>
        <h1 className="mt-2 text-4xl md:text-5xl">{d.category.name_en}</h1>
        {d.category.description && <p className="mt-3 max-w-xl text-lg text-muted">{d.category.description}</p>}
      </header>
      {d.songs.length === 0 ? (
        <EmptyState title="No songs curated for this theme yet" actionHref="/contribute?type=missing_song" actionLabel="Suggest a song" />
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {d.songs.map((s) => (
            <div key={s.id}>
              <SongCard song={s} />
              {d.notes.get(s.id) && <p className="mt-2 text-sm italic text-muted">{d.notes.get(s.id)}</p>}
            </div>
          ))}
        </div>
      )}
      <nav aria-label="Other themes" className="mt-20 flex flex-wrap gap-2">
        {all.filter((c) => c.id !== d.category.id).map((c) => (
          <Link key={c.id} href={`/themes/${c.slug}`} className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-accent">
            <span lang="ti">{c.name_ti}</span> · {c.name_en}
          </Link>
        ))}
      </nav>
    </div>
  );
}
