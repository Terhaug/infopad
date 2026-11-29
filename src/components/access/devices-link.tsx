import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { softButton } from "@/components/refresh-button";
import { cn } from "@/lib/utils";

/** Small shield in the header → /enheter (sign in, approve/revoke devices). */
export function DevicesLink() {
  return (
    <Link
      href="/enheter"
      aria-label="Enheter og tilgang"
      className={cn(softButton, "flex items-center justify-center px-3")}
    >
      <ShieldCheck className="size-4" />
    </Link>
  );
}
