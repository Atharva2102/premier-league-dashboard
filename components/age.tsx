"use client";

import { ageFrom } from "@/lib/format";
import { useMounted } from "@/hooks/use-mounted";

/** Age is computed on the client so the prerendered page never reads the current time. */
export function Age({ birthDate }: { birthDate: string | null }) {
  const mounted = useMounted();
  return <>{mounted ? (ageFrom(birthDate) ?? "—") : "—"}</>;
}
