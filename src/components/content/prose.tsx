import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("max-w-none text-body leading-relaxed", className)}>{children}</div>;
}
