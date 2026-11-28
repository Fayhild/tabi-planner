import { CalendarRange, FolderTree, Map, Route } from "lucide-react";
import type {
  BreadcrumbLevel,
  DirectTabLink,
  HeroHierarchyStep,
  TranslateFn,
  WorkspaceCardItem,
} from "./types";

export function getDirectTabs(t: TranslateFn): DirectTabLink[] {
  return [
    { tab: "tree", label: t("landing.shared.tabs.treeShort"), kanji: "樹", icon: FolderTree },
    { tab: "map", label: t("landing.shared.tabs.mapShort"), kanji: "地図", icon: Map },
    { tab: "itinerary", label: t("landing.shared.tabs.itineraryShort"), kanji: "旅程", icon: Route },
  ];
}

export function getHeroHierarchySteps(t: TranslateFn): HeroHierarchyStep[] {
  return [
    { label: t("landing.shared.hierarchy.japan") },
    { label: t("landing.shared.hierarchy.regions") },
    { label: t("landing.shared.hierarchy.prefectures") },
    {
      label: t("landing.shared.hierarchy.cities"),
      detail: t("landing.shared.hierarchy.tokyoDetail"),
      accent: true,
    },
  ];
}

export function getStandardHierarchy(t: TranslateFn): BreadcrumbLevel[] {
  return [
    { label: t("landing.shared.hierarchy.japan"), ja: "日本" },
    { label: t("landing.shared.hierarchy.regions"), ja: "地方" },
    { label: t("landing.shared.hierarchy.prefectures"), ja: "都道府県" },
    { label: t("landing.shared.hierarchy.cities"), ja: "市町村" },
    { label: t("landing.shared.hierarchy.pois"), ja: "名所" },
  ];
}

export function getTokyoHierarchy(t: TranslateFn): BreadcrumbLevel[] {
  return [
    { label: t("landing.shared.hierarchy.japan"), ja: "日本" },
    { label: t("landing.shared.hierarchy.regions"), ja: "地方" },
    { label: t("landing.shared.hierarchy.tokyo"), ja: "東京都", isSpecific: true },
    { label: t("landing.shared.hierarchy.wards"), ja: "特別区", isSpecific: true },
    { label: t("landing.shared.hierarchy.districts"), ja: "町丁", isSpecific: true },
    { label: t("landing.shared.hierarchy.pois"), ja: "名所" },
  ];
}

export function getWorkspaceSpaces(t: TranslateFn): WorkspaceCardItem[] {
  return [
    {
      tab: "tree",
      title: t("landing.shared.tabs.treeFull"),
      kanji: "階層",
      description: t("landing.shared.workspaces.treeDesc"),
      icon: FolderTree,
    },
    {
      tab: "map",
      title: t("landing.shared.tabs.mapFull"),
      kanji: "地図",
      description: t("landing.shared.workspaces.mapDesc"),
      icon: Map,
    },
    {
      tab: "itinerary",
      title: t("landing.shared.tabs.itineraryFull"),
      kanji: "旅程",
      description: t("landing.shared.workspaces.itineraryDesc"),
      icon: CalendarRange,
    },
  ];
}

export const DIRECT_TABS: DirectTabLink[] = [
  { tab: "tree", label: "Explorateur", kanji: "樹", icon: FolderTree },
  { tab: "map", label: "Carte", kanji: "地図", icon: Map },
  { tab: "itinerary", label: "Itinéraire", kanji: "旅程", icon: Route },
];

export const HERO_HIERARCHY_STEPS: HeroHierarchyStep[] = [
  { label: "Japon" },
  { label: "Régions" },
  { label: "Préfectures" },
  { label: "Villes", detail: "Tokyo → Quartiers", accent: true },
];

export const STANDARD_HIERARCHY: BreadcrumbLevel[] = [
  { label: "Japon", ja: "日本" },
  { label: "Régions", ja: "地方" },
  { label: "Préfectures", ja: "都道府県" },
  { label: "Villes", ja: "市町村" },
  { label: "Points d'intérêt", ja: "名所" },
];

export const TOKYO_HIERARCHY: BreadcrumbLevel[] = [
  { label: "Japon", ja: "日本" },
  { label: "Régions", ja: "地方" },
  { label: "Tokyo", ja: "東京都", isSpecific: true },
  { label: "Arrondissements", ja: "特別区", isSpecific: true },
  { label: "Quartiers", ja: "町丁", isSpecific: true },
  { label: "Points d'intérêt", ja: "名所" },
];

export const WORKSPACE_SPACES: WorkspaceCardItem[] = [
  {
    tab: "tree",
    title: "Explorateur",
    kanji: "階層",
    description:
      "Classer et filtrer chaque lieu par région, préfecture, statut et priorité.",
    icon: FolderTree,
  },
  {
    tab: "map",
    title: "Carte interactive",
    kanji: "地図",
    description:
      "Visualiser les quarante-sept préfectures, les vingt-trois arrondissements de Tokyo et vos points d'intérêt.",
    icon: Map,
  },
  {
    tab: "itinerary",
    title: "Itinéraires",
    kanji: "旅程",
    description:
      "Organiser vos journées par glisser-déposer et tracer vos étapes sur la carte.",
    icon: CalendarRange,
  },
];