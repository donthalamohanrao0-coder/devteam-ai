import Link from "next/link";
import { EmptyState } from "@/components/shared/states";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <EmptyState
        title="Page not found"
        description="The address does not match any page in UrbanNest CRM."
        action={
          <Link href="/" className={buttonVariants()}>
            Go to Overview
          </Link>
        }
      />
    </main>
  );
}
