import type { Metadata } from "next";
import Link from "next/link";
import { VerificationLegend } from "@/components/verification-badge";

export const metadata: Metadata = { title: "Archival Standards & Copyright Policy" };

export default function AboutPage() {
  return (
    <div className="container max-w-3xl py-14">
      <p className="eyebrow">About the archive</p>
      <h1 className="mt-3 text-5xl">A cultural preservation project</h1>
      <p className="mt-6 font-serif text-2xl italic text-muted">Preserve the music. Preserve the language. Preserve the memories.</p>
      <div className="mt-10 space-y-6 text-lg leading-relaxed">
        <p>ፍቕሪ is a digital home for Eritrean Tigrinya romantic music. It is not an entertainment site first — it is an archive, which means accuracy comes before completeness.</p>
        <h2 className="pt-6 text-3xl">Our verification labels</h2>
        <VerificationLegend />
        <h2 className="pt-6 text-3xl">Our rules</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>Every record should have a source. Claims without one are labelled <em>Needs review</em>.</li>
          <li>We never invent song titles, lyrics, translations, biographies, release dates or historical events. Where information is missing, we say so.</li>
          <li>Translations are marked verified only after review by a qualified Tigrinya speaker.</li>
          <li>Every edit is recorded in a revision history visible to editors.</li>
          <li>Anyone can submit a correction. All submissions are reviewed before publication.</li>
        </ul>
        <h2 id="copyright" className="scroll-mt-24 pt-6 text-3xl">Copyright &amp; lyrics policy</h2>
        <p>Song lyrics and recordings belong to their writers, performers and rights holders. We do not scrape lyrics or reproduce complete copyrighted songs without permission. We publish lyric text only when it is:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>submitted by the rights holder, or with their documented permission;</li>
          <li>in the public domain;</li>
          <li>a short excerpt used for commentary and translation notes; or</li>
          <li>a link to an authorized lyric source, with no text stored here.</li>
        </ul>
        <p>Every lyric and translation shows its rights basis and contributor. Downloadable lyric cards are only offered for material published by, or with permission of, the rights holder or in the public domain. If you are a rights holder and want material changed or removed, please use the <Link href="/contribute?type=song_correction" className="link-underline text-accent">correction form</Link>.</p>
        <h2 className="pt-6 text-3xl">Imagery</h2>
        <p>We use only photographs we have permission to publish, credited on the page. Where no authorized image exists we show a typographic cover rather than stock imagery.</p>
      </div>
    </div>
  );
}
