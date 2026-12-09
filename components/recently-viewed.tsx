"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getRecent, pushRecent, RECENT, type SongStub } from "@/lib/local-store";

/** Records a view (once per mount). Render on song pages. */
export function TrackView({ stub }: { stub: SongStub }) {
  useEffect(() => {
    pushRecent(stub);
  }, [stub]);
  return null;
}

export function RecentlyViewed({ exclude, title = "Recently viewed" }: { exclude?: string; title?: string }) {
  const [items, setItems] = useState<SongStub[]>([]);
  useEffect(() => {
    const load = () => setItems(getRecent().filter((s) => s.slug !== exclude));
    load();
    const on = (e: Event) => (e as CustomEvent).detail === RECENT && load();
    window.addEventListener("fiqri-store", on);
    return () => window.removeEventListener("fiqri-store", on);
  }, [exclude]);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="recent-h" className="mt-16">
      <h2 id="recent-h" className="eyebrow mb-4">
        {title}
      </h2>
      <ul className="flex gap-3 overflow-x-auto pb-2">
        {items.slice(0, 8).map((s) => (
          <li key={s.slug} className="shrink-0">
            <Link href={`/music/${s.slug}`} className="block rounded-sm border border-line px-4 py-3 hover:border-gold">
              <span lang="ti" className="block font-serif text-lg">
                {s.title_ti}
              </span>
              <span className="text-xs text-muted">{s.artist}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
