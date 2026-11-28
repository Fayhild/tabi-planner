"use client";

import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { GeoJSON, Marker, Pane, Popup, Tooltip, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Layer, LeafletMouseEvent, PathOptions } from "leaflet";
import {
  JAPAN_PREFECTURES_GEOJSON,
  JapanPrefectureFeature,
  JapanPrefecturesFeatureCollection,
  buildMergedRegionFeature,
  getRegionVisualCenter,
  resolveCityCoordinates,
} from "@/data/japanPrefecturesGeoJson";
import {
  resolveTokyoWardFeatures,
  TokyoWardFeature,
} from "@/data/tokyoWardsGeoJson";
import {
  getRegionColor,
  getPrefectureColor,
  getWardColor,
} from "@/config/japanGeoColors";
import { Region, Prefecture, City, Ward, Poi } from "@/types";
import { EffectiveHiddenSets } from "@/store/useGeoStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";

export type BaseMapLayer = "osm" | "satellite" | "vector";

export type GeoZoomTarget =
  | { type: "all"; ts: number }
  | { type: "region"; regionId: string; ts: number }
  | { type: "prefecture"; prefectureId: string; ts: number }
  | { type: "city"; cityId: string; ts: number }
  | { type: "ward"; wardId: string; ts: number }
  | { type: "district"; districtId: string; wardId?: string; ts: number }
  | { type: "poi"; poiId: string; latitude: number; longitude: number; ts: number };

export interface GeographyOverlayProps {
  mapMode?: "category" | "geography";
  baseLayer?: BaseMapLayer;
  regions: Region[];
  prefectures: Prefecture[];
  cities: City[];
  wards: Ward[];
  activePois: Poi[];
  hiddenSets: EffectiveHiddenSets;
  selectedRegionId: string | null;
  onSelectRegion: (regionId: string | null) => void;
  selectedPrefectureId: string | null;
  onSelectPrefecture: (prefectureId: string | null) => void;
  selectedCityId: string | null;
  onSelectCity: (cityId: string | null) => void;
  selectedWardId: string | null;
  onSelectWard: (wardId: string | null) => void;
  selectedDistrictId: string | null;
  onSelectDistrict: (districtId: string | null) => void;
  focusedPrefectureId: string | null;
  onFocusPrefectureHandled: () => void;
  zoomTarget?: GeoZoomTarget | null;
  onZoomTargetHandled?: () => void;
}

function buildJapanWorldMaskFeature(): GeoJSON.Feature<GeoJSON.Polygon> {
  const worldOuterRing: GeoJSON.Position[] = [
    [-360, -85],
    [-360, 85],
    [360, 85],
    [360, -85],
    [-360, -85],
  ];

  const japanHoles: GeoJSON.Position[][] = [];

  for (const feature of JAPAN_PREFECTURES_GEOJSON.features) {
    const geom = feature.geometry;
    if (!geom) continue;

    if (geom.type === "Polygon") {
      if (geom.coordinates[0]?.length) {
        japanHoles.push(geom.coordinates[0]);
      }
    } else if (geom.type === "MultiPolygon") {
      for (const polygon of geom.coordinates) {
        if (polygon[0]?.length) {
          japanHoles.push(polygon[0]);
        }
      }
    }
  }

  return {
    type: "Feature",
    properties: { name: "Japan World Mask" },
    geometry: {
      type: "Polygon",
      coordinates: [worldOuterRing, ...japanHoles],
    },
  };
}

const badgeIconCache = new Map<string, L.DivIcon>();

