"use client";
/** Tiny localStorage helpers for per-visitor conveniences (favorites, history). */
export type SongStub = { slug: string; title_ti: string; title_translit: string | null; artist: string; id?: string };

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("fiqri-store", { detail: key }));
  } catch {}
};

export const FAVORITES = "fiqri-favorites";
export const RECENT = "fiqri-recent";

export const getFavorites = () => read<SongStub[]>(FAVORITES, []);
export const isFavorite = (slug: string) => getFavorites().some((s) => s.slug === slug);
export function toggleFavorite(stub: SongStub): boolean {
  const list = getFavorites();
  const exists = list.some((s) => s.slug === stub.slug);
  write(FAVORITES, exists ? list.filter((s) => s.slug !== stub.slug) : [stub, ...list]);
  return !exists;
}

export const getRecent = () => read<SongStub[]>(RECENT, []);
export function pushRecent(stub: SongStub) {
  write(RECENT, [stub, ...getRecent().filter((s) => s.slug !== stub.slug)].slice(0, 12));
}
