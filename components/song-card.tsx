import Link from "next/link";
import { Languages, FileText } from "lucide-react";
import { Artwork } from "@/components/artwork";
import { SampleBadge, VerificationBadge } from "@/components/verification-badge";
import type { SongView } from "@/lib/types";

export function SongCard({ song, priority }: { song: SongView; priority?: boolean }) {
  return (
    <article className="group relative">
      <Artwork src={song.artwork_url} alt={song.title_ti} seed={song.slug} glyph={song.title_ti} priority={priority} className="transition-transform duration-500 group-hover:-translate-y-1" />
      <div className="mt-3 space-y-1">
        <h3 className="text-xl leading-snug">
          <Link href={`/music/${song.slug}`} className="after:absolute after:inset-0">
            <span lang="ti">{song.title_ti}</span>
          </Link>
        </h3>
        {song.title_translit && <p className="text-sm italic text-muted">{song.title_translit}</p>}
        <p className="text-sm">{song.artist.name_en}</p>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <VerificationBadge status={song.verification_status} />
          <SampleBadge note={song.verification_note} />
          {song.hasLyrics && (
            <span title="Lyrics available" className="text-muted">
              <FileText className="h-3.5 w-3.5" aria-label="Lyrics available" />
            </span>
          )}
          {song.hasTranslation && (
            <span title="English translation available" className="text-muted">
              <Languages className="h-3.5 w-3.5" aria-label="English translation available" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function SongRow({ song, index }: { song: SongView; index?: number }) {
  return (
    <li className="group relative flex items-center gap-4 border-b border-line py-3">
      {index !== undefined && <span className="w-6 text-right font-serif text-lg text-gold">{index + 1}</span>}
      <Artwork src={song.artwork_url} alt={song.title_ti} seed={song.slug} glyph={song.title_ti} className="w-12 shrink-0" sizes="48px" />
      <div className="min-w-0 flex-1">
        <Link href={`/music/${song.slug}`} className="block truncate font-serif text-lg after:absolute after:inset-0">
          <span lang="ti">{song.title_ti}</span>
          {song.title_translit && <span className="ml-2 text-sm italic text-muted">{song.title_translit}</span>}
        </Link>
        <p className="truncate text-sm text-muted">
          {song.artist.name_en}
          {song.decadeValue ? ` · ${song.release_year ?? `${song.decadeValue}s`}` : ""}
        </p>
      </div>
      <div className="hidden gap-1.5 sm:flex">
        <SampleBadge note={song.verification_note} />
        <VerificationBadge status={song.verification_status} />
      </div>
    </li>
  );
}
