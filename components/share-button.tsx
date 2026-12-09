"use client";
import { Share2 } from "lucide-react";
import { useState } from "react";

export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = window.location.href;
        try {
          if (navigator.share) await navigator.share({ title, text, url });
          else {
            await navigator.clipboard.writeText(url);
            setMsg("Link copied");
            setTimeout(() => setMsg(null), 1600);
          }
        } catch {}
      }}
      className="inline-flex h-10 items-center gap-2 rounded-sm border border-foreground/25 px-4 text-sm hover:border-accent"
    >
      <Share2 className="h-4 w-4" aria-hidden />
      {msg ?? "Share"}
    </button>
  );
}
