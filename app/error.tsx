"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <h2 className="text-lg font-bold">The data feed is unavailable right now</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        The Premier League or ESPN endpoints did not respond. This usually clears within a minute.
      </p>
      <code className="max-w-md truncate rounded bg-muted px-2 py-1 text-[11px] text-muted-foreground">{error.message}</code>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
