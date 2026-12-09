import type { Metadata } from "next";
import { ArtistCard } from "@/components/artist-card";
import { EmptyState } from "@/components/empty-state";
import { AutoFilterForm } from "@/components/filter-form";
import { getArtists } from "@/lib/data";

export const metadata: Metadata = { title: "Artists", description: "Profiles of Eritrean singers of Tigrinya love songs." };

export default async function ArtistsPage({ searchParams }: { searchParams: Promise<{ q?: string; gender?: string }> }) {
  const sp = await searchParams;
  const artists = await getArtists(sp.q, sp.gender);
  return (
    <div className="container py-14">
      <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Artist directory · ደረፍቲ</p>
          <h1 className="mt-3 text-5xl md:text-6xl">The voices</h1>
        </div>
        <AutoFilterForm key={JSON.stringify(sp)} className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="aq">Search artists</label>
          <input id="aq" name="q" type="search" defaultValue={sp.q} placeholder="Name in English or ትግርኛ" className="field w-60" />
          <label className="sr-only" htmlFor="ag">Singer</label>
          <select id="ag" name="gender" defaultValue={sp.gender ?? ""} className="field w-auto">
            <option value="">All singers</option>
            <option value="female">Female singers</option>
            <option value="male">Male singers</option>
            <option value="group">Groups</option>
          </select>
          <button className="sr-only" type="submit">Search</button>
        </AutoFilterForm>
      </header>
      {artists.length === 0 ? (
        <EmptyState title="No artists found" body="Know a singer who belongs in the archive?" actionHref="/contribute?type=artist_info" actionLabel="Submit artist information" />
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
          {artists.map(({ artist, songCount }) => <ArtistCard key={artist.id} artist={artist} songCount={songCount} />)}
        </div>
      )}
    </div>
  );
}
