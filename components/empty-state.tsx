import Link from "next/link";
import { Button } from "@/components/ui/button";

export function EmptyState({
  title,
  body,
  actionHref,
  actionLabel,
}: {
  title: string;
  body?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="card asmara-pattern flex flex-col items-center px-6 py-16 text-center">
      <span lang="ti" className="mb-3 text-4xl text-gold">
        ፍ
      </span>
      <h3 className="text-2xl">{title}</h3>
      {body && <p className="mt-2 max-w-md text-sm text-muted">{body}</p>}
      {actionHref && (
        <Button asChild variant="outline" className="mt-6">
          <Link href={actionHref}>{actionLabel ?? "Continue"}</Link>
        </Button>
      )}
    </div>
  );
}
