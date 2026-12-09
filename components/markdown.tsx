import Link from "next/link";
import { Fragment } from "react";

/**
 * Minimal, safe Markdown renderer for editorial content (no raw HTML).
 * Supports: ## / ### headings, paragraphs, - lists, > quotes, **bold**,
 * *italic*, [links](url).
 */
function inline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${key}-${i++}`;
    if (tok.startsWith("**")) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("*")) out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    else {
      const [, label, href] = tok.match(/\[([^\]]+)\]\(([^)]+)\)/)!;
      const safe = /^(https?:\/\/|\/|#)/.test(href) ? href : "#";
      out.push(
        safe.startsWith("/") ? (
          <Link key={k} href={safe} className="link-underline text-accent">
            {label}
          </Link>
        ) : (
          <a key={k} href={safe} className="link-underline text-accent" rel="noopener noreferrer" target="_blank">
            {label}
          </a>
        ),
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="space-y-5 text-[1.075rem] leading-relaxed">
      {blocks.map((b, i) => {
        const k = `b${i}`;
        if (b.startsWith("### ")) return <h3 key={k} className="pt-4 text-2xl">{inline(b.slice(4), k)}</h3>;
        if (b.startsWith("## ")) return <h2 key={k} className="pt-6 text-3xl">{inline(b.slice(3), k)}</h2>;
        if (b.startsWith("> "))
          return (
            <blockquote key={k} className="border-l-2 border-gold pl-5 font-serif text-2xl italic">
              {inline(b.replace(/^> ?/gm, ""), k)}
            </blockquote>
          );
        if (/^- /m.test(b) && b.split("\n").every((l) => l.startsWith("- ")))
          return (
            <ul key={k} className="list-disc space-y-1 pl-6">
              {b.split("\n").map((l, j) => (
                <li key={j}>{inline(l.slice(2), `${k}-${j}`)}</li>
              ))}
            </ul>
          );
        return (
          <p key={k}>
            {b.split("\n").map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l, `${k}-${j}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
