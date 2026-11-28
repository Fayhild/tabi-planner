"use client";

import React, { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, Layers, Check } from "lucide-react";
import { Region, Prefecture, City, Ward, Poi } from "@/types";
import { EffectiveHiddenSets } from "@/store/useGeoStore";
import {
  getRegionColor,
  getPrefectureColor,
} from "@/config/japanGeoColors";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export interface GeographyLegendProps {
  regions: Region[];
  prefectures: Prefecture[];
  cities: City[];
  wards: Ward[];
  activePois: Poi[];
  hiddenSets: EffectiveHiddenSets;
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string | null) => void;
  onSelectPrefecture: (regionId: string, prefectureId: string) => void;
}

export function GeographyLegend({
  regions,
  prefectures,
  cities,
  wards,
  activePois,
  hiddenSets,
  selectedRegionId,
  onSelectRegion,
  onSelectPrefecture,
}: GeographyLegendProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const { t, getGeoName, locale } = useTranslation();

  const {
    hiddenRegionIds,
    hiddenPrefectureIds,
    hiddenCityIds,
    hiddenWardIds,
  } = hiddenSets;

  // Régions et préfectures non masquées + compteurs actifs
  const legendHierarchy = useMemo(() => {
    const visiblePrefIds = new Set(
      prefectures
        .filter(
          (p) => !hiddenPrefectureIds.has(p.id) && !hiddenRegionIds.has(p.regionId)
        )
        .map((p) => p.id)
    );

    const prefCounts = new Map<string, number>();
    for (const pId of visiblePrefIds) {
      prefCounts.set(pId, 0);
    }

    for (const c of cities) {
      if (!hiddenCityIds.has(c.id) && visiblePrefIds.has(c.prefectureId)) {
        prefCounts.set(c.prefectureId, (prefCounts.get(c.prefectureId) || 0) + 1);
      }
    }
    for (const w of wards) {
      if (!hiddenWardIds.has(w.id) && visiblePrefIds.has(w.prefectureId)) {
        prefCounts.set(w.prefectureId, (prefCounts.get(w.prefectureId) || 0) + 1);
      }
    }
    for (const poi of activePois) {
      if (visiblePrefIds.has(poi.prefectureId)) {
        prefCounts.set(
          poi.prefectureId,
          (prefCounts.get(poi.prefectureId) || 0) + 1
        );
      }
    }

    return regions
      .filter((r) => !hiddenRegionIds.has(r.id))
      .map((region) => {
        const regionPrefs = prefectures
          .filter(
            (p) => p.regionId === region.id && !hiddenPrefectureIds.has(p.id)
          )
          .map((pref) => ({
            pref,
            color: getPrefectureColor(pref.id).color,
            count: prefCounts.get(pref.id) || 0,
          }));

        const totalCount = regionPrefs.reduce((acc, item) => acc + item.count, 0);

        return {
          region,
          color: getRegionColor(region.id).color,
          prefectures: regionPrefs,
          totalCount,
        };
      })
      .filter((item) => item.prefectures.length > 0);
  }, [
    regions,
    prefectures,
    cities,
    wards,
    activePois,
    hiddenRegionIds,
    hiddenPrefectureIds,
    hiddenCityIds,
    hiddenWardIds,
  ]);

  if (legendHierarchy.length === 0) return null;

  const legendTitle =
    legendHierarchy.length === 1
      ? t("map.legendTitleOne", { count: legendHierarchy.length })
      : t("map.legendTitleMany", { count: legendHierarchy.length });

  return (
    <div className="absolute bottom-6 right-4 z-[1000] w-64 sm:w-72 bg-white/95 backdrop-blur-xs rounded-xl shadow-xl border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:shadow-black/50 overflow-hidden text-xs select-none">
      {/* En-tête dépliable */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50/90 hover:bg-slate-100/80 border-b border-slate-200/80 dark:bg-[#141A24]/95 dark:hover:bg-[#1E2736] dark:border-slate-800 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-[#F3EFE6]">
          <Layers className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
          <span>{legendTitle}</span>
        </div>
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-400" />
        ) : (
          <ChevronUp className="h-4 w-4 text-slate-500 dark:text-slate-400" />
        )}
      </button>

      {/* Contenu de la légende */}
      {isExpanded && (
        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {legendHierarchy.map(({ region, color, prefectures: regionPrefs, totalCount }) => {
            const isSelected = selectedRegionId === region.id;
            const regionPrimary = getGeoName(region);
            const regionSecondary =
              locale === "ja" ? (region.nameJa ? region.name : undefined) : region.nameJa;

            return (
              <div
                key={region.id}
                className={cn(
                  "p-2.5 transition-colors",
                  isSelected
                    ? "bg-slate-50/95 dark:bg-[#1E2736]/90"
                    : "hover:bg-slate-50/50 dark:hover:bg-[#1E2736]/50"
                )}
              >
                {/* Ligne Région cliquable */}
                <button
                  type="button"
                  onClick={() =>
                    onSelectRegion(isSelected ? null : region.id)
                  }
                  className="w-full flex items-center justify-between gap-2 text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white dark:border-slate-900 shadow-xs"
                      style={{ backgroundColor: color }}
                    />
                    <span
                      className={cn(
                        "font-bold truncate transition-colors",
                        isSelected
                          ? "text-[#C53D43] dark:text-[#F07A7F]"
                          : "text-slate-800 group-hover:text-[#C53D43] dark:text-[#F3EFE6] dark:group-hover:text-[#F07A7F]"
                      )}
                    >
                      {regionPrimary}
                    </span>
                    {regionSecondary && (
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {regionSecondary}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isSelected && (
                      <Check className="h-3 w-3 text-[#C53D43] dark:text-[#F07A7F]" />
                    )}
                    {totalCount > 0 && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {totalCount}
                      </span>
                    )}
                  </div>
                </button>

                {/* Liste des préfectures de la région avec leurs nuances */}
                <div className="mt-1.5 pl-4 flex flex-wrap gap-1">
                  {regionPrefs.map(({ pref, color: prefColor, count }) => {
                    const prefPrimary = getGeoName(pref);
                    const prefSecondary =
                      locale === "ja" ? (pref.nameJa ? pref.name : undefined) : pref.nameJa;
                    const fullPrefLabel = prefSecondary
                      ? `${prefPrimary} (${prefSecondary})`
                      : prefPrimary;
                    const prefTitle =
                      count === 1
                        ? t("map.legendPrefTitleOne", { name: fullPrefLabel })
                        : t("map.legendPrefTitleMany", { name: fullPrefLabel, count });

                    return (
                      <button
                        key={pref.id}
                        type="button"
                        onClick={() => onSelectPrefecture(region.id, pref.id)}
                        className={cn(
                          "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border transition-all cursor-pointer",
                          isSelected
                            ? "bg-white border-slate-200 text-slate-700 hover:border-slate-400 dark:bg-[#121822] dark:border-slate-700 dark:text-slate-200 dark:hover:border-slate-500"
                            : "bg-slate-50/80 border-transparent text-slate-600 hover:bg-white hover:border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-[#121822] dark:hover:border-slate-700"
                        )}
                        title={prefTitle}
                      >
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: prefColor }}
                        />
                        <span className="truncate max-w-[78px]">{prefPrimary}</span>
                        {count > 0 && (
                          <span className="font-bold text-slate-500 dark:text-slate-400">
                            ·{count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}