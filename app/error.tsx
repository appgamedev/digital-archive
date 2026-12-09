"use client";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-4xl">The archive could not load this page.</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">
        {error.digest ? `Reference: ${error.digest}. ` : ""}Please try again. If the problem persists, the database may be unreachable.
      </p>
      <Button className="mt-8" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
