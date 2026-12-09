"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { matches, score } from "@/lib/normalize";
import { cn } from "@/lib/utils";

export type SuggestionItem = { k: "song" | "artist" | "word" | "theme"; h: string; t: string; s: string };

const KIND_LABEL = { song: "Song", artist: "Artist", word: "Word", theme: "Theme" };

export function SearchBox({
  index,
  defaultValue = "",
  size = "default",
  placeholder = "Search songs, artists, words — ፍቕሪ, Fiqri, love…",
  className,
}: {
  index: SuggestionItem[];
  defaultValue?: string;
  size?: "default" | "lg";
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo(() => {
    if (q.trim().length < 1) return [];
    return index
      .filter((i) => matches(q, [i.t, i.s]))
      .map((i) => ({ i, sc: Math.max(score(q, i.t), score(q, i.s)) }))
      .sort((a, b) => b.sc - a.sc)
      .slice(0, 7)
      .map((x) => x.i);
  }, [q, index]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (active >= 0 && suggestions[active]) {
      router.push(suggestions[active].h);
    } else if (q.trim()) {
      router.push(`/search?q=${encodeURIComponent(q.trim())}`);
    }
    setOpen(false);
  }

  return (
    <form role="search" onSubmit={submit} className={cn("relative", className)}>
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search the archive
      </label>
      <Search
        className={cn("pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted", size === "lg" ? "h-5 w-5" : "h-4 w-4")}
        aria-hidden
      />
      <input
        ref={inputRef}
        id={`${listId}-input`}
        type="search"
        value={q}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, suggestions.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") setOpen(false);
        }}
        className={cn(
          "w-full rounded-full border border-line bg-background/90 pl-10 pr-4 outline-none backdrop-blur transition-colors placeholder:text-muted/70 focus:border-gold",
          size === "lg" ? "h-14 text-base" : "h-10 text-sm",
        )}
      />
      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-md border border-line bg-background text-left shadow-xl"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.h + s.t}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                router.push(s.h);
                setOpen(false);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn("flex cursor-pointer items-baseline gap-3 px-4 py-2.5", i === active && "bg-surface")}
            >
              <span className="w-12 shrink-0 text-[0.65rem] uppercase tracking-wider text-gold">{KIND_LABEL[s.k]}</span>
              <span className="truncate">
                <span lang={s.k === "song" || s.k === "word" ? "ti" : undefined}>{s.t}</span>
                {s.s && <span className="ml-2 text-sm text-muted">{s.s}</span>}
              </span>
            </li>
          ))}
          <li
            role="option"
            aria-selected={false}
            onMouseDown={(e) => {
              e.preventDefault();
              submit();
            }}
            className="cursor-pointer border-t border-line px-4 py-2 text-sm text-accent hover:bg-surface"
          >
            See all results for “{q}”
          </li>
        </ul>
      )}
    </form>
  );
}
