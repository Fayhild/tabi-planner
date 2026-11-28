"use client";

import * as React from "react";
import { ArrowUp, Minus, ArrowDown, LucideIcon } from "lucide-react";
import { PoiPriority } from "@/types";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export const priorityLabels: Record<PoiPriority, string> = {
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
};

export const PRIORITIES: { value: PoiPriority; label: string }[] = [
  { value: "high", label: "Haute" },
  { value: "medium", label: "Moyenne" },
  { value: "low", label: "Basse" },
];

export const priorityIcons: Record<PoiPriority, LucideIcon> = {
  high: ArrowUp,
  medium: Minus,
  low: ArrowDown,
};

export const priorityColors: Record<
  PoiPriority,
  { bg: string; text: string; border: string; dot: string; iconColor: string }
> = {
  high: {
    bg: "bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-200 dark:border-rose-500/30",
    dot: "bg-rose-500 dark:bg-rose-400",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  medium: {
    bg: "bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25",
    text: "text-amber-700 dark:text-amber-300",
    border: "border-amber-200 dark:border-amber-500/30",
    dot: "bg-amber-500 dark:bg-amber-400",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  low: {
    bg: "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-700/80",
    text: "text-slate-600 dark:text-slate-300",
    border: "border-slate-200 dark:border-slate-700",
    dot: "bg-slate-400 dark:bg-slate-400",
    iconColor: "text-slate-500 dark:text-slate-400",
  },
};

export interface PriorityIconProps {
  priority?: PoiPriority;
  className?: string;
}

export function PriorityIcon({ priority, className }: PriorityIconProps) {
  const p = priority && priorityIcons[priority] ? priority : "medium";
  const Icon = priorityIcons[p];
  const colors = priorityColors[p];
  return <Icon className={cn("h-3.5 w-3.5 shrink-0 stroke-[2.5]", colors.iconColor, className)} />;
}

export interface PriorityBadgeProps {
  priority?: PoiPriority;
  className?: string;
  showIcon?: boolean;
  showDot?: boolean;
}

export function PriorityBadge({
  priority,
  className,
  showIcon = true,
  showDot = false,
}: PriorityBadgeProps) {
  const { t } = useTranslation();
  const p = priority && priorityLabels[priority] ? priority : "medium";
  const colors = priorityColors[p];
  const label = t(`priorities.${p}`);
  const Icon = priorityIcons[p];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors select-none whitespace-nowrap",
        colors.bg,
        colors.text,
        colors.border,
        p === "high" && "font-semibold",
        className
      )}
    >
      {showDot && (
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", colors.dot)} />
      )}
      {showIcon && !showDot && (
        <Icon className={cn("h-3 w-3 shrink-0 stroke-[2.5]", colors.iconColor)} />
      )}
      <span>{label}</span>
    </span>
  );
}