function getCountBadgeIcon(count: number, bgColor: string): L.DivIcon {
  const key = `${count}-${bgColor}`;
  const cached = badgeIconCache.get(key);
  if (cached) return cached;

  const icon = L.divIcon({
    className: "geo-count-badge-wrapper",
    html: `
      <div style="
        min-width: 24px;
        height: 24px;
        padding: 0 6px;
        border-radius: 9999px;
        background-color: ${bgColor};
        color: #ffffff;
        font-weight: 700;
        font-size: 11px;
        line-height: 20px;
        text-align: center;
        border: 2px solid #ffffff;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.35);
        pointer-events: none;
        user-select: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      ">${count}</div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  badgeIconCache.set(key, icon);
  return icon;
}

const cityDotCache = new Map<string, L.DivIcon>();

function getCityCircleIcon(color: string, isHighlighted: boolean): L.DivIcon {
  const size = isHighlighted ? 14 : 11;
  const key = `${color}-${size}`;
  const cached = cityDotCache.get(key);
  if (cached) return cached;

  const icon = L.divIcon({
    className: "geo-city-dot-wrapper",
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        border-radius: 9999px;
        background-color: ${color};
        border: 2px solid #ffffff;
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.45);
        cursor: pointer;
        transition: transform 0.15s ease;
      "></div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 2)],
  });

  cityDotCache.set(key, icon);
  return icon;
}

function isTokyoPrefecture(prefId: string, prefName?: string): boolean {
  const normalizedName = (prefName || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return (
    prefId.toLowerCase().includes("tokyo") ||
    normalizedName.includes("tokyo")
  );
}

export function GeographyOverlay({
  mapMode = "geography",
  baseLayer = "osm",
  regions,
  prefectures,
  cities,
  wards,
  activePois,
  hiddenSets,
  selectedRegionId,
  onSelectRegion,
  selectedPrefectureId,
  onSelectPrefecture,
  selectedCityId,
  onSelectCity,
  selectedWardId,
  onSelectWard,
  onSelectDistrict,
  focusedPrefectureId,
  onFocusPrefectureHandled,
  zoomTarget,
  onZoomTargetHandled,
}: GeographyOverlayProps) {
  const map = useMap();
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const { t, getGeoName, locale } = useTranslation();
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [hoveredPrefectureId, setHoveredPrefectureId] = useState<string | null>(null);
  const [hoveredWardId, setHoveredWardId] = useState<string | null>(null);

  const prevSelectedRegionIdRef = useRef<string | null>(null);

  const worldMaskFeature = useMemo(() => buildJapanWorldMaskFeature(), []);

  const basePaneRenderer = useMemo(
    () =>
      typeof window !== "undefined"
        ? L.svg({ padding: 2, pane: "japan-base-pane" })
        : undefined,
    []
  );
  const baseRendererProps = useMemo(
    () =>
      (basePaneRenderer
        ? { renderer: basePaneRenderer }
        : {}) as L.GeoJSONOptions,
    [basePaneRenderer]
  );

  const {
    hiddenRegionIds,
    hiddenPrefectureIds,
    hiddenCityIds,
    hiddenWardIds,
  } = hiddenSets;

  const isTokyoWardsView = useMemo(() => {
    if (!selectedPrefectureId) return false;
    const pref = prefectures.find((p) => p.id === selectedPrefectureId);
    return isTokyoPrefecture(selectedPrefectureId, pref?.name);
  }, [selectedPrefectureId, prefectures]);

  useEffect(() => {
    if (mapMode !== "geography") return;
    if (selectedRegionId && hiddenRegionIds.has(selectedRegionId)) {
      onSelectRegion(null);
    }
  }, [mapMode, selectedRegionId, hiddenRegionIds, onSelectRegion]);

  const visiblePrefectureIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const p of prefectures) {
      if (!hiddenPrefectureIds.has(p.id) && !hiddenRegionIds.has(p.regionId)) {
        set.add(p.id);
      }
    }
    return set;
  }, [prefectures, hiddenPrefectureIds, hiddenRegionIds]);

  const visibleRegions = useMemo(() => {
    return regions.filter((r) => !hiddenRegionIds.has(r.id));
  }, [regions, hiddenRegionIds]);

  const { prefectureCounts, regionCounts } = useMemo(() => {
    const prefMap = new Map<string, number>();
    const regMap = new Map<string, number>();

    for (const p of prefectures) {
      if (visiblePrefectureIdSet.has(p.id)) {
        prefMap.set(p.id, 0);
      }
    }
    for (const r of visibleRegions) {
      regMap.set(r.id, 0);
    }

    const prefToRegion = new Map<string, string>(
      prefectures.map((p) => [p.id, p.regionId])
    );

    for (const city of cities) {
      if (hiddenCityIds.has(city.id)) continue;
      if (!visiblePrefectureIdSet.has(city.prefectureId)) continue;
      prefMap.set(city.prefectureId, (prefMap.get(city.prefectureId) || 0) + 1);
      const rId = prefToRegion.get(city.prefectureId);
      if (rId && regMap.has(rId)) {
        regMap.set(rId, (regMap.get(rId) || 0) + 1);
      }
    }

    for (const ward of wards) {
      if (hiddenWardIds.has(ward.id)) continue;
      if (!visiblePrefectureIdSet.has(ward.prefectureId)) continue;
      prefMap.set(ward.prefectureId, (prefMap.get(ward.prefectureId) || 0) + 1);
      const rId = prefToRegion.get(ward.prefectureId);
      if (rId && regMap.has(rId)) {
        regMap.set(rId, (regMap.get(rId) || 0) + 1);
      }
    }

    for (const poi of activePois) {
      if (!visiblePrefectureIdSet.has(poi.prefectureId)) continue;
      prefMap.set(poi.prefectureId, (prefMap.get(poi.prefectureId) || 0) + 1);
      if (regMap.has(poi.regionId)) {
        regMap.set(poi.regionId, (regMap.get(poi.regionId) || 0) + 1);
      }
    }

    return { prefectureCounts: prefMap, regionCounts: regMap };
  }, [
    prefectures,
    visibleRegions,
    visiblePrefectureIdSet,
    cities,
    wards,
    activePois,
    hiddenCityIds,
    hiddenWardIds,
  ]);

  const wardCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of wards) {
      if (!hiddenWardIds.has(w.id)) {
        counts.set(w.id, 0);
      }
    }
    for (const poi of activePois) {
      if (poi.wardId && counts.has(poi.wardId)) {
        counts.set(poi.wardId, (counts.get(poi.wardId) || 0) + 1);
      }
    }
    return counts;
  }, [wards, hiddenWardIds, activePois]);

  const zoomToRegion = useCallback(
    (regionId: string) => {
      const targetRegion = regions.find((r) => r.id === regionId);
      const normalizedName = targetRegion?.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      const isKanto =
        targetRegion?.id.toLowerCase().includes("kanto") ||
        normalizedName?.includes("kanto");

      if (isKanto) {
        map.setView([35.6895, 139.6917], 8);
        return;
      }

      const regionFeatures = JAPAN_PREFECTURES_GEOJSON.features.filter(
        (f) =>
          f.properties.regionId === regionId &&
          visiblePrefectureIdSet.has(f.properties.prefectureId)
      );

      if (regionFeatures.length > 0) {
        const geoLayer = L.geoJSON({
          type: "FeatureCollection",
          features: regionFeatures,
        } as JapanPrefecturesFeatureCollection);
        const bounds = geoLayer.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [55, 55], maxZoom: 9 });
        }
      }
    },
    [regions, visiblePrefectureIdSet, map]
  );

  useEffect(() => {
    if (mapMode !== "geography") {
      prevSelectedRegionIdRef.current = null;
      return;
    }

    if (prevSelectedRegionIdRef.current === selectedRegionId) {
      return;
    }
    prevSelectedRegionIdRef.current = selectedRegionId;

    if (!selectedRegionId) return;
    if (zoomTarget && zoomTarget.type !== "region") return;

    zoomToRegion(selectedRegionId);
  }, [mapMode, selectedRegionId, zoomTarget, zoomToRegion]);

  const zoomToPrefecture = useCallback(
    (feature: JapanPrefectureFeature, padding = 60) => {
      if (isTokyoPrefecture(feature.properties.prefectureId, feature.properties.name)) {
        map.setView([35.6895, 139.6917], 11);
        return;
      }

      const bounds = L.geoJSON(feature).getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [padding, padding], maxZoom: 10 });
      }
    },
    [map]
  );

  useEffect(() => {
    if (mapMode !== "geography" || !focusedPrefectureId) return;

    const prefFeature = JAPAN_PREFECTURES_GEOJSON.features.find(
      (f) => f.properties.prefectureId === focusedPrefectureId
    );
    if (prefFeature) {
      zoomToPrefecture(prefFeature, 70);
    }
    onFocusPrefectureHandled();
  }, [mapMode, focusedPrefectureId, zoomToPrefecture, onFocusPrefectureHandled]);

  const regionMergedFeatures = useMemo(() => {
    return visibleRegions
      .map((region) => {
        const merged = buildMergedRegionFeature(
          region.id,
          visiblePrefectureIdSet
        );
        return merged ? { region, feature: merged } : null;
      })
      .filter(
        (
          entry
        ): entry is {
          region: Region;
          feature: NonNullable<ReturnType<typeof buildMergedRegionFeature>>;
        } => entry !== null
      );
  }, [visibleRegions, visiblePrefectureIdSet]);

  const selectedRegionPrefectureFeatures = useMemo(() => {
    if (!selectedRegionId) return [];
    return JAPAN_PREFECTURES_GEOJSON.features.filter(
      (f) =>
        f.properties.regionId === selectedRegionId &&
        visiblePrefectureIdSet.has(f.properties.prefectureId)
    );
  }, [selectedRegionId, visiblePrefectureIdSet]);

  const backgroundRegionsFeatures = useMemo(() => {
    if (!selectedRegionId) return [];
    return regionMergedFeatures.filter(
      (entry) => entry.region.id !== selectedRegionId
    );
  }, [selectedRegionId, regionMergedFeatures]);

  const visibleWardFeatures = useMemo(() => {
    if (!isTokyoWardsView) return [];
    return resolveTokyoWardFeatures(wards).filter(
      (f) => !hiddenWardIds.has(f.properties.wardId)
    );
  }, [isTokyoWardsView, wards, hiddenWardIds]);

  useEffect(() => {
    if (mapMode !== "geography" || !zoomTarget) return;

    if (zoomTarget.type !== "poi") {
      map.closePopup();
    }

    if (zoomTarget.type === "all") {
      setHoveredPrefectureId(null);
      setHoveredWardId(null);
      map.setView([36.5, 138], 6);
    } else if (zoomTarget.type === "region") {
      setHoveredPrefectureId(null);
      setHoveredWardId(null);
      zoomToRegion(zoomTarget.regionId);
    } else if (zoomTarget.type === "prefecture") {
      setHoveredWardId(null);
      const prefFeature = JAPAN_PREFECTURES_GEOJSON.features.find(
        (f) => f.properties.prefectureId === zoomTarget.prefectureId
      );
      if (prefFeature) {
        zoomToPrefecture(prefFeature, 60);
      }
    } else if (zoomTarget.type === "city") {
      const targetCity = cities.find((c) => c.id === zoomTarget.cityId);
      if (targetCity) {
        const poisInCity = activePois.filter((p) => p.cityId === targetCity.id);
        const coords = resolveCityCoordinates(targetCity, poisInCity);
        map.setView(coords, 13);
      }
    } else if (zoomTarget.type === "ward") {
      const allWards = resolveTokyoWardFeatures(wards);
      const wardFeat = allWards.find(
        (f) => f.properties.wardId === zoomTarget.wardId
      );
      if (wardFeat) {
        const bounds = L.geoJSON(wardFeat).getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [70, 70], maxZoom: 13 });
        }
      }
    } else if (zoomTarget.type === "poi") {
      map.setView([zoomTarget.latitude, zoomTarget.longitude], 16);
    } else if (zoomTarget.type === "district") {
      const districtPois = activePois.filter(
        (p) => p.districtId === zoomTarget.districtId
      );
      if (districtPois.length === 1) {
        map.setView([districtPois[0].latitude, districtPois[0].longitude], 15);
      } else if (districtPois.length > 1) {
        const bounds = L.latLngBounds(
          districtPois.map((p) => [p.latitude, p.longitude] as [number, number])
        );
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [80, 80], maxZoom: 15 });
        }
      } else if (zoomTarget.wardId) {
        const allWards = resolveTokyoWardFeatures(wards);
        const wardFeat = allWards.find(
          (f) => f.properties.wardId === zoomTarget.wardId
        );
        if (wardFeat) {
          const bounds = L.geoJSON(wardFeat).getBounds();
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [70, 70], maxZoom: 13 });
          }
        }
      }
    }

    onZoomTargetHandled?.();
  }, [
    mapMode,
    zoomTarget,
    map,
    zoomToRegion,
    zoomToPrefecture,
    cities,
    wards,
    activePois,
    onZoomTargetHandled,
  ]);

  const visibleCityMarkers = useMemo(() => {
    const prefToRegion = new Map<string, string>(
      prefectures.map((p) => [p.id, p.regionId])
    );

    return cities
      .filter(
        (c) =>
          !hiddenCityIds.has(c.id) && visiblePrefectureIdSet.has(c.prefectureId)
      )
      .map((city) => {
        const poisInCity = activePois.filter((p) => p.cityId === city.id);
        const position = resolveCityCoordinates(city, poisInCity);
        const regionId = prefToRegion.get(city.prefectureId) || "";
        const pref = prefectures.find((p) => p.id === city.prefectureId);
        const region = regions.find((r) => r.id === regionId);

        const color =
          selectedRegionId && selectedRegionId === regionId
            ? getPrefectureColor(city.prefectureId).color
            : getRegionColor(regionId).color;

        const isInSelectedRegion =
          !selectedRegionId || selectedRegionId === regionId;

        return {
          city,
          position,
          color,
          isInSelectedRegion,
          prefName: getGeoName(pref),
          regionName: getGeoName(region),
          poiCount: poisInCity.length,
        };
      });
  }, [
    cities,
    hiddenCityIds,
    visiblePrefectureIdSet,
    activePois,
    prefectures,
    regions,
    selectedRegionId,
    getGeoName,
  ]);

  const handleReturnToAllRegions = () => {
    setHoveredPrefectureId(null);
    setHoveredWardId(null);
    onSelectRegion(null);
    map.closePopup();
    map.setView([36.5, 138], 6);
  };

  useMapEvents({
    click: (e) => {
      if (mapMode !== "geography" || !selectedRegionId) return;
      const target = e.originalEvent?.target as HTMLElement | null;
      if (target?.closest("button") || target?.closest("[data-map-ui]")) return;
      handleReturnToAllRegions();
    },
  });

  const renderBaseLandmassOrMask = () => {
    if (baseLayer === "osm" || baseLayer === "satellite") {
      return (
        <Pane name="japan-base-pane" style={{ zIndex: 250 }}>
          <GeoJSON
            key={`japan-world-mask-tiles-${isNightMode ? "night" : "day"}`}
            data={worldMaskFeature}
            {...baseRendererProps}
            interactive={false}
            style={() => ({
              fillColor: isNightMode ? "#0E1726" : "#dce8f2",
              fillOpacity: 1,
              fillRule: "evenodd",
              stroke: false,
              interactive: false,
            })}
          />
          {mapMode === "category" && (
            <GeoJSON
              key={`japan-tiles-subtle-borders-${baseLayer}-${isNightMode ? "night" : "day"}`}
              data={JAPAN_PREFECTURES_GEOJSON}
              {...baseRendererProps}
              interactive={false}
              style={() => ({
                fillOpacity: 0,
                color:
                  baseLayer === "satellite"
                    ? "#ffffff"
                    : isNightMode
                    ? "#475569"
                    : "#94a3b8",
                weight: 0.75,
                opacity: baseLayer === "satellite" ? 0.65 : 0.55,
                interactive: false,
              })}
            />
          )}
        </Pane>
      );
    }

    return (
      <Pane name="japan-base-pane" style={{ zIndex: 250 }}>
        <GeoJSON
          key={`japan-vector-base-${mapMode}-${isNightMode ? "night" : "day"}`}
          data={JAPAN_PREFECTURES_GEOJSON}
          {...baseRendererProps}
          interactive={false}
          style={() => ({
            fillColor: isNightMode ? "#1E293B" : "#FBF7F0",
            fillOpacity: 1,
            color: isNightMode ? "#334155" : "#D6CFC2",
            weight: mapMode === "category" ? 0.9 : 0.6,
            opacity: 1,
            interactive: false,
          })}
        />
      </Pane>
    );
  };

  if (mapMode === "category") {
    return renderBaseLandmassOrMask();
  }

  return (
    <>
      {renderBaseLandmassOrMask()}

      {/* ================================================================
          VUE 1 : LES 9 RÉGIONS FUSIONNÉES (Vue initiale du Mode Géographie)
      ================================================================ */}
      {!selectedRegionId &&
        regionMergedFeatures.map(({ region, feature: regionFeature }) => {
          const regionColor = getRegionColor(region.id);
          const isHovered = hoveredRegionId === region.id;
          const totalCount = regionCounts.get(region.id) || 0;
          const primaryName = getGeoName(region);
          const secondaryName =
            locale === "ja" ? (region.nameJa ? region.name : undefined) : region.nameJa;
          const activeItemsLabel =
            totalCount === 1
              ? t("map.tooltipActiveItemsOne")
              : t("map.tooltipActiveItemsMany", { count: totalCount });

          const style: PathOptions = {
            fillColor: regionColor.color,
            fillOpacity: isHovered ? 0.45 : 0.28,
            color: regionColor.borderColor,
            weight: isHovered ? 2.5 : 1.6,
            opacity: 0.9,
          };

          return (
            <GeoJSON
              key={`geo-region-${region.id}-${visiblePrefectureIdSet.size}-${isHovered}-${locale}`}
              data={regionFeature}
              style={() => style}
              onEachFeature={(_feat, layer: Layer) => {
                layer.bindTooltip(
                  `<div style="font-family: inherit; padding: 2px 4px;">
                    <div style="font-weight: 700; font-size: 12px; color: var(--text-primary);">
                      ${primaryName}${secondaryName ? ` <span style="font-weight: 400; color: var(--text-muted);">(${secondaryName})</span>` : ""}
                    </div>
                    <div style="font-size: 11px; color: var(--text-secondary); margin-top: 1px;">
                      ${activeItemsLabel} · ${t("map.tooltipClickToExplore")}
                    </div>
                  </div>`,
                  { sticky: true, direction: "top", opacity: 0.96 }
                );

                layer.on({
                  mouseover: () => setHoveredRegionId(region.id),
                  mouseout: () =>
                    setHoveredRegionId((prev) =>
                      prev === region.id ? null : prev
                    ),
                  click: (e: LeafletMouseEvent) => {
                    L.DomEvent.stopPropagation(e);
                    setHoveredRegionId(null);
                    onSelectRegion(region.id);
                  },
                });
              }}
            />
          );
        })}

      {/* Badges numériques centraux des régions */}
      {!selectedRegionId &&
        regionMergedFeatures.map(({ region }) => {
          const count = regionCounts.get(region.id) || 0;
          if (count <= 0) return null;

          const center = getRegionVisualCenter(
            region.id,
            visiblePrefectureIdSet
          );
          const regionColor = getRegionColor(region.id);

          return (
            <Marker
              key={`region-badge-${region.id}-${count}`}
              position={center}
              icon={getCountBadgeIcon(count, regionColor.badgeBg)}
              interactive={false}
              zIndexOffset={120}
            />
          );
        })}

      {/* ================================================================
          VUE 2 : PRÉFECTURES DE LA RÉGION SÉLECTIONNÉE
      ================================================================ */}
      {selectedRegionId && (
        <>
          {/* Contexte léger des autres régions visibles */}
          {backgroundRegionsFeatures.map(({ region, feature: regionFeature }) => {
            const regionColor = getRegionColor(region.id);
            const regionPrimary = getGeoName(region);

            return (
              <GeoJSON
                key={`geo-bg-region-${region.id}-${visiblePrefectureIdSet.size}-${locale}`}
                data={regionFeature}
                style={() => ({
                  fillColor: regionColor.color,
                  fillOpacity: 0.08,
                  color: "#94A3B8",
                  weight: 1,
                  opacity: 0.45,
                })}
                onEachFeature={(_feat, layer: Layer) => {
                  layer.bindTooltip(
                    `<span style="font-size: 11px; font-weight: 600;">${t("map.tooltipClickToSwitch", { name: regionPrimary })}</span>`,
                    { sticky: true }
                  );
                  layer.on({
                    click: (e: LeafletMouseEvent) => {
                      L.DomEvent.stopPropagation(e);
                      onSelectRegion(region.id);
                    },
                  });
                }}
              />
            );
          })}

          {/* Découpage détaillé des préfectures de la région active */}
          {selectedRegionPrefectureFeatures.map((feature) => {
            const prefId = feature.properties.prefectureId;
            const isTokyo = isTokyoPrefecture(prefId, feature.properties.name);

            if (isTokyoWardsView && isTokyo) return null;

            const prefColor = getPrefectureColor(prefId);
            const isHovered = hoveredPrefectureId === prefId;
            const isSelectedPref = selectedPrefectureId === prefId;
            const count = prefectureCounts.get(prefId) || 0;

            const isDimmedSibling =
              Boolean(selectedPrefectureId) && selectedPrefectureId !== prefId;

            const prefPrimary = getGeoName(feature.properties);
            const prefSecondary =
              locale === "ja"
                ? feature.properties.nameJa
                  ? feature.properties.name
                  : undefined
                : feature.properties.nameJa;
            const activeItemsLabel =
              count === 1
                ? t("map.tooltipActiveItemsOne")
                : t("map.tooltipActiveItemsMany", { count });

            return (
              <GeoJSON
                key={`geo-pref-${prefId}-${isHovered}-${isSelectedPref}-${isDimmedSibling}-${locale}`}
                data={feature}
                style={() =>
                  isDimmedSibling
                    ? {
                        fillColor: prefColor.color,
                        fillOpacity: isHovered ? 0.24 : 0.1,
                        color: "#94A3B8",
                        weight: 1,
                        opacity: 0.5,
                      }
                    : {
                        fillColor: prefColor.color,
                        fillOpacity: isSelectedPref
                          ? 0.42
                          : isHovered
                          ? 0.5
                          : 0.32,
                        color: prefColor.borderColor,
                        weight: isSelectedPref || isHovered ? 3 : 2,
                        opacity: 0.95,
                      }
                }
                onEachFeature={(feat: JapanPrefectureFeature, layer: Layer) => {
                  layer.bindTooltip(
                    isDimmedSibling
                      ? `<span style="font-size: 11px; font-weight: 600;">${t("map.tooltipClickToSwitch", { name: prefPrimary })}</span>`
                      : `<div style="font-family: inherit; padding: 2px 4px;">
                          <div style="font-weight: 700; font-size: 12px; color: var(--text-primary);">
                            ${prefPrimary}${prefSecondary ? ` <span style="font-weight: 400; color: var(--text-muted);">(${prefSecondary})</span>` : ""}
                          </div>
                          <div style="font-size: 11px; color: var(--text-secondary); margin-top: 1px;">
                            ${activeItemsLabel}${isTokyo ? ` · ${t("map.tooltipTokyoWardsHint")}` : ""}
                          </div>
                        </div>`,
                    { sticky: true, direction: "top", opacity: 0.96 }
                  );

                  layer.on({
                    mouseover: () => setHoveredPrefectureId(prefId),
                    mouseout: () =>
                      setHoveredPrefectureId((prev) =>
                        prev === prefId ? null : prev
                      ),
                    click: (e: LeafletMouseEvent) => {
                      L.DomEvent.stopPropagation(e);
                      setHoveredPrefectureId(null);

                      if (selectedPrefectureId === prefId && !isTokyo) {
                        onSelectPrefecture(null);
                        onSelectCity(null);
                        onSelectWard(null);
                        onSelectDistrict(null);
                        zoomToRegion(selectedRegionId);
                        return;
                      }

                      zoomToPrefecture(feat, 60);
                      onSelectPrefecture(prefId);
                      onSelectCity(null);
                      onSelectWard(null);
                      onSelectDistrict(null);
                    },
                  });
                }}
              />
            );
          })}

          {/* Badges numériques centraux des préfectures */}
          {selectedRegionPrefectureFeatures.map((feature) => {
            const prefId = feature.properties.prefectureId;
            if (isTokyoWardsView || selectedPrefectureId === prefId) return null;

            const count = prefectureCounts.get(prefId) || 0;
            if (count <= 0) return null;

            const prefColor = getPrefectureColor(prefId);

            return (
              <Marker
                key={`pref-badge-${prefId}-${count}`}
                position={feature.properties.center}
                icon={getCountBadgeIcon(count, prefColor.borderColor)}
                interactive={false}
                zIndexOffset={130}
              />
            );
          })}
        </>
      )}

      {/* ================================================================
          VUE 3 : LES 23 ARRONDISSEMENTS DE TOKYO
      ================================================================ */}
      {isTokyoWardsView && (
        <>
          {visibleWardFeatures.map((feature) => {
            const wardId = feature.properties.wardId;
            const wardColor = getWardColor(wardId);
            const isHovered = hoveredWardId === wardId;
            const isSelected = selectedWardId === wardId;
            const count = wardCounts.get(wardId) || 0;
            const wardPrimary = getGeoName(feature.properties);
            const wardSecondary =
              locale === "ja"
                ? feature.properties.nameJa
                  ? feature.properties.name
                  : undefined
                : feature.properties.nameJa;
            const activePoisLabel =
              count === 1
                ? t("map.tooltipActivePoisOne")
                : t("map.tooltipActivePoisMany", { count });

            return (
              <GeoJSON
                key={`geo-ward-${wardId}-${isHovered}-${isSelected}-${locale}`}
                data={feature}
                style={() => ({
                  fillColor: wardColor.color,
                  fillOpacity: isSelected ? 0.55 : isHovered ? 0.48 : 0.3,
                  color: wardColor.borderColor,
                  weight: isSelected ? 3 : isHovered ? 2.5 : 1.5,
                  opacity: 0.95,
                })}
                onEachFeature={(feat: TokyoWardFeature, layer: Layer) => {
                  layer.bindTooltip(
                    `<div style="font-family: inherit; padding: 2px 4px;">
                      <div style="font-weight: 700; font-size: 12px; color: var(--text-primary);">
                        ${wardPrimary}${wardSecondary ? ` <span style="font-weight: 400; color: var(--text-muted);">(${wardSecondary})</span>` : ""}
                      </div>
                      <div style="font-size: 11px; color: var(--text-secondary); margin-top: 1px;">
                        ${activePoisLabel}
                      </div>
                    </div>`,
                    { sticky: true, direction: "top", opacity: 0.96 }
                  );

                  layer.on({
                    mouseover: () => setHoveredWardId(wardId),
                    mouseout: () =>
                      setHoveredWardId((prev) =>
                        prev === wardId ? null : prev
                      ),
                    click: (e: LeafletMouseEvent) => {
                      L.DomEvent.stopPropagation(e);
                      const nextWardId = selectedWardId === wardId ? null : wardId;
                      onSelectWard(nextWardId);
                      onSelectDistrict(null);

                      if (nextWardId) {
                        const bounds = L.geoJSON(feat).getBounds();
                        if (bounds.isValid()) {
                          map.fitBounds(bounds, { padding: [70, 70], maxZoom: 13 });
                        }
                      } else {
                        map.setView([35.6895, 139.6917], 11);
                      }
                    },
                  });
                }}
              />
            );
          })}

          {/* Badges numériques centraux des arrondissements */}
          {visibleWardFeatures.map((feature) => {
            const wardId = feature.properties.wardId;
            const count = wardCounts.get(wardId) || 0;
            if (count <= 0) return null;

            const wardColor = getWardColor(wardId);

            return (
              <Marker
                key={`ward-badge-${wardId}-${count}`}
                position={feature.properties.center}
                icon={getCountBadgeIcon(count, wardColor.borderColor)}
                interactive={false}
                zIndexOffset={140}
              />
            );
          })}
        </>
      )}

      {/* ================================================================
          MARQUEURS CIRCULAIRES DES VILLES (En Mode Géographie uniquement)
      ================================================================ */}
      {visibleCityMarkers.map(
        ({
          city,
          position,
          color,
          isInSelectedRegion,
          prefName,
          regionName,
          poiCount,
        }) => {
          const isSelectedCity = selectedCityId === city.id;
          const cityPrimary = getGeoName(city);
          const citySecondary =
            locale === "ja" ? (city.nameJa ? city.name : undefined) : city.nameJa;
          const cityPoisLabel =
            poiCount === 1
              ? t("map.popupCityPoisOne")
              : t("map.popupCityPoisMany", { count: poiCount });

          return (
            <Marker
              key={`geo-city-${city.id}-${color}-${isInSelectedRegion}-${isSelectedCity}-${locale}`}
              position={position}
              icon={getCityCircleIcon(color, isSelectedCity || isInSelectedRegion)}
              opacity={isInSelectedRegion ? 1 : 0.6}
              zIndexOffset={90}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e);
                  const pref = prefectures.find((p) => p.id === city.prefectureId);
                  if (pref && selectedRegionId !== pref.regionId) {
                    onSelectRegion(pref.regionId);
                  }
                  onSelectPrefecture(city.prefectureId);
                  onSelectCity(city.id);
                  onSelectWard(null);
                  onSelectDistrict(null);
                  map.setView(position, 13);
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
                <span className="text-xs font-semibold text-slate-800 dark:text-[#F3EFE6]">
                  {t("map.tooltipCityPrefix", { name: cityPrimary })}
                </span>
              </Tooltip>
              <Popup minWidth={190} maxWidth={250}>
                <div className="p-1 text-slate-800 dark:text-slate-200 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full shrink-0 border border-white dark:border-slate-900 shadow-xs"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-bold text-xs text-slate-900 dark:text-[#F3EFE6]">
                      {cityPrimary}
                    </span>
                    {citySecondary && (
                      <span className="text-[11px] text-slate-400">
                        ({citySecondary})
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {prefName} · {regionName}
                  </p>
                  <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                    {cityPoisLabel}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        }
      )}
    </>
  );
}