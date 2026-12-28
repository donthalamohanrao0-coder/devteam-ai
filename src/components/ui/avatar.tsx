import { cn } from "@/lib/utils";

const sizes = { sm: "size-6 text-xs", md: "size-8 text-xs", lg: "size-10 text-sm" } as const;

/** Initials avatar. Decorative: always show the name next to it, or pass `title`. */
export function Avatar({
  name,
  size = "md",
  title,
  className,
}: {
  name: string;
  size?: keyof typeof sizes;
  title?: string;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span
      title={title}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground",
        sizes[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
