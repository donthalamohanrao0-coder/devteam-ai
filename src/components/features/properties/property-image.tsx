import Image from "next/image";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Local images only; a neutral tile stands in when a property has none. */
export function PropertyImage({
  property,
  className,
}: {
  property: { name: string; imageRef: string | null };
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-secondary", className)}>
      {property.imageRef ? (
        <Image
          src={property.imageRef}
          alt={property.name}
          fill
          unoptimized
          loading="eager"
          className="object-cover"
        />
      ) : (
        <Building2
          aria-hidden
          className="absolute top-1/2 left-1/2 size-8 -translate-1/2 text-muted-foreground"
        />
      )}
    </div>
  );
}
