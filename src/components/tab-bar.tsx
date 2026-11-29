"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS } from "@/config/infopad";
import { cn } from "@/lib/utils";

/** Tab navigation (one route per tab). Hidden while there is only one tab. */
export function TabBar() {
  const pathname = usePathname();
  if (TABS.length <= 1) return null;
  return (
    <nav className="flex gap-2">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "rounded-lg px-3 py-2 text-lg landscape:px-4",
            pathname === tab.href ? "bg-secondary text-secondary-foreground" : "text-muted-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
