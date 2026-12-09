import Link from "next/link";
import { Info } from "lucide-react";

/** Visible label for content that has not yet been researched and sourced. */
export function PlaceholderNote({ children, contributeHref = "/contribute" }: { children: React.ReactNode; contributeHref?: string }) {
  return (
    <div className="flex gap-3 rounded-sm border border-dashed border-gold/60 bg-gold/5 p-4 text-sm">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
      <div>
        <p className="font-medium text-foreground">Placeholder — awaiting verified information</p>
        <p className="mt-1 text-muted">{children}</p>
        <Link href={contributeHref} className="link-underline mt-2 inline-block text-accent">
          Help complete this record →
        </Link>
      </div>
    </div>
  );
}
