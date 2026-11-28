import type React from "react";
import { CalendarRange, FolderTree, Map as MapIcon } from "lucide-react";
import type { NavTab } from "@/components/layout/Navigation";
import type { TranslateFn } from "../shared/types";

export interface QuickTabLink {
  tab: NavTab;
  label: string;
  kanji: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function getVariant1DirectTabs(t: TranslateFn): QuickTabLink[] {
  return [
    { tab: "tree", label: t("landing.shared.tabs.treeFull"), kanji: "階層", icon: FolderTree },
    { tab: "map", label: t("landing.shared.tabs.mapFull"), kanji: "地図", icon: MapIcon },
    { tab: "itinerary", label: t("landing.shared.tabs.itineraryFull"), kanji: "旅程", icon: CalendarRange },
  ];
}

export interface GranularityLevel {
  id: string;
  step: string;
  label: string;
  jpLabel: string;
  summary: string;
  example: string;
  targetTab: NavTab;
}

export function getGranularityLevels(t: TranslateFn): GranularityLevel[] {
  return [
    {
      id: "japan",
      step: "01",
      label: t("landing.variant1.levels.japan.label"),
      jpLabel: "日本",
      summary: t("landing.variant1.levels.japan.summary"),
      example: t("landing.variant1.levels.japan.example"),
      targetTab: "tree",
    },
    {
      id: "regions",
      step: "02",
      label: t("landing.variant1.levels.regions.label"),
      jpLabel: "地方",
      summary: t("landing.variant1.levels.regions.summary"),
      example: t("landing.variant1.levels.regions.example"),
      targetTab: "map",
    },
    {
      id: "prefectures",
      step: "03",
      label: t("landing.variant1.levels.prefectures.label"),
      jpLabel: "都道府県",
      summary: t("landing.variant1.levels.prefectures.summary"),
      example: t("landing.variant1.levels.prefectures.example"),
      targetTab: "map",
    },
    {
      id: "cities",
      step: "04",
      label: t("landing.variant1.levels.cities.label"),
      jpLabel: "市町村",
      summary: t("landing.variant1.levels.cities.summary"),
      example: t("landing.variant1.levels.cities.example"),
      targetTab: "tree",
    },
    {
      id: "tokyo",
      step: "05",
      label: t("landing.variant1.levels.tokyo.label"),
      jpLabel: "特別区 · 町",
      summary: t("landing.variant1.levels.tokyo.summary"),
      example: t("landing.variant1.levels.tokyo.example"),
      targetTab: "tree",
    },
    {
      id: "poi",
      step: "06",
      label: t("landing.variant1.levels.poi.label"),
      jpLabel: "目的地",
      summary: t("landing.variant1.levels.poi.summary"),
      example: t("landing.variant1.levels.poi.example"),
      targetTab: "itinerary",
    },
  ];
}

export interface Variant1WorkspaceItem {
  index: string;
  tab: NavTab;
  title: string;
  jp: string;
  description: string;
  actionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function getVariant1Workspaces(t: TranslateFn): Variant1WorkspaceItem[] {
  return [
    {
      index: "I",
      tab: "tree",
      title: t("landing.shared.tabs.treeFull"),
      jp: "階層",
      description: t("landing.variant1.workspaces.treeDesc"),
      actionLabel: t("landing.variant1.workspaces.treeAction"),
      icon: FolderTree,
    },
    {
      index: "II",
      tab: "map",
      title: t("landing.shared.tabs.mapFull"),
      jp: "地図",
      description: t("landing.variant1.workspaces.mapDesc"),
      actionLabel: t("landing.variant1.workspaces.mapAction"),
      icon: MapIcon,
    },
    {
      index: "III",
      tab: "itinerary",
      title: t("landing.shared.tabs.itineraryFull"),
      jp: "旅程",
      description: t("landing.variant1.workspaces.itineraryDesc"),
      actionLabel: t("landing.variant1.workspaces.itineraryAction"),
      icon: CalendarRange,
    },
  ];
}