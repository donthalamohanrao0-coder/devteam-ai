import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="48" height="48" rx="11" fill="#0F172A" />
      <path
        d="M10 23 24 11l14 12"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 26v4a9 9 0 0 0 18 0v-4"
        fill="none"
        stroke="#2563EB"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="21" y="23" width="6" height="6" rx="1.5" fill="#FFFFFF" />
    </svg>
  );
}
