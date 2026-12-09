import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork";
import { VerificationBadge } from "@/components/verification-badge";
import { SongCard, SongRow } from "@/components/song-card";
import { ArtistCard } from "@/components/artist-card";
import { PlaceholderNote } from "@/components/placeholder-note";
import { ReferencesList } from "@/components/references-list";
import { Markdown } from "@/components/markdown";
import { getArtist } from "@/lib/data";
import { GENDER_LABEL } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const d = await getArtist((await params).slug);
  if (!d) notFound();
  return {
    title: `${d.artist.name_en} ${d.artist.name_ti ?? ""}`.trim(),
    description: d.artist.biography?.slice(0, 160) ?? `${d.artist.name_en} in the ፍቕሪ Eritrean Love Music Archive.`,
    alternates: { canonical: `/artists/${d.artist.slug}` },
    openGraph: { images: d.artist.portrait_url ? [d.artist.portrait_url] : undefined },
  };
}

export default async function ArtistPage({ params }: { params: Params }) {
  const d = await getArtist((await params).slug);
  if (!d) notFound();
  const { artist, songs, albums, related, relatedIsCurated, references, timeline } = d;
  const featured = songs.filter((s) => s.categories.length > 0).slice(0, 4);
  const years = [artist.active_from, artist.active_to].filter(Boolean).join("–");

  return (
    <article>
      <header className="relative overflow-hidden border-b border-line">
        <div className="asmara-pattern absolute inset-0 opacity-40" aria-hidden />
        <div className="container relative grid gap-10 py-16 md:grid-cols-[260px_1fr] md:items-center">
          <div>
            <Artwork src={artist.portrait_url} alt={`Portrait of ${artist.name_en}`} seed={artist.slug} glyph={artist.name_ti} rounded priority sizes="260px" className="w-full max-w-[260px]" />
            {artist.portrait_credit && <p className="mt-2 text-center text-xs text-muted">Photo: {artist.portrait_credit}{artist.portrait_license && ` · ${artist.portrait_license}`}</p>}
          </div>
          <div>
            <p className="eyebrow">{GENDER_LABEL[artist.gender]}{years && ` · Active ${years}`}</p>
            <h1 className="mt-3 text-5xl md:text-7xl">{artist.name_en}</h1>
            {artist.name_ti && <p lang="ti" className="mt-2 font-ethiopic text-3xl text-accent">{artist.name_ti}</p>}
            {artist.name_translit && artist.name_translit !== artist.name_en && <p className="italic text-muted">{artist.name_translit}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <VerificationBadge status={artist.verification_status} />
              {artist.hometown && <span className="text-sm text-muted">{artist.hometown}</span>}
            </div>
            {artist.verification_note && <p className="mt-3 max-w-xl text-sm text-muted">{artist.verification_note}</p>}
          </div>
        </div>
      </header>

      <div className="container grid gap-14 py-14 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="bio-h">
            <h2 id="bio-h" className="mb-4 text-3xl">Biography</h2>
            {artist.biography ? <Markdown source={artist.biography} /> : <PlaceholderNote>A sourced biography for {artist.name_en} has not been written yet. We do not publish biographical details until they can be supported by a reliable source.</PlaceholderNote>}
          </section>
          <section aria-labelledby="hist-h">
            <h2 id="hist-h" className="mb-4 text-3xl">Musical history</h2>
            {artist.musical_history ? <Markdown source={artist.musical_history} /> : <PlaceholderNote>Musical history not yet documented.</PlaceholderNote>}
          </section>

          {featured.length > 0 && (
            <section>
              <h2 className="mb-6 text-3xl">Featured romantic songs</h2>
              <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
                {featured.map((s) => <SongCard key={s.id} song={s} />)}
              </div>
            </section>
          )}

          <section aria-labelledby="rec-h">
            <h2 id="rec-h" className="mb-4 text-3xl">Known recordings</h2>
            {songs.length ? <ol>{songs.map((s) => <SongRow key={s.id} song={s} />)}</ol> : <PlaceholderNote>No recordings catalogued yet.</PlaceholderNote>}
          </section>

          <section aria-labelledby="disc-h">
            <h2 id="disc-h" className="mb-4 text-3xl">Discography</h2>
            {albums.length ? (
              <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
                {albums.map((al) => (
                  <li key={al.id}>
                    <Artwork src={al.artwork_url} alt={al.title_en ?? al.title_ti ?? "Album"} seed={al.slug} glyph={al.title_ti} />
                    <p lang="ti" className="mt-2 font-serif text-lg">{al.title_ti ?? al.title_en}</p>
                    <p className="text-sm text-muted">{[al.release_year, al.format, al.label].filter(Boolean).join(" · ")}</p>
                    <VerificationBadge status={al.verification_status} />
                  </li>
                ))}
              </ul>
            ) : (
              <PlaceholderNote>No albums have been documented. Release information is only added when it can be verified.</PlaceholderNote>
            )}
          </section>
        </div>

        <aside className="space-y-12">
          <section>
            <h2 className="eyebrow mb-4">Timeline</h2>
            {timeline.length ? (
              <ol className="relative space-y-5 border-l border-gold/50 pl-5">
                {timeline.map((e, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-gold bg-background" />
                    <p className="font-serif text-xl text-gold">{e.year}</p>
                    <p className="text-sm">{e.href ? <Link href={e.href} className="link-underline" lang="ti">{e.label}</Link> : e.label}{!e.verified && <span className="text-xs text-muted"> (unverified)</span>}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">Dated events appear here once verified years are added.</p>
            )}
          </section>
          <section>
            <h2 className="eyebrow mb-4">Sources &amp; references</h2>
            <ReferencesList refs={references} emptyText="No sources cited yet." />
          </section>
          {related.length > 0 && (
            <section>
              <h2 className="eyebrow mb-1">Related artists</h2>
              {!relatedIsCurated && <p className="mb-4 text-xs text-muted">Suggested by shared romantic themes, not by an editor.</p>}
              <div className="grid grid-cols-2 gap-6">
                {related.map((a) => <ArtistCard key={a.id} artist={a} />)}
              </div>
            </section>
          )}
          <Link href={`/contribute?type=artist_info&artist=${artist.id}`} className="link-underline block text-sm text-accent">Contribute information about {artist.name_en} →</Link>
        </aside>
      </div>
    </article>
  );
}
