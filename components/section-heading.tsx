import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({
  eyebrow,
  title,
  titleTi,
  href,
  linkLabel = "View all",
}: {
  eyebrow?: string;
  title: string;
  titleTi?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6 border-b border-line pb-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-3xl md:text-4xl">
          {title}
          {titleTi && (
            <span lang="ti" className="ml-3 text-xl text-muted md:text-2xl">
              {titleTi}
            </span>
          )}
        </h2>
      </div>
      {href && (
        <Link href={href} className="group hidden shrink-0 items-center gap-1 text-sm text-accent sm:inline-flex">
          {linkLabel} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
