import type React from "react";
import type { NavTab } from "@/components/layout/Navigation";
import type { useTranslation } from "@/hooks/useTranslation";

export type TranslateFn = ReturnType<typeof useTranslation>["t"];

export interface LandingPageProps {
  onEnterApp: (targetTab?: NavTab) => void;
}

export type HierarchyMode = "standard" | "tokyo";

export interface BreadcrumbLevel {
  label: string;
  ja: string;
  isSpecific?: boolean;
}

export interface WorkspaceCardItem {
  tab: NavTab;
  title: string;
  kanji: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface DirectTabLink {
  tab: NavTab;
  label: string;
  kanji: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface HeroHierarchyStep {
  label: string;
  detail?: string;
  accent?: boolean;
}