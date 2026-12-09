import type { Metadata } from "next";
import Link from "next/link";
import { Artwork } from "@/components/artwork";
import { VerificationBadge } from "@/components/verification-badge";
import { EmptyState } from "@/components/empty-state";
import { getArticles } from "@/lib/data";

export const metadata: Metadata = { title: "Stories Behind the Songs", description: "Editorial histories of Eritrean romantic music." };

export default async function StoriesPage() {
  const articles = await getArticles();
  const [lead, ...rest] = articles;
  return (
    <div className="container py-14">
      <header className="mb-12 border-b border-line pb-10 text-center">
        <p className="eyebrow">Editorial · ዛንታታት</p>
        <h1 className="mt-3 text-5xl md:text-7xl">Stories Behind the Songs</h1>
        <p className="mx-auto mt-4 max-w-xl text-muted">Histories, interviews and memories — each claim tied to a source.</p>
      </header>
      {!lead ? (
        <EmptyState title="No stories published yet" />
      ) : (
        <>
          <article className="group relative mb-16 grid gap-8 md:grid-cols-2 md:items-center">
            <Artwork src={lead.cover_url} alt={lead.title} seed={lead.slug} glyph={lead.title_ti ?? "ዛ"} className="aspect-[4/3]" />
            <div>
              <p className="eyebrow">{lead.topic}</p>
              <h2 className="mt-3 text-4xl md:text-5xl"><Link href={`/stories/${lead.slug}`} className="after:absolute after:inset-0">{lead.title}</Link></h2>
              {lead.title_ti && <p lang="ti" className="mt-1 text-xl text-accent">{lead.title_ti}</p>}
              <p className="mt-4 text-lg text-muted">{lead.dek}</p>
              <div className="mt-4"><VerificationBadge status={lead.verification_status} /></div>
            </div>
          </article>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <article key={a.id} className="group relative">
                <Artwork src={a.cover_url} alt={a.title} seed={a.slug} glyph={a.title_ti ?? "ዛ"} className="aspect-[4/3]" />
                <p className="eyebrow mt-4">{a.topic}</p>
                <h3 className="mt-2 text-2xl"><Link href={`/stories/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h3>
                <p className="mt-2 text-sm text-muted">{a.dek}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
