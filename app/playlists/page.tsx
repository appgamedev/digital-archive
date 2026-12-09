import type { Metadata } from "next";
import { SongRow } from "@/components/song-card";
import { EmptyState } from "@/components/empty-state";
import { getPlaylists } from "@/lib/data";

export const metadata: Metadata = { title: "Curated Playlists" };

export default async function PlaylistsPage() {
  const lists = await getPlaylists();
  return (
    <div className="container py-14">
      <header className="mb-12">
        <p className="eyebrow">Listening paths</p>
        <h1 className="mt-3 text-5xl md:text-6xl">Curated playlists</h1>
      </header>
      {lists.length === 0 ? (
        <EmptyState title="No playlists yet" />
      ) : (
        <div className="space-y-16">
          {lists.map(({ playlist, songs }) => (
            <section key={playlist.id} id={playlist.slug} className="grid gap-6 md:grid-cols-[280px_1fr]">
              <div>
                {playlist.title_ti && <p lang="ti" className="font-ethiopic text-3xl text-accent">{playlist.title_ti}</p>}
                <h2 className="text-3xl">{playlist.title}</h2>
                {playlist.description && <p className="mt-2 text-sm text-muted">{playlist.description}</p>}
              </div>
              {songs.length ? <ol>{songs.map((s, i) => <SongRow key={s.id} song={s} index={i} />)}</ol> : <p className="text-muted">Empty playlist.</p>}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
