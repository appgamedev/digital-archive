import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/data";

export const metadata: Metadata = { title: "Romantic Themes", description: "Discover Eritrean love songs by emotion." };

export default async function ThemesPage() {
  const cats = await getCategories();
  return (
    <div className="container py-14">
      <header className="mb-12 max-w-2xl">
        <p className="eyebrow">Discover by emotion</p>
        <h1 className="mt-3 text-5xl md:text-6xl">Romantic themes</h1>
        <p className="mt-4 text-muted">Eight ways love is sung — from first admiration to the vows of marriage.</p>
      </header>
      <ul className="grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {cats.map((c, i) => (
          <li key={c.id} className="bg-background">
            <Link href={`/themes/${c.slug}`} className="group flex h-full min-h-[220px] flex-col justify-between p-7 transition-colors hover:bg-surface">
              <span className="font-serif text-sm text-gold">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <p lang="ti" className="font-ethiopic text-3xl text-accent transition-transform group-hover:-translate-y-1">{c.name_ti}</p>
                <p className="mt-1 font-serif text-2xl">{c.name_en}</p>
                <p className="mt-2 text-sm text-muted">{c.description}</p>
                <p className="mt-3 text-xs uppercase tracking-wider text-muted">{c.count} records</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
