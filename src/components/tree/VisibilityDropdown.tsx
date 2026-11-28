"use client";

import * as React from "react";
import {
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  SlidersHorizontal,
  X,
  Building2,
} from "lucide-react";
import { useGeoStore } from "@/store/useGeoStore";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";

export function VisibilityDropdown() {
  const {
    regions,
    prefectures,
    cities,
    wards,
    districts,
    pois,
    hiddenNodeIds,
    toggleHideNode,
    hideAll,
    unhideAll,
    toggleAllRegions,
    toggleAllPrefectures,
  } = useGeoStore();
  const { t, getGeoName, getPoiName, locale } = useTranslation();

  const [isOpen, setIsOpen] = React.useState(false);
  const [expandedRegionIds, setExpandedRegionIds] = React.useState<Set<string>>(
    () => new Set()
  );
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const hiddenCount = hiddenNodeIds.length;
  const hasHiddenItems = hiddenCount > 0;

  const toggleRegionExpand = (regionId: string) => {
    setExpandedRegionIds((prev) => {
      const next = new Set(prev);
      if (next.has(regionId)) {
        next.delete(regionId);
      } else {
        next.add(regionId);
      }
      return next;
    });
  };

  // Find individually hidden elements (Cities, Wards, Districts, POIs)
  const individuallyHiddenItems = React.useMemo(() => {
    const hiddenSet = new Set(hiddenNodeIds);
    const items: {
      id: string;
      name: string;
      type: "city" | "ward" | "district" | "poi";
      path: string;
    }[] = [];

    // Cities
    for (const city of cities) {
      if (hiddenSet.has(city.id)) {
        const pref = prefectures.find((p) => p.id === city.prefectureId);
        const reg = regions.find((r) => r.id === pref?.regionId);
        const cityName = getGeoName(city);
        items.push({
          id: city.id,
          name: cityName,
          type: "city",
          path: [getGeoName(reg), getGeoName(pref), cityName]
            .filter(Boolean)
            .join(" > "),
        });
      }
    }

    // Tokyo Wards
    for (const ward of wards) {
      if (hiddenSet.has(ward.id)) {
        const pref = prefectures.find((p) => p.id === ward.prefectureId);
        const reg = regions.find((r) => r.id === pref?.regionId);
        const wardName = getGeoName(ward);
        items.push({
          id: ward.id,
          name: wardName,
          type: "ward",
          path: [getGeoName(reg), getGeoName(pref) || "Tokyo", wardName]
            .filter(Boolean)
            .join(" > "),
        });
      }
    }

    // Tokyo Districts
    for (const district of districts) {
      if (hiddenSet.has(district.id)) {
        const ward = wards.find((w) => w.id === district.wardId);
        const pref = prefectures.find((p) => p.id === ward?.prefectureId);
        const reg = regions.find((r) => r.id === pref?.regionId);
        const districtName = getGeoName(district);
        items.push({
          id: district.id,
          name: districtName,
          type: "district",
          path: [
            getGeoName(reg),
            getGeoName(pref) || "Tokyo",
            getGeoName(ward),
            districtName,
          ]
            .filter(Boolean)
            .join(" > "),
        });
      }
    }

    // POIs
    for (const poi of pois) {
      if (hiddenSet.has(poi.id)) {
        const reg = regions.find((r) => r.id === poi.regionId);
        const pref = prefectures.find((p) => p.id === poi.prefectureId);
        let subPath = "";
        if (poi.districtId) {
          const dist = districts.find((d) => d.id === poi.districtId);
          const ward = wards.find((w) => w.id === poi.wardId);
          subPath = [getGeoName(ward), getGeoName(dist)].filter(Boolean).join(" > ");
        } else if (poi.wardId) {
          const ward = wards.find((w) => w.id === poi.wardId);
          subPath = getGeoName(ward);
        } else if (poi.cityId) {
          const city = cities.find((c) => c.id === poi.cityId);
          subPath = getGeoName(city);
        }

        const poiName = getPoiName(poi);
        const fullPath = [getGeoName(reg), getGeoName(pref), subPath, poiName]
          .filter(Boolean)
          .join(" > ");

        items.push({
          id: poi.id,
          name: poiName,
          type: "poi",
          path: fullPath,
        });
      }
    }

    return items;
  }, [
    hiddenNodeIds,
    cities,
    wards,
    districts,
    pois,
    prefectures,
    regions,
    getGeoName,
    getPoiName,
  ]);

  const visibilityButtonText =
    hiddenCount === 0
      ? t("visibility.buttonLabelZero")
      : hiddenCount === 1
      ? t("visibility.buttonLabelOne")
      : t("visibility.buttonLabelMany", { count: hiddenCount });

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Dropdown Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer shadow-2xs ${
          hasHiddenItems
            ? "bg-amber-50/70 border-amber-300/80 text-amber-900 hover:bg-amber-100/70 dark:bg-amber-500/15 dark:border-amber-500/35 dark:text-amber-200 dark:hover:bg-amber-500/25"
            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 dark:bg-[#18202C] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#1E2736] dark:hover:border-slate-600"
        }`}
      >
        <div className="flex items-center gap-2">
          {hasHiddenItems ? (
            <EyeOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          ) : (
            <Eye className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          )}
          <span className="font-semibold">{visibilityButtonText}</span>
          {hasHiddenItems && (
            <span className="inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-200 text-amber-900 dark:bg-amber-500/30 dark:text-amber-200">
              {t("visibility.activeBadge")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 text-slate-400">
          <span className="text-[11px] hidden sm:inline">
            {t("visibility.manageLevels")}
          </span>
          {isOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </div>
      </button>

      {/* Expanded Dropdown Content */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-3.5 space-y-3.5 animate-in fade-in slide-in-from-top-1 max-h-[460px] overflow-y-auto dark:bg-[#18202C] dark:border-slate-700 dark:shadow-black/50">
          {/* Header & Quick Action Buttons */}
          <div className="border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 dark:text-[#F3EFE6] flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
                {t("visibility.quickActionsTitle")}
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
                title={t("common.close")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={hasHiddenItems ? unhideAll : hideAll}
                className={`h-7 text-[11px] px-2 transition-colors ${
                  hasHiddenItems
                    ? "bg-amber-50/80 border-amber-300 text-amber-900 font-semibold hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:bg-amber-500/15 dark:border-amber-500/35 dark:text-amber-200 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-300 dark:hover:border-emerald-500/40"
                    : "text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:text-slate-200 dark:hover:bg-red-500/15 dark:hover:text-red-300 dark:hover:border-red-500/35"
                }`}
              >
                {hasHiddenItems ? t("visibility.unhideAll") : t("visibility.hideAll")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleAllRegions}
                className="h-7 text-[11px] px-2 text-slate-700 dark:text-slate-200"
              >
                {t("visibility.allRegions")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleAllPrefectures}
                className="h-7 text-[11px] px-2 text-slate-700 dark:text-slate-200"
              >
                {t("visibility.allPrefectures")}
              </Button>
            </div>
          </div>

          {/* Section 1: Collapsible Region by Region list with Prefectures */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                {t("visibility.regionsAndPrefsHeading", {
                  regionsCount: regions.length,
                  prefsCount: prefectures.length,
                })}
              </span>
              <span className="text-[10px] text-slate-400">
                {t("visibility.clickRegionHint")}
              </span>
            </div>

            <div className="space-y-1.5 border border-slate-100 rounded-lg p-2 bg-slate-50/50 dark:border-slate-800 dark:bg-[#121822]/80 max-h-56 overflow-y-auto">
              {regions.map((region) => {
                const isRegionHidden = hiddenNodeIds.includes(region.id);
                const regionPrefs = prefectures.filter((p) => p.regionId === region.id);
                const isRegionExpanded = expandedRegionIds.has(region.id);
                const hiddenPrefsCount = regionPrefs.filter((p) =>
                  hiddenNodeIds.includes(p.id)
                ).length;

                const regionPrimary = getGeoName(region);
                const regionSecondary =
                  locale === "ja" ? (region.nameJa ? region.name : undefined) : region.nameJa;

                return (
                  <div
                    key={region.id}
                    className="rounded-md border border-slate-200 bg-white dark:border-slate-700/80 dark:bg-[#18202C] overflow-hidden text-xs"
                  >
                    {/* Region Header Row */}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={isRegionExpanded}
                      onClick={() => toggleRegionExpand(region.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleRegionExpand(region.id);
                        }
                      }}
                      className={`flex items-center justify-between px-2.5 py-1.5 transition-colors cursor-pointer select-none ${
                        isRegionHidden
                          ? "bg-slate-100/90 text-slate-500 hover:bg-slate-200/60 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-800"
                          : "bg-white text-slate-800 font-semibold hover:bg-slate-50 dark:bg-[#18202C] dark:text-[#F3EFE6] dark:hover:bg-[#1E2736]"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isRegionExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="font-bold truncate">{regionPrimary}</span>
                        {regionSecondary && (
                          <span className="text-[10px] text-slate-400 font-normal shrink-0">
                            ({regionSecondary})
                          </span>
                        )}
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-50 text-[#C53D43] dark:bg-[#C53D43]/20 dark:text-[#F48A8F] font-medium shrink-0">
                          {t("visibility.prefsShortCount", { count: regionPrefs.length })}
                        </span>
                        {!isRegionHidden && hiddenPrefsCount > 0 && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 font-medium shrink-0">
                            {hiddenPrefsCount === 1
                              ? t("visibility.hiddenPrefsOne")
                              : t("visibility.hiddenPrefsMany", { count: hiddenPrefsCount })}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleHideNode(region.id);
                        }}
                        className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                          isRegionHidden
                            ? "text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                        }`}
                        title={
                          isRegionHidden
                            ? t("visibility.unhideRegion")
                            : t("visibility.hideRegion")
                        }
                      >
                        {isRegionHidden ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {/* Prefectures Under This Region */}
                    {isRegionExpanded && regionPrefs.length > 0 && (
                      <div className="px-2 py-1.5 border-t border-slate-100 bg-slate-50/30 dark:border-slate-800 dark:bg-[#131924] grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {regionPrefs.map((pref) => {
                          const isPrefExplicitlyHidden = hiddenNodeIds.includes(pref.id);
                          const isInheritedHidden = isRegionHidden;
                          const prefPrimary = getGeoName(pref);
                          const prefSecondary =
                            locale === "ja" ? (pref.nameJa ? pref.name : undefined) : pref.nameJa;

                          return (
                            <div
                              key={pref.id}
                              className={`flex items-center justify-between px-2 py-1 rounded transition-colors ${
                                isInheritedHidden
                                  ? "opacity-50 text-slate-400 bg-slate-100/50 dark:bg-slate-800/40"
                                  : isPrefExplicitlyHidden
                                  ? "bg-red-50/50 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                                  : "hover:bg-slate-100 text-slate-700 dark:hover:bg-slate-800 dark:text-slate-200"
                              }`}
                            >
                              <span className="truncate text-[11px]">
                                {prefPrimary}{" "}
                                {prefSecondary ? (
                                  <span className="text-[10px] text-slate-400">
                                    ({prefSecondary})
                                  </span>
                                ) : null}
                              </span>

                              <button
                                type="button"
                                onClick={() => toggleHideNode(pref.id)}
                                className={`p-0.5 rounded transition-colors cursor-pointer ${
                                  isInheritedHidden
                                    ? "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                    : isPrefExplicitlyHidden
                                    ? "text-red-500 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-500/20"
                                    : "text-slate-500 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700"
                                }`}
                                title={
                                  isInheritedHidden
                                    ? t("visibility.prefHiddenByParent")
                                    : isPrefExplicitlyHidden
                                    ? t("visibility.unhidePrefecture")
                                    : t("visibility.hidePrefecture")
                                }
                              >
                                {isInheritedHidden || isPrefExplicitlyHidden ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Individually Masked Items */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                {t("visibility.individuallyHiddenHeading", {
                  count: individuallyHiddenItems.length,
                })}
              </span>
              {individuallyHiddenItems.length > 0 && (
                <span className="text-[10px] text-slate-400">
                  {t("visibility.clickEyeToRestore")}
                </span>
              )}
            </div>

            {individuallyHiddenItems.length === 0 ? (
              <div className="p-3 text-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-[11px] text-slate-400 dark:border-slate-700 dark:bg-[#121822]/60">
                {t("visibility.noIndividuallyHidden")}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {individuallyHiddenItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700/80 dark:bg-[#141A25] dark:hover:bg-[#1E2736] text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <span
                        className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          item.type === "poi"
                            ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            : item.type === "city"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300"
                            : item.type === "ward"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                            : "bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300"
                        }`}
                      >
                        {item.type === "poi"
                          ? t("visibility.itemTypePoi")
                          : item.type === "city"
                          ? t("tree.nodeTypeCity")
                          : item.type === "ward"
                          ? t("tree.nodeTypeWard")
                          : t("tree.nodeTypeDistrict")}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-[#F3EFE6] truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {item.path}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleHideNode(item.id)}
                      className="p-1 rounded text-red-500 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/15 dark:hover:text-red-300 transition-colors cursor-pointer shrink-0"
                      title={t("visibility.restoreInTree")}
                    >
                      <EyeOff className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}