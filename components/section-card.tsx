import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Props = {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
};

/** Card with the F1-dashboard header rhythm: bold title, optional subtitle, action on the right. */
export function SectionCard({ title, description, action, href, hrefLabel, className, contentClassName, children }: Props) {
  return (
    <Card className={cn("glass gap-3 ring-border/70", className)}>
      <CardHeader className="items-center">
        <CardTitle className="text-[15px] font-bold tracking-tight">{title}</CardTitle>
        {description ? <CardDescription className="text-xs">{description}</CardDescription> : null}
        {action || href ? (
          <CardAction className="flex items-center gap-1">
            {action}
            {href ? (
              <Link
                href={href}
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                {hrefLabel ?? "View all"} <ArrowRight className="size-3.5" />
              </Link>
            ) : null}
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className={cn("px-4", contentClassName)}>{children}</CardContent>
    </Card>
  );
}
