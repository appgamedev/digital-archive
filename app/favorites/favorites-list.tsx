"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FAVORITES, getFavorites, toggleFavorite, type SongStub } from "@/lib/local-store";
import { EmptyState } from "@/components/empty-state";

export function FavoritesList({ server }: { server: SongStub[] }) {
  const [items, setItems] = useState<SongStub[] | null>(null);
  useEffect(() => {
    const load = () => {
      const local = getFavorites();
      const merged = [...local, ...server.filter((s) => !local.some((l) => l.slug === s.slug))];
      setItems(merged);
    };
    load();
    const on = (e: Event) => (e as CustomEvent).detail === FAVORITES && load();
    window.addEventListener("fiqri-store", on);
    return () => window.removeEventListener("fiqri-store", on);
  }, [server]);

  if (items === null) return <div className="mt-10 h-24 animate-pulse rounded bg-surface" />;
  if (items.length === 0)
    return (
      <div className="mt-10">
        <EmptyState title="Nothing saved yet" body="Tap “Save” on any song page to keep it here." actionHref="/music" actionLabel="Browse the library" />
      </div>
    );
  return (
    <ul className="mt-10 divide-y divide-line border-y border-line">
      {items.map((s) => (
        <li key={s.slug} className="flex items-center justify-between gap-4 py-4">
          <Link href={`/music/${s.slug}`} className="min-w-0">
            <span lang="ti" className="block truncate font-serif text-2xl">{s.title_ti}</span>
            <span className="text-sm text-muted">{[s.title_translit, s.artist].filter(Boolean).join(" · ")}</span>
          </Link>
          <button type="button" onClick={() => toggleFavorite(s)} className="text-sm text-muted hover:text-accent">Remove</button>
        </li>
      ))}
    </ul>
  );
}
