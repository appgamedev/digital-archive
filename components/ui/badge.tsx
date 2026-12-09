import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-medium uppercase tracking-wider",
  {
    variants: {
      variant: {
        default: "border-line text-muted",
        verified: "border-emerald-700/30 bg-emerald-700/10 text-emerald-800 dark:text-emerald-300",
        community: "border-sky-700/30 bg-sky-700/10 text-sky-800 dark:text-sky-300",
        review: "border-amber-700/30 bg-amber-600/10 text-amber-800 dark:text-amber-300",
        sample: "border-accent/40 bg-accent/10 text-accent",
        gold: "border-gold/40 text-gold",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
