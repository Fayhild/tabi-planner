"use client";

import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import type { TreeLocateTarget } from "@/components/tree/TreeNode";
import {
  MapContainer as LeafletMapContainer,
  TileLayer,
  Marker,
  Popup,
  ZoomControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useGeoStore } from "@/store/useGeoStore";
import { Poi, PoiCategory, PoiStatus } from "@/types";
import { STATUSES } from "@/components/shared/StatusBadge";
import { PriorityIcon, PRIORITIES } from "@/components/shared/PriorityBadge";
import {
  CategoryIcon,
  CATEGORIES,
} from "@/components/shared/CategoryIcon";
import { PoiForm } from "@/components/forms/PoiForm";
import {
  GeographyOverlay,
  BaseMapLayer,
  GeoZoomTarget,
} from "@/components/map/GeographyOverlay";
import { GeographyLegend } from "@/components/map/GeographyLegend";
import { PoiPopupContent } from "@/components/map/PoiPopupContent";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import {
  Filter,
  Search,
  Tags,
  Globe2,
  Layers,
  Map as MapIcon,
  Satellite,
} from "lucide-react";

export type MapDisplayMode = "category" | "geography";
export type { BaseMapLayer };

const TOKYO_PREF_ID = "pref-tokyo";

const JAPAN_BOUNDS: L.LatLngBoundsExpression = [
  [-5.0, 75.0],
  [70.0, 205.0],
];

