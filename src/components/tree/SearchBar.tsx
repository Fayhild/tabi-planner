"use client";

import * as React from "react";
import { Search, X, RotateCcw } from "lucide-react";
import { useGeoStore } from "@/store/useGeoStore";
import { PoiCategory, PoiStatus, PoiPriority, Poi } from "@/types";
import { CATEGORIES } from "@/components/shared/CategoryIcon";
import { STATUSES } from "@/components/shared/StatusBadge";
import { PRIORITIES } from "@/components/shared/PriorityBadge";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { VisibilityDropdown } from "./VisibilityDropdown";
import { useTranslation } from "@/hooks/useTranslation";

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const searchQuery = useGeoStore((state) => state.searchQuery);
  const setSearchQuery = useGeoStore((state) => state.setSearchQuery);
  const categoryFilter = useGeoStore((state) => state.categoryFilter);
  const setCategoryFilter = useGeoStore((state) => state.setCategoryFilter);
  const statusFilter = useGeoStore((state) => state.statusFilter);
  const setStatusFilter = useGeoStore((state) => state.setStatusFilter);
  const priorityFilter = useGeoStore((state) => state.priorityFilter);
  const setPriorityFilter = useGeoStore((state) => state.setPriorityFilter);
  const pois = useGeoStore((state) => state.pois);
  const hiddenNodeIds = useGeoStore((state) => state.hiddenNodeIds);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);
  const { t, getPoiName, getPoiDescription } = useTranslation();

  const visiblePois = React.useMemo(() => {
    const { hiddenPoiIds } = getEffectiveHiddenSets();
    return pois.filter((p) => !hiddenPoiIds.has(p.id));
  }, [pois, getEffectiveHiddenSets, hiddenNodeIds]);

  const normalizeText = (text: string) =>
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const matchesSearch = React.useCallback(
    (poi: Poi, normalizedQuery: string) => {
      if (!normalizedQuery) return true;
      const localizedName = getPoiName(poi);
      const localizedDesc = getPoiDescription(poi);
      return (
        normalizeText(localizedName).includes(normalizedQuery) ||
        (localizedDesc ? normalizeText(localizedDesc).includes(normalizedQuery) : false) ||
        (poi.category ? normalizeText(poi.category).includes(normalizedQuery) : false)
      );
    },
    [getPoiName, getPoiDescription]
  );

  // Compteurs croisés : Catégorie
  const categoryCounts = React.useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const base = visiblePois.filter(
      (p) =>
        matchesSearch(p, q) &&
        (statusFilter === "all" || p.status === statusFilter) &&
        (priorityFilter === "all" || (p.priority || "medium") === priorityFilter)
    );

    const counts: Record<string, number> = { all: base.length };
    for (const cat of CATEGORIES) {
      counts[cat] = base.filter((p) => p.category === cat).length;
    }
    return counts;
  }, [visiblePois, searchQuery, statusFilter, priorityFilter, matchesSearch]);

  // Compteurs croisés : Statut
  const statusCounts = React.useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const base = visiblePois.filter(
      (p) =>
        matchesSearch(p, q) &&
        (categoryFilter === "all" || p.category === categoryFilter) &&
        (priorityFilter === "all" || (p.priority || "medium") === priorityFilter)
    );

    const counts: Record<string, number> = { all: base.length };
    for (const st of STATUSES) {
      counts[st.value] = base.filter((p) => p.status === st.value).length;
    }
    return counts;
  }, [visiblePois, searchQuery, categoryFilter, priorityFilter, matchesSearch]);

  // Compteurs croisés : Priorité
  const priorityCounts = React.useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    const base = visiblePois.filter(
      (p) =>
        matchesSearch(p, q) &&
        (categoryFilter === "all" || p.category === categoryFilter) &&
        (statusFilter === "all" || p.status === statusFilter)
    );

    const counts: Record<string, number> = { all: base.length };
    for (const pr of PRIORITIES) {
      counts[pr.value] = base.filter((p) => (p.priority || "medium") === pr.value).length;
    }
    return counts;
  }, [visiblePois, searchQuery, categoryFilter, statusFilter, matchesSearch]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    priorityFilter !== "all";

  const handleReset = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  return (
    <div className={`space-y-2.5 ${className || ""}`}>
      {/* Champ de recherche */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("tree.searchPlaceholder")}
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C53D43] focus:border-transparent transition-all shadow-xs dark:border-slate-600/80 dark:bg-[#121822] dark:text-[#F3EFE6] dark:placeholder:text-slate-500 dark:focus:ring-[#F07A7F]"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
            aria-label={t("tree.clearSearch")}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Sélecteurs de filtres croisés */}
      <div className="flex flex-wrap items-center gap-2">
        {/* 1. Catégorie */}
        <div className="flex-1 min-w-[130px]">
          <Select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as PoiCategory | "all")
            }
            className="h-8 text-xs py-0"
          >
            <option value="all">
              {t("tree.allCategories", { count: categoryCounts.all })}
            </option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t(`categories.${cat}`)} ({categoryCounts[cat] || 0})
              </option>
            ))}
          </Select>
        </div>

        {/* 2. Statut */}
        <div className="flex-1 min-w-[120px]">
          <Select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as PoiStatus | "all")
            }
            className="h-8 text-xs py-0"
          >
            <option value="all">
              {t("tree.allStatuses", { count: statusCounts.all })}
            </option>
            {STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {t(`statuses.${st.value}`)} ({statusCounts[st.value] || 0})
              </option>
            ))}
          </Select>
        </div>

        {/* 3. Priorité */}
        <div className="flex-1 min-w-[120px]">
          <Select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as PoiPriority | "all")
            }
            className="h-8 text-xs py-0"
          >
            <option value="all">
              {t("tree.allPriorities", { count: priorityCounts.all })}
            </option>
            {PRIORITIES.map((pr) => (
              <option key={pr.value} value={pr.value}>
                {t(`priorities.${pr.value}`)} ({priorityCounts[pr.value] || 0})
              </option>
            ))}
          </Select>
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-8 px-2 text-xs text-slate-500 hover:text-[#C53D43] hover:bg-red-50 dark:text-slate-400 dark:hover:text-[#F07A7F] dark:hover:bg-[#C53D43]/15 gap-1 shrink-0"
            title={t("tree.resetFiltersTitle")}
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">{t("tree.resetFilters")}</span>
          </Button>
        )}
      </div>

      <VisibilityDropdown />
    </div>
  );
}