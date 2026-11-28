"use client";

import * as React from "react";
import { Plus, Building2, MapPin } from "lucide-react";
import { useGeoStore } from "@/store/useGeoStore";
import { TreeNodeData, Poi, City } from "@/types";
import { TreeNode, TreeLocateTarget } from "./TreeNode";
import { SearchBar } from "./SearchBar";
import { Button } from "@/components/ui/button";
import { PoiForm } from "@/components/forms/PoiForm";
import { CityForm } from "@/components/forms/CityForm";
import { useTranslation } from "@/hooks/useTranslation";

export type { TreeLocateTarget };

const TOKYO_PREF_ID = "pref-tokyo";

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

interface TreeViewProps {
  className?: string;
  onSelectPoi?: (poi: Poi) => void;
  onLocateNode?: (target: TreeLocateTarget) => void;
}

export function TreeView({ className, onSelectPoi, onLocateNode }: TreeViewProps) {
  const {
    regions,
    prefectures,
    cities,
    wards,
    districts,
    pois,
    hiddenNodeIds,
    searchQuery,
    categoryFilter,
    statusFilter,
    priorityFilter,
    isLoaded,
    loadAll,
    getEffectiveHiddenSets,
  } = useGeoStore();
  const { t, getPoiName, getPoiDescription } = useTranslation();

  const [poiFormOpen, setPoiFormOpen] = React.useState(false);
  const [editingPoi, setEditingPoi] = React.useState<Poi | null>(null);

  const [cityFormOpen, setCityFormOpen] = React.useState(false);
  const [editingCity, setEditingCity] = React.useState<City | null>(null);

  React.useEffect(() => {
    if (!isLoaded) {
      loadAll();
    }
  }, [isLoaded, loadAll]);

  const handleEditPoi = (poi: Poi) => {
    setEditingPoi(poi);
    setPoiFormOpen(true);
  };

  const handleAddPoi = () => {
    setEditingPoi(null);
    setPoiFormOpen(true);
  };

  const handleEditCity = (cityId: string) => {
    const city = cities.find((c) => c.id === cityId);
    if (city) {
      setEditingCity(city);
      setCityFormOpen(true);
    }
  };

  const handleAddCity = () => {
    setEditingCity(null);
    setCityFormOpen(true);
  };

  const {
    hiddenRegionIds,
    hiddenPrefectureIds,
    hiddenCityIds,
    hiddenWardIds,
    hiddenDistrictIds,
    hiddenPoiIds,
  } = getEffectiveHiddenSets();

  const visiblePoisCount = React.useMemo(() => {
    return pois.filter((p) => !hiddenPoiIds.has(p.id)).length;
  }, [pois, hiddenPoiIds]);

  const visibleCitiesAndWardsCount = React.useMemo(() => {
    const visibleCitiesCount = cities.filter((c) => !hiddenCityIds.has(c.id)).length;
    const visibleWardsCount = wards.filter((w) => !hiddenWardIds.has(w.id)).length;
    return visibleCitiesCount + visibleWardsCount;
  }, [cities, wards, hiddenCityIds, hiddenWardIds]);

  const rawTree = React.useMemo<TreeNodeData[]>(() => {
    if (!regions.length) return [];

    return regions
      .filter((region) => !hiddenRegionIds.has(region.id))
      .map((region) => {
        const prefsInRegion = prefectures.filter(
          (p) => p.regionId === region.id && !hiddenPrefectureIds.has(p.id)
        );

        const prefNodes: TreeNodeData[] = prefsInRegion.map((pref) => {
          if (pref.id === TOKYO_PREF_ID) {
            const tokyoWards = wards.filter(
              (w) => w.prefectureId === TOKYO_PREF_ID && !hiddenWardIds.has(w.id)
            );

            const wardNodes: TreeNodeData[] = tokyoWards.map((ward) => {
              const districtsInWard = districts.filter(
                (d) => d.wardId === ward.id && !hiddenDistrictIds.has(d.id)
              );

              const districtNodes: TreeNodeData[] = districtsInWard.map((district) => {
                const poisInDistrict = pois.filter(
                  (p) => p.districtId === district.id && !hiddenPoiIds.has(p.id)
                );
                const poiNodes: TreeNodeData[] = poisInDistrict.map((poi) => ({
                  id: poi.id,
                  name: getPoiName(poi),
                  type: "poi",
                  poi,
                }));

                return {
                  id: district.id,
                  name: district.name,
                  nameJa: district.nameJa,
                  type: "district",
                  children: poiNodes,
                };
              });

              const poisInWardDirect = pois.filter(
                (p) => p.wardId === ward.id && !p.districtId && !hiddenPoiIds.has(p.id)
              );
              const poiDirectNodes: TreeNodeData[] = poisInWardDirect.map((poi) => ({
                id: poi.id,
                name: getPoiName(poi),
                type: "poi",
                poi,
              }));

              return {
                id: ward.id,
                name: ward.name,
                nameJa: ward.nameJa,
                type: "ward",
                children: [...districtNodes, ...poiDirectNodes],
              };
            });

            const tokyoDirectPois = pois.filter(
              (p) =>
                p.prefectureId === TOKYO_PREF_ID &&
                !p.wardId &&
                !p.districtId &&
                !hiddenPoiIds.has(p.id)
            );
            const tokyoDirectNodes: TreeNodeData[] = tokyoDirectPois.map((poi) => ({
              id: poi.id,
              name: getPoiName(poi),
              type: "poi",
              poi,
            }));

            return {
              id: pref.id,
              name: pref.name,
              nameJa: pref.nameJa,
              type: "prefecture",
              children: [...wardNodes, ...tokyoDirectNodes],
            };
          }

          const citiesInPref = cities.filter(
            (c) => c.prefectureId === pref.id && !hiddenCityIds.has(c.id)
          );

          const cityNodes: TreeNodeData[] = citiesInPref.map((city) => {
            const poisInCity = pois.filter(
              (p) => p.cityId === city.id && !hiddenPoiIds.has(p.id)
            );
            const poiNodes: TreeNodeData[] = poisInCity.map((poi) => ({
              id: poi.id,
              name: getPoiName(poi),
              type: "poi",
              poi,
            }));

            return {
              id: city.id,
              name: city.name,
              nameJa: city.nameJa,
              type: "city",
              children: poiNodes,
            };
          });

          const poisInPrefDirect = pois.filter(
            (p) => p.prefectureId === pref.id && !p.cityId && !hiddenPoiIds.has(p.id)
          );
          const poiDirectNodes: TreeNodeData[] = poisInPrefDirect.map((poi) => ({
            id: poi.id,
            name: getPoiName(poi),
            type: "poi",
            poi,
          }));

          return {
            id: pref.id,
            name: pref.name,
            nameJa: pref.nameJa,
            type: "prefecture",
            children: [...cityNodes, ...poiDirectNodes],
          };
        });

        return {
          id: region.id,
          name: region.name,
          nameJa: region.nameJa,
          type: "region",
          children: prefNodes,
        };
      });
  }, [
    regions,
    prefectures,
    cities,
    wards,
    districts,
    pois,
    hiddenRegionIds,
    hiddenPrefectureIds,
    hiddenCityIds,
    hiddenWardIds,
    hiddenDistrictIds,
    hiddenPoiIds,
    hiddenNodeIds,
    getPoiName,
  ]);

  const filteredTree = React.useMemo<TreeNodeData[]>(() => {
    const q = normalizeText(searchQuery.trim());
    const hasSearch = q.length > 0;
    const hasCategory = categoryFilter !== "all";
    const hasStatus = statusFilter !== "all";
    const hasPriority = priorityFilter !== "all";

    if (!hasSearch && !hasCategory && !hasStatus && !hasPriority) {
      return rawTree;
    }

    function pruneNode(
      node: TreeNodeData,
      ancestorMatchedSearch = false
    ): TreeNodeData | null {
      if (node.type === "poi" && node.poi) {
        const poi = node.poi;
        if (hasCategory && poi.category !== categoryFilter) return null;
        if (hasStatus && poi.status !== statusFilter) return null;
        if (hasPriority && (poi.priority || "medium") !== priorityFilter) return null;
        if (hasSearch && !ancestorMatchedSearch) {
          const localizedName = getPoiName(poi);
          const localizedDesc = getPoiDescription(poi);
          const matchName = normalizeText(localizedName).includes(q);
          const matchDesc = localizedDesc ? normalizeText(localizedDesc).includes(q) : false;
          const matchCat = poi.category ? normalizeText(poi.category).includes(q) : false;
          if (!matchName && !matchDesc && !matchCat) return null;
        }
        return node;
      }

      const selfMatchesSearch =
        hasSearch &&
        (normalizeText(node.name).includes(q) ||
          (Boolean(node.nameJa) && normalizeText(node.nameJa!).includes(q)));

      const effectiveAncestorMatch = ancestorMatchedSearch || selfMatchesSearch;

      const prunedChildren = (node.children || [])
        .map((child) => pruneNode(child, effectiveAncestorMatch))
        .filter((child): child is TreeNodeData => child !== null);

      const hasMatchingChildren = prunedChildren.length > 0;

      if (hasCategory || hasStatus || hasPriority) {
        if (!hasMatchingChildren) return null;
        return { ...node, children: prunedChildren };
      }

      if (hasSearch) {
        if (effectiveAncestorMatch || hasMatchingChildren) {
          return { ...node, children: prunedChildren };
        }
        return null;
      }

      return { ...node, children: prunedChildren };
    }

    return rawTree
      .map((node) => pruneNode(node, false))
      .filter((node): node is TreeNodeData => node !== null);
  }, [
    rawTree,
    searchQuery,
    categoryFilter,
    statusFilter,
    priorityFilter,
    getPoiName,
    getPoiDescription,
  ]);

  return (
    <div className={`flex flex-col h-full bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden transition-colors duration-300 dark:bg-[#18202C] dark:border-slate-800 ${className || ""}`}>
      {/* Top Header & Action Controls */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-[#141A24]/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-bold text-slate-800 dark:text-[#F3EFE6] flex items-center gap-2">
              <span className="w-2 h-4 bg-[#C53D43] dark:bg-[#F07A7F] rounded-full inline-block" />
              {t("tree.title")}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t("tree.statsSubtitle", {
                poisCount: visiblePoisCount,
                areasCount: visibleCitiesAndWardsCount,
              })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={handleAddPoi}
              className="gap-1.5 shadow-sm text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{t("tree.newPoi")}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleAddCity}
              className="gap-1.5 text-xs text-slate-700 hover:text-slate-900 border-slate-300 dark:text-slate-200 dark:hover:text-white dark:border-slate-700 cursor-pointer"
              title={t("tree.addCityTitle")}
            >
              <Building2 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">{t("tree.addCity")}</span>
            </Button>
          </div>
        </div>

        {/* Search & Filters */}
        <SearchBar />
      </div>

      {/* Main Tree Scroll Container */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {!isLoaded ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-sm gap-2">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#C53D43] dark:border-[#F07A7F] border-t-transparent" />
            <span>{t("tree.loadingData")}</span>
          </div>
        ) : filteredTree.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center p-4">
            <div className="p-3 bg-red-50 text-[#C53D43] dark:bg-[#C53D43]/15 dark:text-[#F07A7F] rounded-full mb-2">
              <MapPin className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {t("tree.emptyTitle")}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              {t("tree.emptySubtitle")}
            </p>
          </div>
        ) : (
          filteredTree.map((regionNode) => (
            <TreeNode
              key={regionNode.id}
              node={regionNode}
              depth={0}
              onEditPoi={handleEditPoi}
              onSelectPoi={onSelectPoi}
              onEditCity={handleEditCity}
              onLocateNode={onLocateNode}
            />
          ))
        )}
      </div>

      {/* POI Drawer Form */}
      <PoiForm
        open={poiFormOpen}
        onClose={() => {
          setPoiFormOpen(false);
          setEditingPoi(null);
        }}
        poi={editingPoi}
      />

      {/* City/Ward/District Drawer Form */}
      <CityForm
        open={cityFormOpen}
        onClose={() => {
          setCityFormOpen(false);
          setEditingCity(null);
        }}
        city={editingCity}
      />
    </div>
  );
}