import { Search } from "lucide-react";
import { Input } from "./input";
import { cn } from "@/lib/utils";

export function SearchInput({ className, ...props }) {
  return <div className="relative w-full min-w-0 flex-1"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 size-4 text-copy-faint" /><Input type="search" aria-label={props["aria-label"] || props.placeholder || "Пошук"} className={cn("pl-10", className)} {...props} /></div>;
}
