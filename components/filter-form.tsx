"use client";
import { useRouter, usePathname } from "next/navigation";
import { useRef } from "react";

/**
 * GET form that works without JavaScript; with JS it auto-submits when a
 * filter changes so the list updates instantly.
 */
export function AutoFilterForm({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={ref}
      method="get"
      className={className}
      onChange={(e) => {
        const t = e.target as EventTarget as HTMLInputElement;
        if (t.tagName === "INPUT" && t.type === "search") return;
        const fd = new FormData(ref.current!);
        const params = new URLSearchParams();
        fd.forEach((v, k) => v && params.set(k, String(v)));
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }}
    >
      {children}
    </form>
  );
}
