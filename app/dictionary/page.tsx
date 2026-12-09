import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { VerificationBadge } from "@/components/verification-badge";
import { EmptyState } from "@/components/empty-state";
import { AutoFilterForm } from "@/components/filter-form";
import { getVocabulary, loadArchive } from "@/lib/data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tigrinya Love Dictionary",
  description: "Romantic Tigrinya vocabulary with transliteration, English meaning, pronunciation and cultural context.",
};

export default async function DictionaryPage({ searchParams }: { searchParams: Promise<{ q?: string; letter?: string }> }) {
  const sp = await searchParams;
  const [words, archive] = await Promise.all([getVocabulary(sp.q, sp.letter), loadArchive()]);
  const letters = [...new Set(archive.vocabulary.map((v) => v.translit[0]?.toUpperCase()).filter(Boolean))].sort();

  return (
    <div className="container py-14">
      <header className="mb-10 grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div>
          <p className="eyebrow">መዝገበ ቃላት ፍቕሪ</p>
          <h1 className="mt-3 text-5xl md:text-6xl">The Tigrinya Love Dictionary</h1>
          <p className="mt-4 max-w-xl text-muted">
            The vocabulary of Eritrean love songs. Entries are marked <em>Verified</em> only after review by a qualified Tigrinya speaker.
          </p>
        </div>
        <AutoFilterForm key={JSON.stringify(sp)}>
          <label htmlFor="dq" className="label">Search in Tigrinya or English</label>
          <input id="dq" name="q" type="search" defaultValue={sp.q} placeholder="ልቢ, libi, heart…" className="field" />
        </AutoFilterForm>
      </header>

      <nav aria-label="Browse alphabetically" className="mb-10 flex flex-wrap gap-1 border-y border-line py-3">
        <Link href="/dictionary" className={cn("rounded px-3 py-1 text-sm", !sp.letter && "bg-accent text-accent-foreground")}>All</Link>
        {letters.map((l) => (
          <Link key={l} href={`/dictionary?letter=${l}`} className={cn("rounded px-3 py-1 font-serif text-lg", sp.letter === l && "bg-accent text-accent-foreground")}>{l}</Link>
        ))}
      </nav>

      {words.length === 0 ? (
        <EmptyState title="No words found" body="Suggest a word for the dictionary through the contribution form." actionHref="/contribute?type=translation" actionLabel="Suggest a word" />
      ) : (
        <dl className="grid gap-6 md:grid-cols-2">
          {words.map((w) => (
            <div key={w.id} id={w.slug} className="card scroll-mt-24 p-6 target:border-gold target:ring-1 target:ring-gold">
              <dt className="flex items-start justify-between gap-4">
                <div>
                  <p lang="ti" className="font-ethiopic text-4xl text-accent">{w.word_ti}</p>
                  <p className="mt-1 font-serif text-xl italic">{w.translit}</p>
                </div>
                <CopyButton text={w.word_ti} label="Copy" />
              </dt>
              <dd className="mt-4 space-y-3">
                <p className="text-lg">{w.meaning_en}</p>
                {w.pronunciation && <p className="text-sm"><span className="text-muted">Pronunciation:</span> <span className="font-mono text-xs">/{w.pronunciation}/</span></p>}
                {w.part_of_speech && <p className="text-sm text-muted">{w.part_of_speech}</p>}
                {w.example_ti ? (
                  <blockquote className="border-l-2 border-gold pl-3">
                    <p lang="ti">{w.example_ti}</p>
                    {w.example_translit && <p className="text-sm italic text-muted">{w.example_translit}</p>}
                    {w.example_en && <p className="text-sm">“{w.example_en}”</p>}
                  </blockquote>
                ) : (
                  <p className="text-sm italic text-muted">Example sentence awaiting a qualified reviewer.</p>
                )}
                {w.context && <p className="text-sm leading-relaxed text-muted">{w.context}</p>}
                <VerificationBadge status={w.verification_status} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
