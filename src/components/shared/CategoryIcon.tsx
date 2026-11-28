"use client";

import * as React from "react";
import {
  Landmark,
  UtensilsCrossed,
  TreePine,
  ShoppingBag,
  Building2,
  Waves,
  Camera,
  MapPin,
  LucideIcon,
} from "lucide-react";
import { PoiCategory } from "@/types";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export const CATEGORIES: PoiCategory[] = [
  "temple",
  "restaurant",
  "park",
  "shopping",
  "museum",
  "onsen",
  "viewpoint",
  "other",
];

export const categoryIcons: Record<PoiCategory, LucideIcon> = {
  temple: Landmark,
  restaurant: UtensilsCrossed,
  park: TreePine,
  shopping: ShoppingBag,
  museum: Building2,
  onsen: Waves,
  viewpoint: Camera,
  other: MapPin,
};

export const categoryLabels: Record<PoiCategory, string> = {
  temple: "Temple / Sanctuaire",
  restaurant: "Restaurant",
  park: "Parc & Nature",
  shopping: "Shopping",
  museum: "Musée & Culture",
  onsen: "Onsen & Bain",
  viewpoint: "Point de vue",
  other: "Autre",
};

export const categoryColors: Record<
  PoiCategory,
  { bg: string; text: string; border: string }
> = {
  temple: {
    bg: "bg-amber-50 dark:bg-amber-500/15",
    text: "text-amber-800 dark:text-amber-300",
    border: "border-amber-200 dark:border-amber-500/30",
  },
  restaurant: {
    bg: "bg-orange-50 dark:bg-orange-500/15",
    text: "text-orange-800 dark:text-orange-300",
    border: "border-orange-200 dark:border-orange-500/30",
  },
  park: {
    bg: "bg-emerald-50 dark:bg-emerald-500/15",
    text: "text-emerald-800 dark:text-emerald-300",
    border: "border-emerald-200 dark:border-emerald-500/30",
  },
  shopping: {
    bg: "bg-purple-50 dark:bg-purple-500/15",
    text: "text-purple-800 dark:text-purple-300",
    border: "border-purple-200 dark:border-purple-500/30",
  },
  museum: {
    bg: "bg-sky-50 dark:bg-sky-500/15",
    text: "text-sky-800 dark:text-sky-300",
    border: "border-sky-200 dark:border-sky-500/30",
  },
  onsen: {
    bg: "bg-cyan-50 dark:bg-cyan-500/15",
    text: "text-cyan-800 dark:text-cyan-300",
    border: "border-cyan-200 dark:border-cyan-500/30",
  },
  viewpoint: {
    bg: "bg-indigo-50 dark:bg-indigo-500/15",
    text: "text-indigo-800 dark:text-indigo-300",
    border: "border-indigo-200 dark:border-indigo-500/30",
  },
  other: {
    bg: "bg-slate-100 dark:bg-slate-800/80",
    text: "text-slate-700 dark:text-slate-300",
    border: "border-slate-200 dark:border-slate-700",
  },
};

interface CategoryIconProps {
  category: PoiCategory;
  className?: string;
}

export function CategoryIcon({ category, className }: CategoryIconProps) {
  const Icon = categoryIcons[category] || MapPin;
  return <Icon className={cn("h-4 w-4 shrink-0", className)} />;
}

export interface CategoryBadgeProps {
  category: PoiCategory;
  className?: string;
  showIcon?: boolean;
}

export function CategoryBadge({
  category,
  className,
  showIcon = true,
}: CategoryBadgeProps) {
  const { t } = useTranslation();
  const cat = category && categoryLabels[category] ? category : "other";
  const colors = categoryColors[cat];
  const label = t(`categories.${cat}`);
  const Icon = categoryIcons[cat] || MapPin;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors select-none whitespace-nowrap",
        colors.bg,
        colors.text,
        colors.border,
        className
      )}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" />}
      <span>{label}</span>
    </span>
  );
}