"use client";
import { Heart } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { isFavorite, toggleFavorite, type SongStub } from "@/lib/local-store";
import { toggleFavoriteAction } from "@/app/actions/favorites";
import { cn } from "@/lib/utils";

export function FavoriteButton({ stub, signedIn, className }: { stub: SongStub & { id: string }; signedIn: boolean; className?: string }) {
  const [fav, setFav] = useState(false);
  const [, start] = useTransition();
  useEffect(() => setFav(isFavorite(stub.slug)), [stub.slug]);
  return (
    <button
      type="button"
      aria-pressed={fav}
      onClick={() => {
        const next = toggleFavorite(stub);
        setFav(next);
        if (signedIn)
          start(async () => {
            await toggleFavoriteAction(stub.id, next);
          });
      }}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-sm border px-4 text-sm transition-colors",
        fav ? "border-accent bg-accent/10 text-accent" : "border-foreground/25 hover:border-accent",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4", fav && "fill-current")} aria-hidden />
      {fav ? "Saved" : "Save"}
    </button>
  );
}
