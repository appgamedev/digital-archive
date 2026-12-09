"use client";
import { useActionState } from "react";
import type { ActionState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

/** Small wrapper for admin sub-forms bound to a server action. */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  className,
  disabled,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  return (
    <form action={formAction} className={className ?? "space-y-4"}>
      {state.error && <p role="alert" className="rounded-sm bg-red-700/10 p-2 text-sm text-red-800 dark:text-red-300">{state.error}</p>}
      {state.message && <p role="status" className="rounded-sm bg-emerald-700/10 p-2 text-sm">{state.message}</p>}
      {children}
      <Button type="submit" size="sm" disabled={pending || disabled}>{pending ? "Saving…" : submitLabel}</Button>
    </form>
  );
}

export function ConfirmButton({ label = "Delete", message = "Delete permanently? This cannot be undone.", disabled }: { label?: string; message?: string; disabled?: boolean }) {
  return (
    <Button
      type="submit"
      variant="danger"
      size="sm"
      disabled={disabled}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {label}
    </Button>
  );
}
