import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal, LayoutGrid, List } from "lucide-react";
import { AutoFilterForm } from "@/components/filter-form";
import { SongCard, SongRow } from "@/components/song-card";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { filterSongs, getArtists, getCategories, getDecades, type SongFilters } from "@/lib/data";

export const metadata: Metadata = {
  title: "Music Library",
  description: "Search and filter Eritrean Tigrinya love songs by artist, decade, theme, sound and lyric availability.",
};

type SP = Promise<Record<string, string | undefined>>;

export default async function MusicPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filters: SongFilters = sp;
  const [songs, artists, categories, decades] = await Promise.all([filterSongs(filters), getArtists(), getCategories(), getDecades()]);
  const view = sp.view === "list" ? "list" : "grid";
  const active = Object.entries(sp).filter(([k, v]) => v && !["view", "sort"].includes(k));
  const withView = (v: string) => {
    const p = new URLSearchParams(Object.entries(sp).filter(([, x]) => x) as [string, string][]);
    p.set("view", v);
    return `/music?${p.toString()}`;
  };

  return (
    <div className="container py-14">
      <header className="mb-10 max-w-3xl">
        <p className="eyebrow">Music library · ደርፍታት</p>
        <h1 className="mt-3 text-5xl md:text-6xl">The library</h1>
        <p className="mt-4 text-muted">Search in Tigrinya script, Latin transliteration or English. Spelling variants such as ቅ/ቕ or q/k are matched automatically.</p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <AutoFilterForm key={JSON.stringify(sp)} className="space-y-6">
          <details open className="group lg:[&>summary]:hidden">
            <summary className="mb-4 flex cursor-pointer items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4" /> Filters {active.length > 0 && `(${active.length})`}
            </summary>
            <div className="space-y-5">
              <div>
                <label className="label" htmlFor="q">Search</label>
                <input id="q" name="q" type="search" defaultValue={sp.q} className="field" placeholder="ፍቕሪ, Fiqri, love…" />
              </div>
              <Filter name="artist" label="Artist" value={sp.artist} options={artists.map(({ artist }) => [artist.slug, artist.name_en])} />
              <Filter name="decade" label="Decade" value={sp.decade} options={decades.map((d) => [String(d.decade), `${d.decade}s (${d.count})`])} />
              <Filter name="era" label="Classic or contemporary" value={sp.era} options={[["classic", "Classic"], ["contemporary", "Contemporary"]]} />
              <Filter name="gender" label="Singer" value={sp.gender} options={[["male", "Male singer"], ["female", "Female singer"], ["group", "Group"]]} />
              <Filter name="theme" label="Romantic theme" value={sp.theme} options={categories.map((c) => [c.slug, `${c.name_en} · ${c.name_ti}`])} />
              <Filter name="sound" label="Sound" value={sp.sound} options={[["traditional", "Traditional"], ["modern", "Modern"], ["fusion", "Fusion"]]} />
              <Filter name="status" label="Verification" value={sp.status} options={[["verified", "Verified"], ["community_submitted", "Community submitted"], ["needs_review", "Needs review"]]} />
              <fieldset className="space-y-2">
                <legend className="label">Availability</legend>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="lyrics" value="1" defaultChecked={sp.lyrics === "1"} className="accent-[rgb(var(--accent))]" /> Lyrics available
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="translation" value="1" defaultChecked={sp.translation === "1"} className="accent-[rgb(var(--accent))]" /> English translation available
                </label>
              </fieldset>
              <Filter name="sort" label="Sort by" value={sp.sort} empty="Most recent" options={[["title", "Title (A–Z)"], ["year", "Oldest first"], ["popular", "Most viewed"]]} />
              <input type="hidden" name="view" value={view} />
              <div className="flex gap-2">
                <Button type="submit" size="sm">Apply</Button>
                <Button asChild type="button" size="sm" variant="ghost">
                  <Link href="/music">Reset</Link>
                </Button>
              </div>
            </div>
          </details>
        </AutoFilterForm>

        <section aria-live="polite">
          <div className="mb-6 flex items-center justify-between border-b border-line pb-3">
            <p className="text-sm text-muted">
              {songs.length} {songs.length === 1 ? "record" : "records"}
              {sp.q && <> for “{sp.q}”</>}
            </p>
            <div className="flex gap-1" role="group" aria-label="Layout">
              <Link href={withView("grid")} aria-label="Grid view" aria-current={view === "grid"} className={`rounded p-2 ${view === "grid" ? "bg-surface text-accent" : ""}`}>
                <LayoutGrid className="h-4 w-4" />
              </Link>
              <Link href={withView("list")} aria-label="List view" aria-current={view === "list"} className={`rounded p-2 ${view === "list" ? "bg-surface text-accent" : ""}`}>
                <List className="h-4 w-4" />
              </Link>
            </div>
          </div>
          {songs.length === 0 ? (
            <EmptyState title="No records match these filters" body="Try removing a filter, or help us grow the archive by submitting a song we're missing." actionHref="/contribute?type=missing_song" actionLabel="Submit a missing song" />
          ) : view === "grid" ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
              {songs.map((s, i) => (
                <SongCard key={s.id} song={s} priority={i < 4} />
              ))}
            </div>
          ) : (
            <ol>
              {songs.map((s) => (
                <SongRow key={s.id} song={s} />
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

function Filter({ name, label, value, options, empty = "All" }: { name: string; label: string; value?: string; options: string[][]; empty?: string }) {
  return (
    <div>
      <label className="label" htmlFor={`f-${name}`}>{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={value ?? ""} className="field">
        <option value="">{empty}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}