if (typeof window !== "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

const categoryMarkerColors: Record<PoiCategory, string> = {
  temple: "#C53D43",
  restaurant: "#F59E0B",
  park: "#22C55E",
  shopping: "#8B5CF6",
  museum: "#3B82F6",
  onsen: "#06B6D4",
  viewpoint: "#EC4899",
  other: "#6B7280",
};

const categoryMarkerEmojis: Record<PoiCategory, string> = {
  temple: "⛩️",
  restaurant: "🍜",
  park: "🌲",
  shopping: "🛍️",
  museum: "🏛️",
  onsen: "♨️",
  viewpoint: "📷",
  other: "📍",
};

const iconCache = new Map<PoiCategory, L.DivIcon>();

function getCategoryIcon(category: PoiCategory): L.DivIcon {
  const cached = iconCache.get(category);
  if (cached) return cached;

  const color = categoryMarkerColors[category] || categoryMarkerColors.other;
  const emoji = categoryMarkerEmojis[category] || "📍";

  const icon = L.divIcon({
    className: "custom-map-marker-wrapper",
    html: `
      <div style="
        position: relative;
        width: 32px;
        height: 32px;
        background-color: ${color};
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
        border: 2px solid #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      ">
        <span style="
          transform: rotate(45deg);
          font-size: 14px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        ">${emoji}</span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });

  iconCache.set(category, icon);
  return icon;
}

interface GeoBreadcrumbItem {
  key: string;
  label: string;
  onClick?: () => void;
}

export interface MapContainerProps {
  locateTarget?: (TreeLocateTarget & { ts: number }) | null;
  onLocateTargetHandled?: () => void;
}

function MapThemeSync({
  isNightMode,
  baseLayer,
}: {
  isNightMode: boolean;
  baseLayer: BaseMapLayer;
}) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    container.classList.toggle(
      "dark-osm-tiles",
      isNightMode && baseLayer === "osm"
    );
  }, [map, isNightMode, baseLayer]);

  return null;
}

export default function MapContainer({
  locateTarget,
  onLocateTargetHandled,
}: MapContainerProps) {
  const pois = useGeoStore((state) => state.pois);
  const regions = useGeoStore((state) => state.regions);
  const prefectures = useGeoStore((state) => state.prefectures);
  const cities = useGeoStore((state) => state.cities);
  const wards = useGeoStore((state) => state.wards);
  const districts = useGeoStore((state) => state.districts);
  const hiddenNodeIds = useGeoStore((state) => state.hiddenNodeIds);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);

  const searchQuery = useGeoStore((state) => state.mapSearchQuery);
  const setSearchQuery = useGeoStore((state) => state.setMapSearchQuery);
  const categoryFilter = useGeoStore((state) => state.categoryFilter);
  const setCategoryFilter = useGeoStore((state) => state.setCategoryFilter);
  const statusFilter = useGeoStore((state) => state.statusFilter);
  const setStatusFilter = useGeoStore((state) => state.setStatusFilter);
  const priorityFilter = useGeoStore((state) => state.priorityFilter);
  const setPriorityFilter = useGeoStore((state) => state.setPriorityFilter);

  const { t, getGeoName, getPoiName, getPoiDescription } = useTranslation();

  const [selectedPoiForEdit, setSelectedPoiForEdit] = useState<Poi | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  const [baseLayer, setBaseLayer] = useState<BaseMapLayer>("osm");
  const isNightMode = useThemeStore((state) => state.isNightMode);

  const [mapMode, setMapMode] = useState<MapDisplayMode>("category");
  const [selectedGeoRegionId, setSelectedGeoRegionId] = useState<string | null>(null);
  const [focusedPrefectureId, setFocusedPrefectureId] = useState<string | null>(null);
  const [selectedGeoPrefectureId, setSelectedGeoPrefectureId] = useState<string | null>(null);
  const [selectedGeoCityId, setSelectedGeoCityId] = useState<string | null>(null);
  const [selectedGeoWardId, setSelectedGeoWardId] = useState<string | null>(null);
  const [selectedGeoDistrictId, setSelectedGeoDistrictId] = useState<string | null>(null);
  const [geoZoomTarget, setGeoZoomTarget] = useState<GeoZoomTarget | null>(null);

  const [selectedPoi, setSelectedPoi] = useState<Poi | null>(null);

  const poiMarkerRefs = useRef<Record<string, L.Marker | null>>({});
  const pendingPopupPoiIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!locateTarget) return;

    setMapMode("geography");
    setBaseLayer("vector");
    setSearchQuery("");

    if (locateTarget.type === "region") {
      pendingPopupPoiIdRef.current = null;
      setSelectedPoi(null);
      setSelectedGeoRegionId(locateTarget.id);
      setSelectedGeoPrefectureId(null);
      setSelectedGeoCityId(null);
      setSelectedGeoWardId(null);
      setSelectedGeoDistrictId(null);
      setGeoZoomTarget({
        type: "region",
        regionId: locateTarget.id,
        ts: locateTarget.ts,
      });
    } else if (locateTarget.type === "prefecture") {
      pendingPopupPoiIdRef.current = null;
      const pref = prefectures.find((p) => p.id === locateTarget.id);
      setSelectedPoi(null);
      setSelectedGeoRegionId(pref?.regionId || null);
      setSelectedGeoPrefectureId(locateTarget.id);
      setSelectedGeoCityId(null);
      setSelectedGeoWardId(null);
      setSelectedGeoDistrictId(null);
      setGeoZoomTarget({
        type: "prefecture",
        prefectureId: locateTarget.id,
        ts: locateTarget.ts,
      });
    } else if (locateTarget.type === "city") {
      pendingPopupPoiIdRef.current = null;
      const city = cities.find((c) => c.id === locateTarget.id);
      const pref = prefectures.find((p) => p.id === city?.prefectureId);
      setSelectedPoi(null);
      setSelectedGeoRegionId(pref?.regionId || null);
      setSelectedGeoPrefectureId(city?.prefectureId || null);
      setSelectedGeoCityId(locateTarget.id);
      setSelectedGeoWardId(null);
      setSelectedGeoDistrictId(null);
      setGeoZoomTarget({
        type: "city",
        cityId: locateTarget.id,
        ts: locateTarget.ts,
      });
    } else if (locateTarget.type === "ward") {
      pendingPopupPoiIdRef.current = null;
      const ward = wards.find((w) => w.id === locateTarget.id);
      const prefId = ward?.prefectureId || TOKYO_PREF_ID;
      const pref = prefectures.find((p) => p.id === prefId);
      setSelectedPoi(null);
      setSelectedGeoRegionId(pref?.regionId || "region-kanto");
      setSelectedGeoPrefectureId(prefId);
      setSelectedGeoCityId(null);
      setSelectedGeoWardId(locateTarget.id);
      setSelectedGeoDistrictId(null);
      setGeoZoomTarget({
        type: "ward",
        wardId: locateTarget.id,
        ts: locateTarget.ts,
      });
    } else if (locateTarget.type === "district") {
      pendingPopupPoiIdRef.current = null;
      const district = districts.find((d) => d.id === locateTarget.id);
      const ward = wards.find((w) => w.id === district?.wardId);
      const prefId = ward?.prefectureId || TOKYO_PREF_ID;
      const pref = prefectures.find((p) => p.id === prefId);
      setSelectedPoi(null);
      setSelectedGeoRegionId(pref?.regionId || "region-kanto");
      setSelectedGeoPrefectureId(prefId);
      setSelectedGeoCityId(null);
      setSelectedGeoWardId(district?.wardId || null);
      setSelectedGeoDistrictId(locateTarget.id);
      setGeoZoomTarget({
        type: "district",
        districtId: locateTarget.id,
        wardId: district?.wardId,
        ts: locateTarget.ts,
      });
    } else if (locateTarget.type === "poi") {
      const poi = locateTarget.poi;
      const isTokyo =
        poi.prefectureId === TOKYO_PREF_ID ||
        Boolean(poi.prefectureId?.toLowerCase().includes("tokyo"));

      pendingPopupPoiIdRef.current = poi.id;
      setSelectedGeoRegionId(poi.regionId);
      setSelectedGeoPrefectureId(poi.prefectureId);
      setSelectedGeoCityId(!isTokyo ? poi.cityId || null : null);
      setSelectedGeoWardId(isTokyo ? poi.wardId || null : null);
      setSelectedGeoDistrictId(isTokyo ? poi.districtId || null : null);
      setSelectedPoi(poi);
      setGeoZoomTarget({
        type: "poi",
        poiId: poi.id,
        latitude: poi.latitude,
        longitude: poi.longitude,
        ts: locateTarget.ts,
      });
    }

    onLocateTargetHandled?.();
  }, [
    locateTarget,
    prefectures,
    cities,
    wards,
    districts,
    setSearchQuery,
    onLocateTargetHandled,
  ]);

  const handleSelectGeoRegion = useCallback((regionId: string | null) => {
    setSelectedPoi(null);
    setSelectedGeoRegionId(regionId);
    setSelectedGeoPrefectureId(null);
    setSelectedGeoCityId(null);
    setSelectedGeoWardId(null);
    setSelectedGeoDistrictId(null);
  }, []);

  const hiddenSets = useMemo(() => {
    return getEffectiveHiddenSets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getEffectiveHiddenSets, hiddenNodeIds, regions, prefectures, cities, wards, districts, pois]);

  const visiblePois = useMemo(() => {
    const { hiddenPoiIds } = hiddenSets;
    return pois.filter((p) => !hiddenPoiIds.has(p.id));
  }, [pois, hiddenSets]);

  const normalizeText = useCallback(
    (text: string) =>
      text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, ""),
    []
  );

  const matchesSearch = useCallback(
    (p: Poi, normalizedQuery: string) => {
      if (!normalizedQuery) return true;
      const region = regions.find((r) => r.id === p.regionId);
      const pref = prefectures.find((pr) => pr.id === p.prefectureId);
      const city = p.cityId ? cities.find((c) => c.id === p.cityId) : undefined;
      const ward = p.wardId ? wards.find((w) => w.id === p.wardId) : undefined;
      const district = p.districtId
        ? districts.find((d) => d.id === p.districtId)
        : undefined;

      const localizedName = getPoiName(p);
      const localizedDesc = getPoiDescription(p);

      return (
        normalizeText(localizedName).includes(normalizedQuery) ||
        (localizedDesc ? normalizeText(localizedDesc).includes(normalizedQuery) : false) ||
        (p.category ? normalizeText(p.category).includes(normalizedQuery) : false) ||
        (region ? normalizeText(getGeoName(region)).includes(normalizedQuery) : false) ||
        (pref ? normalizeText(getGeoName(pref)).includes(normalizedQuery) : false) ||
        (city ? normalizeText(getGeoName(city)).includes(normalizedQuery) : false) ||
        (ward ? normalizeText(getGeoName(ward)).includes(normalizedQuery) : false) ||
        (district ? normalizeText(getGeoName(district)).includes(normalizedQuery) : false)
      );
    },
    [
      regions,
      prefectures,
      cities,
      wards,
      districts,
      normalizeText,
      getGeoName,
      getPoiName,
      getPoiDescription,
    ]
  );

  const statusCounts = useMemo(() => {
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
  }, [visiblePois, searchQuery, categoryFilter, priorityFilter, normalizeText, matchesSearch]);

  const priorityCounts = useMemo(() => {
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
  }, [visiblePois, searchQuery, categoryFilter, statusFilter, normalizeText, matchesSearch]);

  const categoryCounts = useMemo(() => {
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
  }, [visiblePois, searchQuery, statusFilter, priorityFilter, normalizeText, matchesSearch]);

  const filteredPois = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    return visiblePois.filter(
      (p) =>
        matchesSearch(p, q) &&
        (categoryFilter === "all" || p.category === categoryFilter) &&
        (statusFilter === "all" || p.status === statusFilter) &&
        (priorityFilter === "all" || (p.priority || "medium") === priorityFilter)
    );
  }, [
    visiblePois,
    searchQuery,
    categoryFilter,
    statusFilter,
    priorityFilter,
    normalizeText,
    matchesSearch,
  ]);

  const displayedPois = useMemo(() => {
    if (mapMode !== "geography") return filteredPois;
    if (!selectedGeoRegionId) return [];

    return filteredPois.filter((poi) => {
      if (poi.regionId !== selectedGeoRegionId) return false;
      if (selectedGeoPrefectureId && poi.prefectureId !== selectedGeoPrefectureId) {
        return false;
      }
      if (selectedGeoCityId && poi.cityId !== selectedGeoCityId) {
        return false;
      }
      if (selectedGeoWardId && poi.wardId !== selectedGeoWardId) {
        return false;
      }
      if (selectedGeoDistrictId && poi.districtId !== selectedGeoDistrictId) {
        return false;
      }
      return true;
    });
  }, [
    mapMode,
    selectedGeoRegionId,
    selectedGeoPrefectureId,
    selectedGeoCityId,
    selectedGeoWardId,
    selectedGeoDistrictId,
    filteredPois,
  ]);

  useEffect(() => {
    const targetPoiId = pendingPopupPoiIdRef.current;
    if (!targetPoiId || mapMode !== "geography") return;

    let cancelled = false;
    let attempts = 0;

    const tryOpenPopup = () => {
      if (cancelled) return;
      const marker = poiMarkerRefs.current[targetPoiId];
      if (marker && marker.getPopup()) {
        marker.openPopup();
        pendingPopupPoiIdRef.current = null;
        return;
      }
      if (attempts < 10) {
        attempts += 1;
        setTimeout(tryOpenPopup, 60);
      }
    };

    const timer = setTimeout(tryOpenPopup, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mapMode, displayedPois, selectedPoi]);

  const handleEditClick = (poi: Poi) => {
    setSelectedPoiForEdit(poi);
    setIsEditOpen(true);
  };

  const handleSelectPrefectureFromLegend = useCallback(
    (regionId: string, prefectureId: string) => {
      setSelectedPoi(null);
      setSelectedGeoRegionId(regionId);
      setSelectedGeoPrefectureId(prefectureId);
      setSelectedGeoCityId(null);
      setSelectedGeoWardId(null);
      setSelectedGeoDistrictId(null);
      setFocusedPrefectureId(prefectureId);
    },
    []
  );

  const handleFocusPrefectureHandled = useCallback(() => {
    setFocusedPrefectureId(null);
  }, []);

  const handleZoomTargetHandled = useCallback(() => {
    setGeoZoomTarget(null);
  }, []);

  const categoryHierarchySegments = useMemo(() => {
    if (!selectedPoi) return [];

    const region = regions.find((r) => r.id === selectedPoi.regionId);
    const pref = prefectures.find((p) => p.id === selectedPoi.prefectureId);
    const city = selectedPoi.cityId
      ? cities.find((c) => c.id === selectedPoi.cityId)
      : undefined;
    const ward = selectedPoi.wardId
      ? wards.find((w) => w.id === selectedPoi.wardId)
      : undefined;
    const district = selectedPoi.districtId
      ? districts.find((d) => d.id === selectedPoi.districtId)
      : undefined;

    return [
      getGeoName(region),
      getGeoName(pref),
      getGeoName(city),
      getGeoName(ward),
      getGeoName(district),
      getPoiName(selectedPoi),
    ].filter((item): item is string => Boolean(item));
  }, [selectedPoi, regions, prefectures, cities, wards, districts, getGeoName, getPoiName]);

  const geoBreadcrumbItems = useMemo<GeoBreadcrumbItem[]>(() => {
    const effectivePrefId = selectedPoi?.prefectureId || selectedGeoPrefectureId;
    const effectiveRegionId =
      selectedPoi?.regionId ||
      selectedGeoRegionId ||
      (effectivePrefId
        ? prefectures.find((p) => p.id === effectivePrefId)?.regionId
        : null);

    if (!effectiveRegionId) return [];

    const items: GeoBreadcrumbItem[] = [
      {
        key: "all-regions",
        label: t("map.allRegions"),
        onClick: () => {
          setSelectedPoi(null);
          setSelectedGeoRegionId(null);
          setSelectedGeoPrefectureId(null);
          setSelectedGeoCityId(null);
          setSelectedGeoWardId(null);
          setSelectedGeoDistrictId(null);
          setGeoZoomTarget({ type: "all", ts: Date.now() });
        },
      },
    ];

    const isTokyo =
      effectivePrefId === TOKYO_PREF_ID ||
      Boolean(effectivePrefId?.toLowerCase().includes("tokyo"));

    const effectiveCityId = !isTokyo
      ? selectedPoi?.cityId || selectedGeoCityId
      : null;
    const effectiveWardId = isTokyo
      ? selectedPoi?.wardId || selectedGeoWardId
      : null;
    const effectiveDistrictId = isTokyo
      ? selectedPoi?.districtId || selectedGeoDistrictId
      : null;

    const region = regions.find((r) => r.id === effectiveRegionId);
    if (region) {
      items.push({
        key: `region-${region.id}`,
        label: getGeoName(region),
        onClick: () => {
          setSelectedPoi(null);
          setSelectedGeoRegionId(region.id);
          setSelectedGeoPrefectureId(null);
          setSelectedGeoCityId(null);
          setSelectedGeoWardId(null);
          setSelectedGeoDistrictId(null);
          setGeoZoomTarget({
            type: "region",
            regionId: region.id,
            ts: Date.now(),
          });
        },
      });
    }

    if (effectivePrefId) {
      const pref = prefectures.find((p) => p.id === effectivePrefId);
      if (pref) {
        items.push({
          key: `pref-${pref.id}`,
          label: getGeoName(pref),
          onClick: () => {
            setSelectedPoi(null);
            setSelectedGeoRegionId(pref.regionId);
            setSelectedGeoPrefectureId(pref.id);
            setSelectedGeoCityId(null);
            setSelectedGeoWardId(null);
            setSelectedGeoDistrictId(null);
            setGeoZoomTarget({
              type: "prefecture",
              prefectureId: pref.id,
              ts: Date.now(),
            });
          },
        });
      }
    }

    if (effectiveCityId) {
      const city = cities.find((c) => c.id === effectiveCityId);
      if (city) {
        const parentPref = prefectures.find((p) => p.id === city.prefectureId);
        items.push({
          key: `city-${city.id}`,
          label: getGeoName(city),
          onClick: () => {
            setSelectedPoi(null);
            if (parentPref) {
              setSelectedGeoRegionId(parentPref.regionId);
              setSelectedGeoPrefectureId(parentPref.id);
            }
            setSelectedGeoCityId(city.id);
            setSelectedGeoWardId(null);
            setSelectedGeoDistrictId(null);
            setGeoZoomTarget({
              type: "city",
              cityId: city.id,
              ts: Date.now(),
            });
          },
        });
      }
    }

    if (effectiveWardId) {
      const ward = wards.find((w) => w.id === effectiveWardId);
      if (ward) {
        items.push({
          key: `ward-${ward.id}`,
          label: getGeoName(ward),
          onClick: () => {
            setSelectedPoi(null);
            setSelectedGeoRegionId(effectiveRegionId || "region-kanto");
            setSelectedGeoPrefectureId(ward.prefectureId);
            setSelectedGeoCityId(null);
            setSelectedGeoWardId(ward.id);
            setSelectedGeoDistrictId(null);
            setGeoZoomTarget({
              type: "ward",
              wardId: ward.id,
              ts: Date.now(),
            });
          },
        });
      }
    }

    if (effectiveDistrictId) {
      const district = districts.find((d) => d.id === effectiveDistrictId);
      if (district) {
        items.push({
          key: `district-${district.id}`,
          label: getGeoName(district),
          onClick: () => {
            setSelectedPoi(null);
            setSelectedGeoRegionId(effectiveRegionId || "region-kanto");
            setSelectedGeoPrefectureId(effectivePrefId || TOKYO_PREF_ID);
            setSelectedGeoCityId(null);
            setSelectedGeoWardId(district.wardId);
            setSelectedGeoDistrictId(district.id);
            setGeoZoomTarget({
              type: "district",
              districtId: district.id,
              wardId: district.wardId,
              ts: Date.now(),
            });
          },
        });
      }
    }

    if (selectedPoi) {
      items.push({
        key: `poi-${selectedPoi.id}`,
        label: getPoiName(selectedPoi),
      });
    }

    return items;
  }, [
    selectedPoi,
    selectedGeoRegionId,
    selectedGeoPrefectureId,
    selectedGeoCityId,
    selectedGeoWardId,
    selectedGeoDistrictId,
    regions,
    prefectures,
    cities,
    wards,
    districts,
    getGeoName,
    getPoiName,
    t,
  ]);

  const hasActiveFilters =
    categoryFilter !== "all" || statusFilter !== "all" || priorityFilter !== "all";

  const svgRenderer = useMemo(
    () => (typeof window !== "undefined" ? L.svg({ padding: 2 }) : undefined),
    []
  );

  const poiCountBadge =
    filteredPois.length <= 1
      ? t("map.poiCountOne", { count: filteredPois.length })
      : t("map.poiCountMany", { count: filteredPois.length });

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-[#FBF7F0] dark:bg-[#121721]">
      {/* Barre supérieure : Recherche/Filtres + Mode + Calque de fond */}
      <div className="absolute top-4 left-4 z-[1000] flex flex-col xl:flex-row xl:items-start gap-2.5 max-w-[calc(100%-130px)]">
        {/* Recherche & filtres */}
        <div className="flex flex-col gap-2 w-full sm:w-80 md:w-96">
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-xs px-3.5 py-2 rounded-xl shadow-lg border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:shadow-black/40">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder={t("map.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-transparent focus:outline-none text-slate-800 placeholder-slate-400 dark:text-[#F3EFE6] dark:placeholder-slate-500"
            />
            <button
              onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
              className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                hasActiveFilters
                  ? "bg-[#C53D43] text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              }`}
              title={t("map.filtersTitle")}
            >
              <Filter className="h-3.5 w-3.5" />
            </button>
            <span className="text-[11px] font-semibold text-[#C53D43] bg-red-50 border border-red-200 dark:text-[#F48A8F] dark:bg-[#C53D43]/15 dark:border-[#E05258]/35 px-2 py-0.5 rounded-full shrink-0">
              {poiCountBadge}
            </span>
          </div>

          {/* Panneau de filtres rapides */}
          {isFilterPanelOpen && (
            <div className="bg-white/95 backdrop-blur-xs p-3.5 rounded-xl shadow-xl border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:shadow-black/50 space-y-3 animate-in fade-in slide-in-from-top-2 text-xs max-h-[70vh] overflow-y-auto">
              {/* Filtre Statut */}
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] mb-1.5">
                  {t("map.filterStatusLabel")}
                </p>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setStatusFilter("all")}
                    className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                      statusFilter === "all"
                        ? "bg-[#C53D43] text-white font-medium"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {t("map.filterAllMasc", { count: statusCounts.all })}
                  </button>
                  {STATUSES.map((st) => (
                    <button
                      key={st.value}
                      onClick={() => setStatusFilter(st.value as PoiStatus)}
                      className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                        statusFilter === st.value
                          ? "bg-[#C53D43] text-white font-medium"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      {t(`statuses.${st.value}`)} ({statusCounts[st.value] || 0})
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtre Priorité */}
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] mb-1.5">
                  {t("map.filterPriorityLabel")}
                </p>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setPriorityFilter("all")}
                    className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                      priorityFilter === "all"
                        ? "bg-[#C53D43] text-white font-medium"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {t("map.filterAllFem", { count: priorityCounts.all })}
                  </button>
                  {PRIORITIES.map((pr) => {
                    const isSelected = priorityFilter === pr.value;
                    return (
                      <button
                        key={pr.value}
                        onClick={() => setPriorityFilter(pr.value)}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#C53D43] text-white font-medium"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        }`}
                      >
                        <PriorityIcon
                          priority={pr.value}
                          className={cn("h-3 w-3", isSelected && "text-white")}
                        />
                        <span>
                          {t(`priorities.${pr.value}`)} ({priorityCounts[pr.value] || 0})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtre Catégorie */}
              <div>
                <p className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] mb-1.5">
                  {t("map.filterCategoryLabel")}
                </p>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setCategoryFilter("all")}
                    className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                      categoryFilter === "all"
                        ? "bg-slate-800 text-white font-medium dark:bg-[#F3EFE6] dark:text-slate-900"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {t("map.filterAllFem", { count: categoryCounts.all })}
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                        categoryFilter === cat
                          ? "bg-slate-800 text-white font-medium dark:bg-[#F3EFE6] dark:text-slate-900"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      <CategoryIcon category={cat} className="h-3 w-3" />
                      <span>
                        {t(`categories.${cat}`)} ({categoryCounts[cat] || 0})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sélecteurs : Mode d'affichage & Calque de fond */}
        <div className="flex flex-wrap items-center gap-2 self-start">
          {/* Sélecteur segmenté : Mode Catégorie / Mode Géographie */}
          <div
            role="group"
            aria-label={t("map.displayModeAria")}
            className="inline-flex items-center bg-white/95 backdrop-blur-xs p-1 rounded-xl shadow-lg border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:shadow-black/40"
          >
            <button
              type="button"
              onClick={() => {
                setMapMode("category");
                handleSelectGeoRegion(null);
              }}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                mapMode === "category"
                  ? "bg-[#C53D43] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
              )}
            >
              <Tags className="h-3.5 w-3.5" />
              <span>{t("map.modeCategory")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMapMode("geography");
                handleSelectGeoRegion(null);
              }}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                mapMode === "geography"
                  ? "bg-[#C53D43] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
              )}
            >
              <Globe2 className="h-3.5 w-3.5" />
              <span>{t("map.modeGeography")}</span>
            </button>
          </div>

          {/* Sélecteur de calque : Carte OSM / Satellite / Vectoriel */}
          <div
            role="group"
            aria-label={t("map.baseLayerAria")}
            className="inline-flex items-center bg-white/95 backdrop-blur-xs p-1 rounded-xl shadow-lg border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:shadow-black/40"
          >
            <button
              type="button"
              onClick={() => setBaseLayer("osm")}
              title={t("map.layerOsmTitle")}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                baseLayer === "osm"
                  ? "bg-slate-800 text-white shadow-xs dark:bg-[#F3EFE6] dark:text-slate-900"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
              )}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>{t("map.layerOsm")}</span>
            </button>

            <button
              type="button"
              onClick={() => setBaseLayer("satellite")}
              title={t("map.layerSatelliteTitle")}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                baseLayer === "satellite"
                  ? "bg-slate-800 text-white shadow-xs dark:bg-[#F3EFE6] dark:text-slate-900"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
              )}
            >
              <Satellite className="h-3.5 w-3.5" />
              <span>{t("map.layerSatellite")}</span>
            </button>

            <button
              type="button"
              onClick={() => setBaseLayer("vector")}
              title={t("map.layerVectorTitle")}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                baseLayer === "vector"
                  ? "bg-slate-800 text-white shadow-xs dark:bg-[#F3EFE6] dark:text-slate-900"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t("map.layerVector")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Carte React-Leaflet */}
      <div className="relative z-0 flex-1 w-full h-full">
        <LeafletMapContainer
          center={[36.5, 138]}
          zoom={6}
          minZoom={5}
          maxZoom={18}
          maxBounds={JAPAN_BOUNDS}
          maxBoundsViscosity={0.5}
          renderer={svgRenderer}
          scrollWheelZoom={true}
          zoomControl={false}
          className={cn(
            "w-full h-full",
            isNightMode && baseLayer === "osm" && "dark-osm-tiles"
          )}
        >
          {/* Tuiles OpenStreetMap */}
          {baseLayer === "osm" && (
            <TileLayer
              key="osm-tile-layer"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}

          {/* Tuiles Satellite (Esri World Imagery) */}
          {baseLayer === "satellite" && (
            <TileLayer
              key="satellite-tile-layer"
              attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          )}

          <ZoomControl position="bottomleft" />

          {/* Synchronise dark-osm-tiles à chaud lors du changement Jour/Nuit */}
          <MapThemeSync isNightMode={isNightMode} baseLayer={baseLayer} />

          {/* Masque mondial, fond vectoriel et surcouche interactive */}
          <GeographyOverlay
            mapMode={mapMode}
            baseLayer={baseLayer}
            regions={regions}
            prefectures={prefectures}
            cities={cities}
            wards={wards}
            activePois={filteredPois}
            hiddenSets={hiddenSets}
            selectedRegionId={selectedGeoRegionId}
            onSelectRegion={handleSelectGeoRegion}
            selectedPrefectureId={selectedGeoPrefectureId}
            onSelectPrefecture={setSelectedGeoPrefectureId}
            selectedCityId={selectedGeoCityId}
            onSelectCity={setSelectedGeoCityId}
            selectedWardId={selectedGeoWardId}
            onSelectWard={setSelectedGeoWardId}
            selectedDistrictId={selectedGeoDistrictId}
            onSelectDistrict={setSelectedGeoDistrictId}
            focusedPrefectureId={focusedPrefectureId}
            onFocusPrefectureHandled={handleFocusPrefectureHandled}
            zoomTarget={geoZoomTarget}
            onZoomTargetHandled={handleZoomTargetHandled}
          />

          {/* Marqueurs POI existants */}
          {displayedPois.map((poi) => {
            if (
              typeof poi.latitude !== "number" ||
              typeof poi.longitude !== "number" ||
              isNaN(poi.latitude) ||
              isNaN(poi.longitude)
            ) {
              return null;
            }

            return (
              <Marker
                key={poi.id}
                ref={(marker) => {
                  poiMarkerRefs.current[poi.id] = marker;
                }}
                position={[poi.latitude, poi.longitude]}
                icon={getCategoryIcon(poi.category)}
                zIndexOffset={200}
                eventHandlers={{
                  click: () => setSelectedPoi(poi),
                  popupclose: () =>
                    setSelectedPoi((prev) => (prev?.id === poi.id ? null : prev)),
                }}
              >
                <Popup className="custom-leaflet-popup" minWidth={300} maxWidth={400}>
                  <PoiPopupContent poi={poi} onEdit={handleEditClick} />
                </Popup>
              </Marker>
            );
          })}
        </LeafletMapContainer>

        {/* Fil d'Ariane du Mode Catégorie */}
        {mapMode === "category" && categoryHierarchySegments.length > 0 && (
          <div
            data-map-ui="true"
            className="absolute bottom-2.5 left-14 z-[1000] max-w-[calc(100%-340px)] bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-lg shadow-md border border-slate-200 text-xs text-slate-700 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:text-slate-300 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap"
            onClick={(e) => e.stopPropagation()}
          >
            {categoryHierarchySegments.map((segment, index) => {
              const isLast = index === categoryHierarchySegments.length - 1;
              return (
                <React.Fragment key={`${segment}-${index}`}>
                  {index > 0 && (
                    <span className="text-slate-400 select-none">→</span>
                  )}
                  <span
                    className={
                      isLast
                        ? "font-semibold text-[#C53D43] dark:text-[#F07A7F]"
                        : "text-slate-600 dark:text-slate-300"
                    }
                  >
                    {segment}
                  </span>
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Fil d'Ariane interactif du Mode Géographie */}
        {mapMode === "geography" && geoBreadcrumbItems.length > 0 && (
          <nav
            aria-label={t("map.geoBreadcrumbAria")}
            data-map-ui="true"
            className="absolute bottom-2.5 left-14 z-[1000] max-w-[calc(100%-340px)] bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-lg shadow-md border border-slate-200 text-xs text-slate-700 dark:bg-[#18202C]/95 dark:border-slate-700/80 dark:text-slate-300 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap"
            onClick={(e) => e.stopPropagation()}
          >
            {geoBreadcrumbItems.map((item, index) => {
              const isLast = index === geoBreadcrumbItems.length - 1;
              return (
                <React.Fragment key={item.key}>
                  {index > 0 && (
                    <span className="text-slate-400 select-none">→</span>
                  )}
                  {isLast || !item.onClick ? (
                    <span className="font-semibold text-[#C53D43] dark:text-[#F07A7F]">
                      {item.label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={item.onClick}
                      className="text-slate-600 hover:text-[#C53D43] dark:text-slate-300 dark:hover:text-[#F07A7F] hover:underline transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        )}

        {/* Légende dépliable en Mode Géographie */}
        {mapMode === "geography" && (
          <GeographyLegend
            regions={regions}
            prefectures={prefectures}
            cities={cities}
            wards={wards}
            activePois={filteredPois}
            hiddenSets={hiddenSets}
            selectedRegionId={selectedGeoRegionId}
            onSelectRegion={handleSelectGeoRegion}
            onSelectPrefecture={handleSelectPrefectureFromLegend}
          />
        )}
      </div>

      {/* Formulaire d'édition POI */}
      <PoiForm
        open={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedPoiForEdit(null);
        }}
        poi={selectedPoiForEdit}
      />
    </div>
  );
}