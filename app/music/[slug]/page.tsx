import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Music2 } from "lucide-react";
import { Artwork } from "@/components/artwork";
import { SampleBadge, VerificationBadge } from "@/components/verification-badge";
import { FavoriteButton } from "@/components/favorite-button";
import { ShareButton } from "@/components/share-button";
import { CopyButton } from "@/components/copy-button";
import { LyricsViewer, type LyricVersion } from "@/components/lyrics-viewer";
import { TrackView, RecentlyViewed } from "@/components/recently-viewed";
import { SongCard } from "@/components/song-card";
import { PlaceholderNote } from "@/components/placeholder-note";
import { ReferencesList } from "@/components/references-list";
import { Button } from "@/components/ui/button";
import { getSong, isDemoMode } from "@/lib/data";
import { getSession, isEditorRole } from "@/lib/auth";
import { recordView } from "@/app/actions/favorites";
import type { Lyric, Translation } from "@/lib/types";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const data = await getSong((await params).slug);
  if (!data) notFound();
  const { song } = data;
  const title = `${song.title_ti}${song.title_translit ? ` (${song.title_translit})` : ""} — ${song.artist.name_en}`;
  return {
    title,
    description: song.description ?? `${song.title_ti} by ${song.artist.name_en} in the ፍቕሪ Eritrean Love Music Archive.`,
    alternates: { canonical: `/music/${song.slug}` },
    openGraph: { title, type: "music.song", images: song.artwork_url ? [song.artwork_url] : undefined },
  };
}

function buildVersions(lyrics: Lyric[], translations: Translation[]): LyricVersion[] {
  const labels = [...new Set(lyrics.map((l) => l.version_label))];
  const order = (l: string) => {
    const r = lyrics.find((x) => x.version_label === l)?.rights;
    return r === "link_only" ? 2 : r === "short_excerpt" ? 1 : 0;
  };
  labels.sort((a, b) => order(a) - order(b));
  return labels.map((label) => {
    const group = lyrics.filter((l) => l.version_label === label);
    const orig = group.find((l) => l.script === "ethiopic") ?? group[0];
    const lat = group.find((l) => l.script === "latin" && l !== orig);
    const tr = translations.find((t) => group.some((g) => g.id === t.lyric_id) && t.language === "en");
    return {
      label,
      rights: orig.rights,
      rightsHolder: orig.rights_holder,
      contributor: orig.contributor_name,
      externalUrl: orig.external_url,
      status: orig.verification_status,
      original: orig.script === "ethiopic" ? orig.lines : [],
      translit: lat?.lines ?? (orig.script === "latin" ? orig.lines : []),
      english: tr?.lines ?? [],
      translator: tr?.translator_name ?? null,
      translationStatus: tr?.verification_status ?? null,
    };
  });
}

