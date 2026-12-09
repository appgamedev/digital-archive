import type { ContentReference, Source } from "@/lib/types";
import { PlaceholderNote } from "@/components/placeholder-note";

export function ReferencesList({ refs, emptyText }: { refs: Array<ContentReference & { source: Source | null }>; emptyText: string }) {
  if (refs.length === 0) return <PlaceholderNote>{emptyText}</PlaceholderNote>;
  return (
    <ol className="list-decimal space-y-3 pl-5 text-sm">
      {refs.map((r) => (
        <li key={r.id}>
          <span className="font-medium">{r.source!.title}</span>
          {r.source!.author && <>, {r.source!.author}</>}
          {r.source!.publisher && <>. {r.source!.publisher}</>}
          {r.source!.published_on && <> ({r.source!.published_on})</>}
          {r.locator && <>, {r.locator}</>}
          {r.field && <span className="text-muted"> — supports: {r.field.replace(/_/g, " ")}</span>}
          {r.source!.url && (
            <>
              {" "}
              <a href={r.source!.url} target="_blank" rel="noopener noreferrer" className="link-underline text-accent">
                link
              </a>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
