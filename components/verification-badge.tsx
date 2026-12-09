import { BadgeCheck, Users, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { VerificationStatus } from "@/lib/types";

const MAP = {
  verified: { label: "Verified", variant: "verified", Icon: BadgeCheck, help: "Supported by reliable sources or authorized material." },
  community_submitted: { label: "Community submitted", variant: "community", Icon: Users, help: "Submitted by a visitor; not independently confirmed." },
  needs_review: { label: "Needs review", variant: "review", Icon: AlertTriangle, help: "Incomplete or conflicting information." },
} as const;

export function VerificationBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  const m = MAP[status] ?? MAP.needs_review;
  return (
    <Badge variant={m.variant} className={className} title={m.help}>
      <m.Icon className="h-3 w-3" aria-hidden />
      {m.label}
    </Badge>
  );
}

export function SampleBadge({ note, className }: { note?: string | null; className?: string }) {
  if (!note?.startsWith("SAMPLE")) return null;
  return (
    <Badge variant="sample" title={note} className={className}>
      Sample record
    </Badge>
  );
}

export function VerificationLegend() {
  return (
    <dl className="grid gap-4 sm:grid-cols-3">
      {(Object.keys(MAP) as VerificationStatus[]).map((k) => (
        <div key={k}>
          <dt>
            <VerificationBadge status={k} />
          </dt>
          <dd className="mt-2 text-sm text-muted">{MAP[k].help}</dd>
        </div>
      ))}
    </dl>
  );
}
