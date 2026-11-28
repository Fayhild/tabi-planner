"use client";

import * as React from "react";
import { Eye, CheckCircle, Heart } from "lucide-react";
import { PoiStatus } from "@/types";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export interface StatusBadgeProps {
  status: PoiStatus;
  className?: string;
  showIcon?: boolean;
}

export const statusLabels: Record<PoiStatus, string> = {
  to_visit: "À visiter",
  visited: "Visité",
  favorite: "Coup de cœur",
};

export const STATUSES: { value: PoiStatus; label: string }[] = [
  { value: "to_visit", label: "À visiter" },
  { value: "visited", label: "Visité" },
  { value: "favorite", label: "Coup de cœur" },
];

export const statusConfig: Record<
  PoiStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    className: string;
    iconColor: string;
  }
> = {
  to_visit: {
    label: "À visiter",
    icon: Eye,
    className:
      "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30 dark:hover:bg-blue-500/25",
    iconColor: "text-blue-500 dark:text-blue-400",
  },
  visited: {
    label: "Visité",
    icon: CheckCircle,
    className:
      "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-500/25",
    iconColor: "text-emerald-500 dark:text-emerald-400",
  },
  favorite: {
    label: "Coup de cœur",
    icon: Heart,
    className:
      "bg-red-50 text-[#C53D43] border-red-200 hover:bg-red-100 font-semibold dark:bg-[#C53D43]/20 dark:text-[#F48A8F] dark:border-[#E05258]/40 dark:hover:bg-[#C53D43]/30",
    iconColor: "text-[#C53D43] fill-[#C53D43] dark:text-[#F07A7F] dark:fill-[#F07A7F]",
  },
};

export function StatusBadge({
  status,
  className,
  showIcon = true,
}: StatusBadgeProps) {
  const { t } = useTranslation();
  const safeStatus: PoiStatus = status && statusConfig[status] ? status : "to_visit";
  const config = statusConfig[safeStatus];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors select-none whitespace-nowrap",
        config.className,
        className
      )}
    >
      {showIcon && <Icon className={cn("h-3.5 w-3.5", config.iconColor)} />}
      <span>{t(`statuses.${safeStatus}`)}</span>
    </span>
  );
}