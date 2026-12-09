import type { Metadata } from "next";
import { ContributeForm } from "./contribute-form";
import { getArtists, getSongViews, isDemoMode } from "@/lib/data";

export const metadata: Metadata = { title: "Contribute", description: "Help preserve Eritrean love music: submit songs, corrections, translations, photographs and memories." };

export default async function ContributePage({ searchParams }: { searchParams: Promise<{ type?: string; song?: string; artist?: string }> }) {
  const sp = await searchParams;
  const [songs, artists] = await Promise.all([getSongViews(), getArtists()]);
  return (
    <div className="container grid gap-14 py-14 lg:grid-cols-[1fr_1.5fr]">
      <header>
        <p className="eyebrow">Contribute</p>
        <h1 className="mt-3 text-5xl md:text-6xl">Help preserve the music</h1>
        <p className="mt-5 text-lg text-muted">Every contribution is reviewed by an editor before it appears in the archive. Contributors are credited unless they ask not to be.</p>
        <ul className="mt-8 space-y-3 text-sm">
          <li>• Share only lyrics or photographs you own or have permission to publish.</li>
          <li>• Tell us your source — a cassette sleeve, a radio broadcast, an interview, your own memory.</li>
          <li>• Translations are reviewed by a qualified Tigrinya speaker before being marked verified.</li>
        </ul>
        {isDemoMode && <p className="mt-8 rounded-sm border border-gold/50 bg-gold/10 p-4 text-sm">Demo mode: the form validates input but does not store submissions until Supabase is connected.</p>}
      </header>
      <ContributeForm
        defaultType={sp.type}
        defaultSong={sp.song}
        defaultArtist={sp.artist}
        songs={songs.map((s) => ({ id: s.id, label: `${s.title_ti} — ${s.artist.name_en}` }))}
        artists={artists.map(({ artist }) => ({ id: artist.id, label: artist.name_en }))}
      />
    </div>
  );
}
