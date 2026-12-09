import Link from "next/link";
import { Artwork } from "@/components/artwork";
import { VerificationBadge } from "@/components/verification-badge";
import type { Artist } from "@/lib/types";

export function ArtistCard({ artist, songCount }: { artist: Artist; songCount?: number }) {
  return (
    <article className="group relative text-center">
      <Artwork
        src={artist.portrait_url}
        alt={artist.name_en}
        seed={artist.slug}
        glyph={artist.name_ti}
        rounded
        className="mx-auto w-full max-w-[200px] transition-transform duration-500 group-hover:scale-[1.02]"
      />
      <h3 className="mt-4 text-xl">
        <Link href={`/artists/${artist.slug}`} className="after:absolute after:inset-0">
          {artist.name_en}
        </Link>
      </h3>
      {artist.name_ti && (
        <p lang="ti" className="text-sm text-muted">
          {artist.name_ti}
        </p>
      )}
      <div className="mt-2 flex items-center justify-center gap-2">
        <VerificationBadge status={artist.verification_status} />
        {songCount !== undefined && <span className="text-xs text-muted">{songCount} records</span>}
      </div>
    </article>
  );
}
