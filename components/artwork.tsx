import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Album art / portrait. When no authorized image exists we render a typographic
 * cover (no stock photography) derived from the record's own title.
 */
const PALETTES = [
  ["#5E1322", "#C9A45C"],
  ["#262321", "#D9BF7F"],
  ["#74192B", "#F6EFE1"],
  ["#36322F", "#C9A45C"],
  ["#470E1A", "#EDE2CB"],
  ["#1A1816", "#B08A3E"],
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.codePointAt(0)!) >>> 0;
  return h;
}

export function Artwork({
  src,
  alt,
  seed,
  glyph,
  className,
  rounded = false,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
}: {
  src?: string | null;
  alt: string;
  seed: string;
  glyph?: string | null;
  className?: string;
  rounded?: boolean;
  sizes?: string;
  priority?: boolean;
}) {
  const shape = rounded ? "rounded-full" : "rounded-sm";
  if (src) {
    return (
      <div className={cn("relative aspect-square overflow-hidden bg-surface", shape, className)}>
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
      </div>
    );
  }
  const h = hash(seed);
  const [bg, fg] = PALETTES[h % PALETTES.length];
  const variant = h % 3;
  const first = [...(glyph ?? "ፍ")][0];
  return (
    <div
      role="img"
      aria-label={`${alt} (no authorized image yet)`}
      className={cn("relative aspect-square overflow-hidden", shape, className)}
      style={{ background: bg, containerType: "inline-size" }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        {variant === 0 && (
          <>
            <circle cx="50" cy="62" r="26" fill="none" stroke={fg} strokeOpacity=".35" strokeWidth=".6" />
            <circle cx="50" cy="62" r="18" fill="none" stroke={fg} strokeOpacity=".25" strokeWidth=".6" />
            <line x1="8" y1="62" x2="92" y2="62" stroke={fg} strokeOpacity=".3" strokeWidth=".5" />
          </>
        )}
        {variant === 1 && (
          <g stroke={fg} strokeOpacity=".28" strokeWidth=".5" fill="none">
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={`M${14 + i * 16} 95 V45 a8 8 0 0 1 16 0 V95`} />
            ))}
          </g>
        )}
        {variant === 2 && (
          <g stroke={fg} strokeOpacity=".28" strokeWidth=".5" fill="none">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path key={i} d={`M0 ${60 + i * 6} Q25 ${56 + i * 6} 50 ${60 + i * 6} T100 ${60 + i * 6}`} />
            ))}
          </g>
        )}
      </svg>
      <span
        lang="ti"
        className="absolute inset-0 flex items-center justify-center font-ethiopic"
        style={{ color: fg, fontSize: "42cqw", lineHeight: 1 }}
      >
        {first}
      </span>
    </div>
  );
}