export default async function SongPage({ params, searchParams }: { params: Params; searchParams: Promise<{ v?: string; line?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getSong(slug);
  if (!data) notFound();
  const { song, lyrics, translations, annotations, references, related } = data;
  const session = await getSession().catch(() => null);
  if (!isDemoMode) recordView(slug).catch(() => {});
  const versions = buildVersions(lyrics, translations);
  const stub = { id: song.id, slug: song.slug, title_ti: song.title_ti, title_translit: song.title_translit, artist: song.artist.name_en };

  const facts: Array<[string, React.ReactNode]> = [
    ["Singer", <Link key="a" href={`/artists/${song.artist.slug}`} className="link-underline">{song.artist.name_en}</Link>],
    ["Album", song.album ? song.album.title_en ?? song.album.title_ti : <span className="text-muted">Unknown</span>],
    ["Release year", song.release_year ?? (song.decade ? <span>{song.decade}s <span className="text-muted">(approx.)</span></span> : <span className="text-muted">Not verified</span>)],
    ["Genre", song.genre ?? "—"],
    ["Era", song.era ? song.era[0].toUpperCase() + song.era.slice(1) : "—"],
    ["Sound", song.sound ? song.sound[0].toUpperCase() + song.sound.slice(1) : "—"],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicComposition",
    name: song.title_ti,
    alternateName: [song.title_translit, song.title_en].filter(Boolean),
    inLanguage: "ti",
    ...(song.release_year ? { datePublished: String(song.release_year) } : {}),
    recordedAs: { "@type": "MusicRecording", byArtist: { "@type": "MusicGroup", name: song.artist.name_en } },
  };

  return (
    <article>
      <TrackView stub={stub} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ─── Song information ─────────────────────────────────────────── */}
      <header className="border-b border-line bg-surface/40">
        <div className="container grid gap-10 py-14 md:grid-cols-[320px_1fr] md:items-end">
          <Artwork src={song.artwork_url} alt={song.title_ti} seed={song.slug} glyph={song.title_ti} priority sizes="320px" className="w-full max-w-[320px] shadow-xl" />
          <div>
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
              <Link href="/music" className="hover:text-accent">Library</Link> / <Link href={`/artists/${song.artist.slug}`} className="hover:text-accent">{song.artist.name_en}</Link>
            </nav>
            <div className="mb-3 flex flex-wrap gap-2">
              <VerificationBadge status={song.verification_status} />
              <SampleBadge note={song.verification_note} />
              {song.categories.map((c) => (
                <Link key={c.id} href={`/themes/${c.slug}`} className="rounded-full border border-gold/40 px-2.5 py-0.5 text-[0.68rem] uppercase tracking-wider text-gold hover:bg-gold/10">
                  {c.name_en}
                </Link>
              ))}
            </div>
            <h1 lang="ti" className="font-ethiopic text-5xl leading-tight md:text-7xl">{song.title_ti}</h1>
            <div className="mt-2 flex items-center gap-3">
              {song.title_translit && <p className="font-serif text-2xl italic text-muted">{song.title_translit}</p>}
              <CopyButton text={song.title_ti} label="Copy title" />
            </div>
            {song.title_en && <p className="mt-1 text-lg">“{song.title_en}”</p>}
            <p className="mt-4 text-lg">
              by <Link href={`/artists/${song.artist.slug}`} className="link-underline">{song.artist.name_en}</Link>{" "}
              <span lang="ti" className="text-muted">{song.artist.name_ti}</span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <FavoriteButton stub={stub} signedIn={Boolean(session)} />
              <ShareButton title={`${song.title_ti} — ${song.artist.name_en}`} />
              {song.audio_url ? (
                <Button asChild variant="gold">
                  <a href={song.audio_url} target="_blank" rel="noopener noreferrer">
                    <Music2 className="h-4 w-4" /> Listen{song.audio_source_label ? ` on ${song.audio_source_label}` : ""} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              ) : (
                <span className="inline-flex h-10 items-center text-sm text-muted">No authorized audio link yet</span>
              )}
              {session && isEditorRole(session.profile?.role) && (
                <Button asChild variant="ghost"><Link href={`/admin/songs/${song.id}`}>Edit</Link></Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container grid gap-14 py-14 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-16">
          <section aria-labelledby="about-h">
            <h2 id="about-h" className="mb-4 text-3xl">About the song</h2>
            {song.description ? <p className="max-w-prose text-lg leading-relaxed">{song.description}</p> : <PlaceholderNote>No description has been written for this song.</PlaceholderNote>}
            {song.history && (
              <div className="mt-8">
                <h3 className="eyebrow mb-2">The story behind the song</h3>
                <p className="max-w-prose leading-relaxed">{song.history}</p>
              </div>
            )}
            {song.verification_note && <p className="mt-4 text-sm text-muted"><strong>Editor&apos;s note:</strong> {song.verification_note}</p>}
          </section>

          <section id="lyrics" aria-labelledby="lyrics-h" className="scroll-mt-24">
            <h2 id="lyrics-h" className="mb-6 text-3xl">Lyrics &amp; translation</h2>
            {versions.length > 0 ? (
              <LyricsViewer
                versions={versions}
                annotations={annotations}
                songTitle={song.title_ti}
                artistName={song.artist.name_en}
                initialVersion={Math.max(0, versions.findIndex((x) => x.label === sp.v))}
                initialLine={sp.line && /^\d+$/.test(sp.line) ? Number(sp.line) : null}
              />
            ) : (
              <div className="card p-6 text-sm">
                <p>No lyrics have been published for this song.</p>
                <p className="mt-2 text-muted">We only publish lyrics submitted by rights holders or with permission, short excerpts for commentary, public-domain texts, or links to authorized sources.</p>
                <Link href={`/contribute?type=lyrics&song=${song.id}`} className="link-underline mt-3 inline-block text-accent">Submit lyrics you own or have permission to share →</Link>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-10">
          <dl className="card divide-y divide-line">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-5 py-3 text-sm">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
          <section>
            <h2 className="eyebrow mb-3">Sources &amp; references</h2>
            <ReferencesList refs={references} emptyText="No sources have been cited for this record yet." />
          </section>
          <Link href={`/contribute?type=song_correction&song=${song.id}`} className="link-underline block text-sm text-accent">
            Suggest a correction →
          </Link>
          <Link href={`/contribute?type=personal_memory&song=${song.id}`} className="link-underline block text-sm text-accent">
            Share a memory of this song →
          </Link>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container border-t border-line py-14">
          <h2 className="mb-8 text-3xl">You may also love</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {related.map((s) => <SongCard key={s.id} song={s} />)}
          </div>
        </section>
      )}
      <div className="container">
        <RecentlyViewed exclude={song.slug} />
      </div>
    </article>
  );
}
