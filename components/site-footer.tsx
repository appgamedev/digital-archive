import Link from "next/link";

export function SiteFooter({ demo }: { demo: boolean }) {
  return (
    <footer className="mt-24 border-t border-line bg-surface/50">
      <div className="container grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <p lang="ti" className="font-ethiopic text-4xl text-accent">
            ፍቕሪ
          </p>
          <p className="mt-2 font-serif text-xl">Eritrean Love Music Archive</p>
          <p className="mt-3 max-w-md text-sm text-muted">
            Preserve the music. Preserve the language. Preserve the memories. A community archive that cites its sources and
            labels everything it has not yet verified.
          </p>
        </div>
        <nav aria-label="Archive" className="grid gap-2 text-sm">
          <p className="eyebrow">Archive</p>
          <Link href="/music">Music library</Link>
          <Link href="/lyrics">Lyrics search</Link>
          <Link href="/artists">Artists</Link>
          <Link href="/themes">Romantic themes</Link>
          <Link href="/decades">Decades</Link>
          <Link href="/playlists">Playlists</Link>
          <Link href="/dictionary">Love dictionary</Link>
        </nav>
        <nav aria-label="About" className="grid gap-2 text-sm">
          <p className="eyebrow">Participate</p>
          <Link href="/contribute">Contribute</Link>
          <Link href="/stories">Stories behind the songs</Link>
          <Link href="/reels">From the Archive to Reels</Link>
          <Link href="/about">Archival standards</Link>
          <Link href="/about#copyright">Copyright &amp; lyrics policy</Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="container flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:justify-between">
          <p>Lyrics and recordings remain the property of their rights holders. Report an issue via Contribute → Song correction.</p>
          {demo && <p className="text-gold">Demo mode — showing bundled sample records. Connect Supabase to go live.</p>}
        </div>
      </div>
    </footer>
  );
}
