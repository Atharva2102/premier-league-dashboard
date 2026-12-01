import { cn } from "@/lib/utils";

type Props = {
  src: string;
  name: string;
  size?: number;
  className?: string;
  priority?: boolean;
};

/** Club crest from the Premier League CDN (SVG). Fixed square size avoids layout shift. */
export function ClubBadge({ src, name, size = 24, className, priority }: Props) {
  return (
    <img
      src={src}
      alt={`${name} badge`}
      width={size}
      height={size}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
