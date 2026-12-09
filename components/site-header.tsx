"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchBox, type SuggestionItem } from "@/components/search-box";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/music", label: "Music", ti: "ደርፍታት" },
  { href: "/lyrics", label: "Lyrics" },
  { href: "/artists", label: "Artists", ti: "ደረፍቲ" },
  { href: "/themes", label: "Themes" },
  { href: "/dictionary", label: "Dictionary", ti: "መዝገበ ቃላት" },
  { href: "/stories", label: "Stories", ti: "ዛንታታት" },
  { href: "/reels", label: "Reels" },
  { href: "/contribute", label: "Contribute" },
];

export function SiteHeader({ index, signedIn, isEditor }: { index: SuggestionItem[]; signedIn: boolean; isEditor: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-background/85 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:bg-background focus:px-3 focus:py-1">
        Skip to content
      </a>
      <div className="container flex h-16 items-center gap-4">
        <Link href="/" className="flex items-baseline gap-2" aria-label="ፍቕሪ — Eritrean Love Music Archive, home">
          <span lang="ti" className="font-ethiopic text-2xl text-accent">
            ፍቕሪ
          </span>
          <span className="hidden text-[0.62rem] uppercase tracking-eyebrow text-muted sm:inline">Love Music Archive</span>
        </Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-5 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "text-sm transition-colors hover:text-accent",
                pathname.startsWith(n.href) ? "text-accent" : "text-foreground/80",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <SearchBox index={index} className="hidden w-64 xl:block" placeholder="Search the archive…" />
          <Link href="/favorites" aria-label="Saved songs" className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface">
            <Heart className="h-4 w-4" />
          </Link>
          <ThemeToggle />
          {isEditor ? (
            <Link href="/admin" className="ml-1 hidden rounded-full border border-line px-3 py-1 text-xs sm:inline-block">
              Admin
            </Link>
          ) : (
            <Link href={signedIn ? "/account" : "/login"} className="ml-1 hidden text-xs text-muted hover:text-accent sm:inline-block">
              {signedIn ? "Account" : "Sign in"}
            </Link>
          )}
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-surface lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div id="mobile-nav" className="border-t border-line bg-background lg:hidden">
          <div className="container space-y-4 py-6">
            <SearchBox index={index} />
            <nav aria-label="Mobile" className="grid gap-1">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex items-baseline justify-between border-b border-line/60 py-3 font-serif text-2xl">
                  {n.label}
                  {n.ti && (
                    <span lang="ti" className="text-sm text-muted">
                      {n.ti}
                    </span>
                  )}
                </Link>
              ))}
              <Link href={isEditor ? "/admin" : signedIn ? "/account" : "/login"} className="py-3 text-sm text-accent">
                {isEditor ? "Admin dashboard" : signedIn ? "Account" : "Sign in"}
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
