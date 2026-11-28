"use client";

import React, { useState, useMemo, useCallback } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useGeoStore } from "@/store/useGeoStore";
import { Poi, PoiCategory, PoiStatus, PoiPriority } from "@/types";
import { CategoryIcon, CATEGORIES } from "@/components/shared/CategoryIcon";
import { StatusBadge, STATUSES } from "@/components/shared/StatusBadge";
import { PriorityBadge, PRIORITIES } from "@/components/shared/PriorityBadge";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Search,
  Plus,
  Check,
  MapPin,
  Filter,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

interface PoiPickerProps {
  open: boolean;
  onClose: () => void;
  onSelectPoi: (poiId: string) => void;
  existingPoiIds?: string[];
  excludedPoiIds?: string[];
  regionScope?: string[];
}

const isTokyoPoi = (poi: Poi, prefectureName?: string): boolean => {
  if (poi.prefectureId?.toLowerCase().includes("tokyo")) return true;
  if (!prefectureName) return false;
  const normalized = prefectureName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return normalized.includes("tokyo");
};

export function PoiPicker({
  open,
  onClose,
  onSelectPoi,
  excludedPoiIds = [],
  existingPoiIds = [],
  regionScope = [],
}: PoiPickerProps) {
  const { t, getGeoName, getPoiName, getPoiDescription } = useTranslation();

  const pois = useGeoStore((state) => state.pois);
  const regions = useGeoStore((state) => state.regions);
  const prefectures = useGeoStore((state) => state.prefectures);
  const cities = useGeoStore((state) => state.cities);
  const wards = useGeoStore((state) => state.wards);
  const districts = useGeoStore((state) => state.districts);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<PoiCategory | "all">("all");
  const [selectedStatus, setSelectedStatus] = useState<PoiStatus | "all">("all");
  const [selectedPriority, setSelectedPriority] = useState<PoiPriority | "all">("all");
  const [filterByScope, setFilterByScope] = useState<boolean>(regionScope.length > 0);
  const [collapsedRegions, setCollapsedRegions] = useState<Set<string>>(() => new Set());

  const existingSet = useMemo(() => new Set(existingPoiIds), [existingPoiIds]);
  const excludedSet = useMemo(() => new Set(excludedPoiIds), [excludedPoiIds]);

  const scopeRegionNames = useMemo(() => {
    return regionScope
      .map((rId) => {
        const reg = regions.find((r) => r.id === rId);
        return reg ? getGeoName(reg) : undefined;
      })
      .filter(Boolean)
      .join(", ");
  }, [regionScope, regions, getGeoName]);

  const toggleRegion = (regionKey: string) => {
    setCollapsedRegions((prev) => {
      const next = new Set(prev);
      if (next.has(regionKey)) {
        next.delete(regionKey);
      } else {
        next.add(regionKey);
      }
      return next;
    });
  };

  const toggleAllRegions = (collapse: boolean, keys: string[]) => {
    setCollapsedRegions(collapse ? new Set(keys) : new Set());
  };

  const getLocationString = useCallback(
    (poi: Poi) => {
      const prefObj = prefectures.find((p) => p.id === poi.prefectureId);
      const pref = prefObj ? getGeoName(prefObj) : "";
      if (poi.districtId) {
        const distObj = districts.find((d) => d.id === poi.districtId);
        const wardObj = wards.find((w) => w.id === poi.wardId);
        return [
          distObj ? getGeoName(distObj) : undefined,
          wardObj ? getGeoName(wardObj) : undefined,
          pref,
        ]
          .filter(Boolean)
          .join(" · ");
      }
      if (poi.wardId) {
        const wardObj = wards.find((w) => w.id === poi.wardId);
        return [wardObj ? getGeoName(wardObj) : undefined, pref]
          .filter(Boolean)
          .join(" · ");
      }
      if (poi.cityId) {
        const cityObj = cities.find((c) => c.id === poi.cityId);
        return [cityObj ? getGeoName(cityObj) : undefined, pref]
          .filter(Boolean)
          .join(" · ");
      }
      return pref;
    },
    [prefectures, districts, wards, cities, getGeoName]
  );

  const scopedPois = useMemo(() => {
    const q = search.trim().toLowerCase();
    const { hiddenPoiIds } = getEffectiveHiddenSets();

    return pois.filter((poi) => {
      if (hiddenPoiIds.has(poi.id)) return false;
      if (excludedSet.has(poi.id)) return false;
      if (filterByScope && regionScope.length > 0 && !regionScope.includes(poi.regionId)) {
        return false;
      }
      if (q) {
        const prefObj = prefectures.find((p) => p.id === poi.prefectureId);
        const matchName = getPoiName(poi).toLowerCase().includes(q);
        const matchDesc = getPoiDescription(poi).toLowerCase().includes(q);
        const matchCat = poi.category.toLowerCase().includes(q);
        const matchPref =
          prefObj?.name.toLowerCase().includes(q) ||
          prefObj?.nameJa?.toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchCat && !matchPref) return false;
      }
      return true;
    });
  }, [
    pois,
    excludedSet,
    search,
    filterByScope,
    regionScope,
    prefectures,
    getEffectiveHiddenSets,
    getPoiName,
    getPoiDescription,
  ]);

  const categoryCounts = useMemo(() => {
    const base = scopedPois.filter(
      (p) =>
        (selectedStatus === "all" || p.status === selectedStatus) &&
        (selectedPriority === "all" || (p.priority || "medium") === selectedPriority)
    );
    const counts: Record<string, number> = { all: base.length };
    for (const cat of CATEGORIES) {
      counts[cat] = base.filter((p) => p.category === cat).length;
    }
    return counts;
  }, [scopedPois, selectedStatus, selectedPriority]);

  const statusCounts = useMemo(() => {
    const base = scopedPois.filter(
      (p) =>
        (selectedCategory === "all" || p.category === selectedCategory) &&
        (selectedPriority === "all" || (p.priority || "medium") === selectedPriority)
    );
    const counts: Record<string, number> = { all: base.length };
    for (const st of STATUSES) {
      counts[st.value] = base.filter((p) => p.status === st.value).length;
    }
    return counts;
  }, [scopedPois, selectedCategory, selectedPriority]);

  const priorityCounts = useMemo(() => {
    const base = scopedPois.filter(
      (p) =>
        (selectedCategory === "all" || p.category === selectedCategory) &&
        (selectedStatus === "all" || p.status === selectedStatus)
    );
    const counts: Record<string, number> = { all: base.length };
    for (const pr of PRIORITIES) {
      counts[pr.value] = base.filter((p) => (p.priority || "medium") === pr.value).length;
    }
    return counts;
  }, [scopedPois, selectedCategory, selectedStatus]);

  const filteredPois = useMemo(() => {
    return scopedPois.filter((poi) => {
      if (selectedCategory !== "all" && poi.category !== selectedCategory) return false;
      if (selectedStatus !== "all" && poi.status !== selectedStatus) return false;
      if (selectedPriority !== "all" && (poi.priority || "medium") !== selectedPriority) return false;
      return true;
    });
  }, [scopedPois, selectedCategory, selectedStatus, selectedPriority]);

  const poisByRegion = useMemo(() => {
    const regionMap = new Map(
      regions.map((r, index) => [r.id, { name: getGeoName(r), order: index }])
    );
    const prefectureMap = new Map(prefectures.map((p) => [p.id, p.name]));
    const kantoRegion = regions.find((r) =>
      r.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .includes("kanto")
    );

    const groups = new Map<
      string,
      {
        regionKey: string;
        regionLabel: string;
        order: number;
        tokyoPois: Poi[];
        pois: Poi[];
      }
    >();

    for (const poi of filteredPois) {
      const prefName = poi.prefectureId ? prefectureMap.get(poi.prefectureId) : undefined;
      const tokyo = isTokyoPoi(poi, prefName);

      const resolvedRegionId =
        poi.regionId && regionMap.has(poi.regionId)
          ? poi.regionId
          : tokyo && kantoRegion
            ? kantoRegion.id
            : poi.regionId || "other";

      const parentRegion = regionMap.get(resolvedRegionId);
      const regionKey = resolvedRegionId;
      const regionLabel = parentRegion?.name || t("itinerary.otherRegions");
      const order = parentRegion?.order ?? Number.MAX_SAFE_INTEGER;

      let group = groups.get(regionKey);
      if (!group) {
        group = { regionKey, regionLabel, order, tokyoPois: [], pois: [] };
        groups.set(regionKey, group);
      }

      if (tokyo) {
        group.tokyoPois.push(poi);
      } else {
        group.pois.push(poi);
      }
    }

    return Array.from(groups.values()).sort((a, b) => a.order - b.order);
  }, [filteredPois, regions, prefectures, getGeoName, t]);

  const collapsibleKeys = useMemo(() => {
    const keys: string[] = [];
    for (const group of poisByRegion) {
      keys.push(group.regionKey);
      if (group.tokyoPois.length > 0) {
        keys.push(`${group.regionKey}:tokyo`);
      }
    }
    return keys;
  }, [poisByRegion]);

  const allCollapsed =
    collapsibleKeys.length > 0 && collapsibleKeys.every((key) => collapsedRegions.has(key));

  const handleSelect = (poiId: string) => {
    onSelectPoi(poiId);
  };

  const renderPoiCard = (poi: Poi) => {
    const isAlreadyAdded = existingSet.has(poi.id);
    const poiName = getPoiName(poi);
    const poiDescription = getPoiDescription(poi);

    return (
      <div
        key={poi.id}
        className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
          isAlreadyAdded
            ? "bg-slate-50/80 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700"
            : "bg-white border-slate-200 hover:border-[#C53D43]/40 hover:shadow-xs dark:bg-[#1E2736] dark:border-slate-700 dark:hover:border-[#F07A7F]/50"
        }`}
      >
        <div className="flex items-start gap-3 min-w-0 pr-3">
          <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center border border-slate-200 dark:bg-slate-800 dark:border-slate-700">
            {poi.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={poi.imageUrl}
                alt={poiName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = "none";
                }}
              />
            ) : (
              <CategoryIcon category={poi.category} className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="text-sm font-semibold text-slate-800 truncate dark:text-[#F3EFE6]">
                {poiName}
              </h4>
              <StatusBadge status={poi.status} showIcon={false} className="py-0 text-[10px]" />
              <PriorityBadge
                priority={poi.priority}
                showIcon={true}
                className="py-0 text-[10px]"
              />
              {isAlreadyAdded && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/35 dark:border-emerald-800/70 px-1.5 py-0.5 rounded-full">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  {t("itinerary.alreadyInProgram")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 dark:text-slate-400">
              <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                <CategoryIcon category={poi.category} className="h-3 w-3 text-[#C53D43] dark:text-[#F07A7F]" />
                {t(`categories.${poi.category}`)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 truncate text-slate-500 dark:text-slate-400">
                <MapPin className="h-3 w-3 shrink-0" />
                {getLocationString(poi)}
              </span>
            </div>

            {poiDescription && (
              <p className="text-xs text-slate-500 line-clamp-1 mt-1 dark:text-slate-400">
                {poiDescription}
              </p>
            )}
          </div>
        </div>

        <Button
          size="sm"
          variant={isAlreadyAdded ? "secondary" : "default"}
          onClick={() => handleSelect(poi.id)}
          className="shrink-0 h-8 gap-1 text-xs"
        >
          {isAlreadyAdded ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span>{t("itinerary.addAgain")}</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              <span>{t("itinerary.add")}</span>
            </>
          )}
        </Button>
      </div>
    );
  };

  const placesFoundLabel =
    filteredPois.length <= 1
      ? t("itinerary.placesFoundOne", { count: filteredPois.length })
      : t("itinerary.placesFoundMany", { count: filteredPois.length });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("itinerary.pickerTitle")}
      maxWidth="max-w-2xl"
      className="dark:bg-[#18202C] dark:border-slate-700 dark:text-[#F3EFE6]"
    >
      <div className="flex flex-col gap-4">
        {/* Barre de recherche & filtres croisés */}
        <div className="flex flex-col gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <Input
              type="text"
              placeholder={t("itinerary.pickerSearchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 dark:border-slate-700 dark:bg-[#121721] dark:text-[#F3EFE6] dark:placeholder:text-slate-500"
              autoFocus
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <Select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as PoiCategory | "all")}
                className="text-xs h-8 dark:border-slate-700 dark:bg-[#121721] dark:text-slate-200 dark:[color-scheme:dark]"
              >
                <option value="all">
                  {t("itinerary.allCategoriesCount", { count: categoryCounts.all })}
                </option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`categories.${cat}`)} ({categoryCounts[cat] || 0})
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-36">
              <Select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as PoiStatus | "all")}
                className="text-xs h-8 dark:border-slate-700 dark:bg-[#121721] dark:text-slate-200 dark:[color-scheme:dark]"
              >
                <option value="all">
                  {t("itinerary.allStatusesCount", { count: statusCounts.all })}
                </option>
                {STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {t(`statuses.${st.value}`)} ({statusCounts[st.value] || 0})
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-36">
              <Select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as PoiPriority | "all")}
                className="text-xs h-8 dark:border-slate-700 dark:bg-[#121721] dark:text-slate-200 dark:[color-scheme:dark]"
              >
                <option value="all">
                  {t("itinerary.allPrioritiesCount", { count: priorityCounts.all })}
                </option>
                {PRIORITIES.map((pr) => (
                  <option key={pr.value} value={pr.value}>
                    {t(`priorities.${pr.value}`)} ({priorityCounts[pr.value] || 0})
                  </option>
                ))}
              </Select>
            </div>

            {regionScope.length > 0 && (
              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer ml-auto bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-md hover:bg-slate-100 dark:text-slate-300 dark:bg-[#121721] dark:border-slate-700 dark:hover:bg-slate-800">
                <input
                  type="checkbox"
                  checked={filterByScope}
                  onChange={(e) => setFilterByScope(e.target.checked)}
                  className="rounded text-[#C53D43] focus:ring-[#C53D43] dark:accent-[#F07A7F]"
                />
                <span className="truncate max-w-[200px]" title={scopeRegionNames}>
                  {t("itinerary.filterRegionsCount", { regions: scopeRegionNames })}
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Résumé des résultats */}
        <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-2 dark:text-slate-400 dark:border-slate-700">
          <span>
            {placesFoundLabel}
            {poisByRegion.length > 1
              ? ` · ${t("itinerary.regionsCount", { count: poisByRegion.length })}`
              : ""}
          </span>

          {collapsibleKeys.length > 1 ? (
            <button
              type="button"
              onClick={() => toggleAllRegions(!allCollapsed, collapsibleKeys)}
              className="text-[11px] font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer dark:text-slate-400 dark:hover:text-[#F3EFE6]"
            >
              {allCollapsed ? t("itinerary.expandAll") : t("itinerary.collapseAll")}
            </button>
          ) : (
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {t("itinerary.clickToAddToDay")}
            </span>
          )}
        </div>

        {/* Liste des POIs regroupés par région */}
        <div className="max-h-[380px] overflow-y-auto space-y-3 pr-1">
          {filteredPois.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500">
              <Filter className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">{t("itinerary.noMatchingPoiTitle")}</p>
              <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">
                {t("itinerary.noMatchingPoiDesc")}
              </p>
            </div>
          ) : (
            poisByRegion.map((group) => {
              const isCollapsed = collapsedRegions.has(group.regionKey);
              const tokyoSubKey = `${group.regionKey}:tokyo`;
              const isTokyoCollapsed = collapsedRegions.has(tokyoSubKey);
              const totalGroupCount = group.tokyoPois.length + group.pois.length;

              return (
                <section key={group.regionKey} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => toggleRegion(group.regionKey)}
                    aria-expanded={!isCollapsed}
                    className="sticky top-0 z-10 flex w-full items-center justify-between rounded-lg bg-slate-100/95 px-3 py-2 text-left backdrop-blur-xs hover:bg-slate-200/80 dark:bg-[#1E2736]/95 dark:hover:bg-slate-700/80 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      {isCollapsed ? (
                        <ChevronRight className="h-4 w-4 text-slate-500 shrink-0 dark:text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500 shrink-0 dark:text-slate-400" />
                      )}
                      <span className="text-sm font-semibold text-slate-800 dark:text-[#F3EFE6]">
                        {group.regionLabel}
                      </span>
                    </div>

                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-600 border border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                      {totalGroupCount}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="space-y-2.5 pl-1">
                      {group.tokyoPois.length > 0 && (
                        <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-2 dark:border-slate-700 dark:bg-[#121721]/70">
                          <button
                            type="button"
                            onClick={() => toggleRegion(tokyoSubKey)}
                            aria-expanded={!isTokyoCollapsed}
                            className="flex w-full items-center justify-between rounded-md bg-white px-2.5 py-1.5 text-left border border-slate-200/70 hover:bg-slate-100/80 dark:bg-[#1E2736] dark:border-slate-700 dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              {isTokyoCollapsed ? (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0 dark:text-slate-400" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-500 shrink-0 dark:text-slate-400" />
                              )}
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {t("itinerary.tokyoSubgroup")}
                              </span>
                            </div>

                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200/80 dark:bg-slate-700/70 dark:text-slate-300 dark:border-slate-600">
                              {group.tokyoPois.length}
                            </span>
                          </button>

                          {!isTokyoCollapsed && (
                            <div className="space-y-2 pt-0.5">
                              {group.tokyoPois.map((poi) => renderPoiCard(poi))}
                            </div>
                          )}
                        </div>
                      )}

                      {group.pois.length > 0 && (
                        <div className="space-y-2">
                          {group.pois.map((poi) => renderPoiCard(poi))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-700">
          <Button variant="outline" onClick={onClose} size="sm">
            {t("itinerary.close")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}