/**
 * Original line illustration evoking Asmara's modernist arcades, the Red Sea
 * horizon at Massawa, date palms and a jebena (coffee pot) from the coffee
 * ceremony. Drawn in SVG so it inherits theme colours and needs no stock photos.
 * Replace or pair with authorized archival photography when available.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 640" className={className} role="img" aria-labelledby="hero-ill-title">
      <title id="hero-ill-title">Illustration: arcades, palms and the Red Sea at dusk, with a jebena coffee pot</title>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgb(var(--accent))" stopOpacity=".95" />
          <stop offset=".55" stopColor="rgb(var(--accent))" stopOpacity=".55" />
          <stop offset="1" stopColor="rgb(var(--gold))" stopOpacity=".55" />
        </linearGradient>
        <clipPath id="arch">
          <path d="M40 640 V250 A260 260 0 0 1 560 250 V640 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#arch)">
        <rect width="600" height="640" fill="url(#sky)" />
        {/* sun */}
        <circle cx="300" cy="380" r="88" fill="rgb(var(--background))" fillOpacity=".85" />
        {/* sea */}
        <rect y="380" width="600" height="260" fill="rgb(var(--foreground))" fillOpacity=".82" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line key={i} x1={150 + i * 8} x2={450 - i * 8} y1={396 + i * 14} y2={396 + i * 14} stroke="rgb(var(--gold))" strokeOpacity={0.55 - i * 0.06} strokeWidth="2" />
        ))}
        {/* palms */}
        <g fill="none" stroke="rgb(var(--foreground))" strokeWidth="5" strokeLinecap="round">
          <path d="M110 640 C120 520 128 430 120 330" />
          <path d="M120 330 C90 310 60 312 36 330 M120 330 C100 296 70 284 44 290 M120 330 C130 294 160 280 190 286 M120 330 C150 312 182 316 204 334 M120 330 C118 300 126 276 142 262" />
          <path d="M500 640 C492 540 486 470 494 400" />
          <path d="M494 400 C470 384 444 386 424 400 M494 400 C478 372 454 364 432 370 M494 400 C504 372 528 362 552 368 M494 400 C520 386 546 390 566 404" />
        </g>
        {/* arcade */}
        <g fill="rgb(var(--background))">
          <path d="M0 560 H600 V640 H0 Z" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${i * 120} 560 V600 H${i * 120 + 18} V592 A42 42 0 0 1 ${i * 120 + 102} 592 V600 H${i * 120 + 120} V560 Z`} fillOpacity=".95" />
          ))}
        </g>
      </g>
      {/* frame */}
      <path d="M40 640 V250 A260 260 0 0 1 560 250 V640" fill="none" stroke="rgb(var(--gold))" strokeWidth="1.5" />
      <path d="M24 640 V250 A276 276 0 0 1 576 250 V640" fill="none" stroke="rgb(var(--gold))" strokeOpacity=".4" strokeWidth="1" />
      {/* jebena */}
      <g transform="translate(430 470)" fill="rgb(var(--foreground))" stroke="rgb(var(--gold))" strokeWidth="1.5">
        <path d="M40 150 C-6 150 -10 96 22 78 C30 60 30 40 34 20 L46 20 C50 40 50 60 58 78 C90 96 86 150 40 150 Z" />
        <path d="M22 92 C6 88 -10 70 -22 58" fill="none" strokeWidth="5" stroke="rgb(var(--foreground))" />
        <path d="M58 82 C86 70 86 120 64 124" fill="none" strokeWidth="4" stroke="rgb(var(--foreground))" />
        <ellipse cx="40" cy="18" rx="10" ry="4" />
      </g>
    </svg>
  );
}
