import Link from "next/link";
import { ArrowRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBox } from "@/components/search-box";
import { HeroIllustration } from "@/components/hero-illustration";
import { SectionHeading } from "@/components/section-heading";
import { SongCard, SongRow } from "@/components/song-card";
import { Artwork } from "@/components/artwork";
import { SampleBadge, VerificationBadge, VerificationLegend } from "@/components/verification-badge";
import { RecentlyViewed } from "@/components/recently-viewed";
import { CopyButton } from "@/components/copy-button";
import { getArtists, getCategories, getSongViews, getSuggestionIndex, loadArchive, isDemoMode } from "@/lib/data";

export default async function HomePage() {
  const [songs, artists, categories, index, archive] = await Promise.all([
    getSongViews(),
    getArtists(),
    getCategories(),
    getSuggestionIndex(),
    loadArchive(),
  ]);

  const featuredSong = songs.find((s) => s.is_featured) ?? songs[0];
  const featuredArtist = artists.find((a) => a.artist.is_featured)?.artist ?? artists[0]?.artist;
  const recent = [...songs].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.updated_at.localeCompare(a.updated_at)).slice(0, 4);
  const classics = songs.filter((s) => s.is_popular_classic).slice(0, 6);
  const words = archive.vocabulary.slice(0, 5);
  const withTranslation = songs.filter((s) => s.hasTranslation).slice(0, 1);

  return (
    <>
      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <section className="grain relative overflow-hidden border-b border-line">
        <div className="container grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.15fr_1fr]">
          <div className="animate-fade-up">
            <p className="eyebrow">The Eritrean Love Music Archive</p>
            <h1 lang="ti" className="mt-4 font-ethiopic text-[5.5rem] leading-none text-accent md:text-[8.5rem]">
              ፍቕሪ
            </h1>
            <p className="mt-4 font-serif text-2xl tracking-[0.18em] md:text-3xl">THE ERITREAN LOVE MUSIC ARCHIVE</p>
            <p className="mt-6 max-w-xl font-serif text-xl italic text-muted md:text-2xl">
              “An archive of melodies that carry memories, emotions, and stories across generations.”
            </p>
            <SearchBox index={index} size="lg" className="mt-10 max-w-xl" />
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/music">Explore Music</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/artists">Explore Artists</Link>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:.15s]">
            <HeroIllustration className="w-full" />
            <p className="mt-3 text-center text-xs text-muted">Asmara arcades · Massawa&apos;s Red Sea · the jebena</p>
          </div>
        </div>
      </section>

      {isDemoMode && (
        <div className="border-b border-gold/30 bg-gold/10">
          <p className="container py-3 text-center text-sm">
            <strong>Preview build.</strong> Artist names are starter records; song entries are labelled sample placeholders, not real songs.
            Every record is marked <em>Needs review</em> until sourced.
          </p>
        </div>
      )}

      <div className="container space-y-24 py-20">
        {/* ─── Featured singer + featured song ──────────────────────────── */}
        <section className="grid gap-10 lg:grid-cols-2" aria-label="Featured">
          {featuredArtist && (
            <article className="card relative flex flex-col gap-6 p-8 sm:flex-row sm:items-center">
              <Artwork src={featuredArtist.portrait_url} alt={featuredArtist.name_en} seed={featuredArtist.slug} glyph={featuredArtist.name_ti} rounded className="w-36 shrink-0" />
              <div>
                <p className="eyebrow">Featured singer</p>
                <h2 className="mt-2 text-4xl">
                  <Link href={`/artists/${featuredArtist.slug}`} className="after:absolute after:inset-0">
                    {featuredArtist.name_en}
                  </Link>
                </h2>
                <p lang="ti" className="text-lg text-muted">
                  {featuredArtist.name_ti}
                </p>
                <div className="mt-3">
                  <VerificationBadge status={featuredArtist.verification_status} />
                </div>
              </div>
            </article>
          )}
          {featuredSong && (
            <article className="relative flex flex-col gap-6 rounded-sm bg-burgundy-800 p-8 text-cream-50 sm:flex-row sm:items-center">
              <Artwork src={featuredSong.artwork_url} alt={featuredSong.title_ti} seed={featuredSong.slug} glyph={featuredSong.title_ti} className="w-36 shrink-0 shadow-2xl" />
              <div>
                <p className="text-[0.7rem] uppercase tracking-eyebrow text-brass-300">Featured song</p>
                <h2 lang="ti" className="mt-2 font-ethiopic text-3xl">
                  <Link href={`/music/${featuredSong.slug}`} className="after:absolute after:inset-0">
                    {featuredSong.title_ti}
                  </Link>
                </h2>
                <p className="italic text-cream-200">{featuredSong.title_translit}</p>
                <p className="mt-1 text-sm text-cream-200">{featuredSong.artist.name_en}</p>
                <div className="mt-3 flex gap-2">
                  <SampleBadge note={featuredSong.verification_note} className="border-brass-300/50 bg-transparent text-brass-300" />
                </div>
              </div>
            </article>
          )}
        </section>

        {/* ─── Recently added ───────────────────────────────────────────── */}
        <section>
          <SectionHeading eyebrow="New in the archive" title="Recently added" href="/music?sort=recent" />
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {recent.map((s, i) => (
              <SongCard key={s.id} song={s} priority={i < 2} />
            ))}
          </div>
        </section>

        {/* ─── Classics + themes ────────────────────────────────────────── */}
        <section className="grid gap-16 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <SectionHeading eyebrow="Timeless" title="Popular romantic classics" href="/music?era=classic" />
            {classics.length ? (
              <ol>
                {classics.map((s, i) => (
                  <SongRow key={s.id} song={s} index={i} />
                ))}
              </ol>
            ) : (
              <p className="text-muted">No classics have been curated yet.</p>
            )}
          </div>
          <div>
            <SectionHeading eyebrow="By emotion" title="Romantic themes" href="/themes" />
            <ul className="grid grid-cols-2 gap-3">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link href={`/themes/${c.slug}`} className="group block rounded-sm border border-line p-4 transition-colors hover:border-accent">
                    <span lang="ti" className="block font-ethiopic text-lg text-accent">
                      {c.name_ti}
                    </span>
                    <span className="text-sm">{c.name_en}</span>
                    <span className="mt-1 block text-xs text-muted">{c.count} records</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ─── Featured lyrics & translations ───────────────────────────── */}
        <section className="relative overflow-hidden rounded-sm border border-line">
          <div className="asmara-pattern absolute inset-0 opacity-60" aria-hidden />
          <div className="relative grid gap-10 p-8 md:grid-cols-[1fr_1.2fr] md:p-14">
            <div>
              <p className="eyebrow">Featured lyrics &amp; translations</p>
              <h2 className="mt-3 text-4xl">Read Tigrinya, transliteration and English side by side.</h2>
              <p className="mt-4 text-muted">
                Tap any line to highlight it across all three versions and read notes on metaphors, cultural references and words with no
                direct English equivalent. Lyrics appear only with permission, as short excerpts, or as links to authorized sources.
              </p>
              {withTranslation[0] && (
                <Button asChild variant="outline" className="mt-6">
                  <Link href={`/music/${withTranslation[0].slug}#lyrics`}>
                    Open the lyric viewer <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
            <div className="rounded-sm bg-background/90 p-6 shadow-sm">
              <Quote className="h-6 w-6 text-gold" aria-hidden />
              <ul className="mt-3 divide-y divide-line">
                {words.map((w) => (
                  <li key={w.id} className="flex items-baseline justify-between gap-4 py-3">
                    <span lang="ti" className="font-ethiopic text-2xl">
                      {w.word_ti}
                    </span>
                    <span className="flex-1 text-sm italic text-muted">{w.translit}</span>
                    <span className="text-sm">{w.meaning_en}</span>
                    <CopyButton text={w.word_ti} label="Copy" />
                  </li>
                ))}
              </ul>
              <Link href="/dictionary" className="link-underline mt-4 inline-block text-sm text-accent">
                Open the Tigrinya Love Dictionary →
              </Link>
            </div>
          </div>
        </section>

        {/* ─── Artists strip ────────────────────────────────────────────── */}
        <section>
          <SectionHeading eyebrow="Voices" title="Singers in the archive" href="/artists" />
          <ul className="grid grid-cols-3 gap-6 sm:grid-cols-4 lg:grid-cols-6">
            {artists.slice(0, 12).map(({ artist }) => (
              <li key={artist.id} className="group relative text-center">
                <Artwork src={artist.portrait_url} alt={artist.name_en} seed={artist.slug} glyph={artist.name_ti} rounded className="mx-auto w-full max-w-[120px]" sizes="120px" />
                <Link href={`/artists/${artist.slug}`} className="mt-2 block text-sm after:absolute after:inset-0">
                  {artist.name_en}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ─── Archival standards ───────────────────────────────────────── */}
        <section className="border-t border-line pt-12">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="eyebrow">Archival standards</p>
              <h2 className="mt-3 text-3xl">Every record shows how much we know.</h2>
              <Link href="/about" className="link-underline mt-4 inline-block text-sm text-accent">
                How we verify →
              </Link>
            </div>
            <VerificationLegend />
          </div>
        </section>

        <RecentlyViewed title="Continue where you left off" />
      </div>
    </>
  );
}
