import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Artwork } from "@/components/artwork";
import { Markdown } from "@/components/markdown";
import { VerificationBadge } from "@/components/verification-badge";
import { SongCard } from "@/components/song-card";
import { ArtistCard } from "@/components/artist-card";
import { ReferencesList } from "@/components/references-list";
import { ShareButton } from "@/components/share-button";
import { getArticle } from "@/lib/data";
import { formatDate } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const d = await getArticle((await params).slug);
  if (!d) notFound();
  return { title: d.article.title, description: d.article.dek ?? undefined, openGraph: { type: "article", images: d.article.cover_url ? [d.article.cover_url] : undefined } };
}

export default async function StoryPage({ params }: { params: Params }) {
  const d = await getArticle((await params).slug);
  if (!d) notFound();
  const { article, songs, artists, references } = d;
  return (
    <article className="py-14">
      <header className="container max-w-3xl text-center">
        <Link href="/stories" className="text-xs text-muted hover:text-accent">← Stories Behind the Songs</Link>
        <p className="eyebrow mt-6">{article.topic}</p>
        <h1 className="mt-3 text-5xl leading-tight md:text-6xl">{article.title}</h1>
        {article.title_ti && <p lang="ti" className="mt-2 text-2xl text-accent">{article.title_ti}</p>}
        {article.dek && <p className="mt-5 font-serif text-2xl italic text-muted">{article.dek}</p>}
        <p className="mt-6 text-sm text-muted">{[article.author_name, formatDate(article.published_at)].filter(Boolean).join(" · ")}</p>
        <div className="mt-3 flex justify-center gap-3"><VerificationBadge status={article.verification_status} /></div>
      </header>
      <figure className="container mt-10 max-w-5xl">
        <Artwork src={article.cover_url} alt={article.title} seed={article.slug} glyph={article.title_ti ?? "ዛ"} className="aspect-[21/9]" priority sizes="100vw" />
        {article.cover_credit && <figcaption className="mt-2 text-right text-xs text-muted">{article.cover_credit}</figcaption>}
      </figure>
      <div className="container mt-12 max-w-2xl">
        <Markdown source={article.body} />
        <div className="mt-10"><ShareButton title={article.title} /></div>
        <section className="mt-14 border-t border-line pt-8">
          <h2 className="eyebrow mb-4">References</h2>
          <ReferencesList refs={references} emptyText="This story does not yet cite any sources." />
        </section>
      </div>
      {(songs.length > 0 || artists.length > 0) && (
        <div className="container mt-16 border-t border-line pt-12">
          <h2 className="mb-8 text-3xl">In this story</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {artists.map((a) => <ArtistCard key={a.id} artist={a} />)}
            {songs.map((s) => <SongCard key={s.id} song={s} />)}
          </div>
        </div>
      )}
    </article>
  );
}
