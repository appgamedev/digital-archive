import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container py-24 text-center">
      <p className="font-serif text-7xl text-gold">404</p>
      <h1 className="mt-4 text-4xl">This record is not in the archive — yet.</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">If you know a song or artist that belongs here, help us preserve it.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild>
          <Link href="/music">Browse the library</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/contribute?type=missing_song">Submit a missing song</Link>
        </Button>
      </div>
    </div>
  );
}
