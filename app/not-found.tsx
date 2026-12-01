import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <div className="text-6xl font-black text-gradient-pl">404</div>
      <h2 className="text-lg font-bold">Offside</h2>
      <p className="max-w-sm text-sm text-muted-foreground">That page does not exist, or the club or player you were looking for is no longer in the Premier League data.</p>
      <Button nativeButton={false} render={<Link href="/" />}>Back to Home</Button>
    </div>
  );
}
