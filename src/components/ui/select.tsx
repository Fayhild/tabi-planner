"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          className={cn(
            "flex h-9 w-full appearance-none rounded-md border border-slate-300 bg-white px-3 py-1 pr-8 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C53D43] focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 text-slate-800 dark:border-slate-600/80 dark:bg-[#121822] dark:text-[#F3EFE6] dark:focus-visible:ring-[#F07A7F]",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-400" />
      </div>
    );
  }
);
Select.displayName = "Select";

export { Select };
