import { cn } from "@/lib/utils";

export function Kit({ src, name, size = 56, className }: { src: string; name: string; size?: number; className?: string }) {
  return (
    <img
      src={src}
      alt={`${name} kit`}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={cn("shrink-0 object-contain drop-shadow-md", className)}
      style={{ width: size, height: size }}
    />
  );
}
