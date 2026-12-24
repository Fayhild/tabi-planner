"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  MapContainer as LeafletMapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Pane,
  ZoomControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useItineraryStore } from "@/store/useItineraryStore";
import { useGeoStore } from "@/store/useGeoStore";
import { ItineraryDay, ItineraryItem, Poi, PoiCategory } from "@/types";
import { Dialog } from "@/components/ui/dialog";
import {
  GeographyOverlay,
  BaseMapLayer,
  GeoZoomTarget,
} from "@/components/map/GeographyOverlay";
import { GeographyLegend } from "@/components/map/GeographyLegend";
import { PoiPopupContent } from "@/components/map/PoiPopupContent";
import {
  CategoryIcon,
  categoryColors,
} from "@/components/shared/CategoryIcon";
import { cn } from "@/lib/utils";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";
import {
  X,
  Layers,
  Map as MapIcon,
  Satellite,
  Tags,
  Globe2,
  Route,
  Calendar,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  ListOrdered,
} from "lucide-react";

if (typeof window !== "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

const JAPAN_BOUNDS: L.LatLngBoundsExpression = [
  [-5.0, 75.0],
  [70.0, 205.0],
];

const TOKYO_PREF_ID = "pref-tokyo";
const DEFAULT_CURVE_RATIO = 0.12;
const DEFAULT_INTER_DAY_COLOR = "#64748B";
const SELECTED_ROUTE_COLOR = "#2563EB";

const DAY_COLOR_PALETTE = [
  "#C53D43",
  "#2563EB",
  "#059669",
  "#D97706",
  "#7C3AED",
  "#0891B2",
  "#DB2777",
  "#EA580C",
] as const;

function getDayColor(dayNumber: number): string {
  const index =
    (((dayNumber - 1) % DAY_COLOR_PALETTE.length) + DAY_COLOR_PALETTE.length) %
    DAY_COLOR_PALETTE.length;
  return DAY_COLOR_PALETTE[index];
}

const CATEGORY_HEX_STYLES: Record<
  PoiCategory,
  { pastelBg: string; accent: string }
> = {
  temple: { pastelBg: "#FFFBEB", accent: "#92400E" },
  restaurant: { pastelBg: "#FFF7ED", accent: "#9A3412" },
  park: { pastelBg: "#ECFDF5", accent: "#065F46" },
  shopping: { pastelBg: "#FAF5FF", accent: "#6B21A8" },
  museum: { pastelBg: "#F0F9FF", accent: "#075985" },
  onsen: { pastelBg: "#ECFEFF", accent: "#155E75" },
  viewpoint: { pastelBg: "#EEF2FF", accent: "#3730A3" },
  other: { pastelBg: "#F1F5F9", accent: "#334155" },
};

function getCategorySvgMarkup(
  category: PoiCategory,
  size: number,
  color: string
): string {
  const common = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
  switch (category) {
    case "temple":
      return `<svg ${common}><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/><rect x="4" y="18" width="16" height="4"/></svg>`;
    case "restaurant":
      return `<svg ${common}><path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8"/><path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7"/><path d="m2.1 21.8 6.4-6.3"/><path d="m19 5-7 7"/></svg>`;
    case "park":
      return `<svg ${common}><path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/></svg>`;
    case "shopping":
      return `<svg ${common}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
    case "museum":
      return `<svg ${common}><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>`;
    case "onsen":
      return `<svg ${common}><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>`;
    case "viewpoint":
      return `<svg ${common}><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`;
    default:
      return `<svg ${common}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
  }
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const medallionIconCache = new Map<string, L.DivIcon>();

function getHybridMedallionIcon(params: {
  poi: Poi;
  dayColor: string;
  stepNumberInDay: number;
  isHighlighted: boolean;
  isGhost: boolean;
}): L.DivIcon {
  const { poi, dayColor, stepNumberInDay, isHighlighted, isGhost } = params;
  const catStyle = CATEGORY_HEX_STYLES[poi.category] || CATEGORY_HEX_STYLES.other;
  const imageKey = poi.imageUrl ? poi.imageUrl.trim() : "";
  const cacheKey = `${poi.category}|${imageKey}|${dayColor}|${stepNumberInDay}|${isHighlighted ? 1 : 0}|${isGhost ? 1 : 0}`;

  const cached = medallionIconCache.get(cacheKey);
  if (cached) return cached;

  const mainSvg = getCategorySvgMarkup(poi.category, 20, catStyle.accent);
  const badgeSvg = getCategorySvgMarkup(poi.category, 11, catStyle.accent);

  const scaleTransform = isHighlighted ? "scale(1.18)" : "scale(1)";
  const boxShadow = isHighlighted
    ? `0 0 0 4px ${dayColor}40, 0 8px 20px rgba(0, 0, 0, 0.28)`
    : "0 4px 12px rgba(0, 0, 0, 0.22)";
  const opacity = isGhost ? 0.16 : 1;
  const pointerEvents = isGhost ? "none" : "auto";

  const interiorHtml = imageKey
    ? `
      <img
        src="${escapeHtmlAttr(imageKey)}"
        alt=""
        style="width: 100%; height: 100%; object-fit: cover; display: block;"
        onerror="this.style.display='none'; if (this.nextElementSibling) { this.nextElementSibling.style.display='flex'; }"
      />
      <div style="
        display: none;
        width: 100%;
        height: 100%;
        background-color: ${catStyle.pastelBg};
        align-items: center;
        justify-content: center;
      ">${mainSvg}</div>
    `
    : `
      <div style="
        display: flex;
        width: 100%;
        height: 100%;
        background-color: ${catStyle.pastelBg};
        align-items: center;
        justify-content: center;
      ">${mainSvg}</div>
    `;

  const icon = L.divIcon({
    className: "itinerary-medallion-marker",
    html: `
      <div style="
        position: relative;
        width: 44px;
        height: 44px;
        border-radius: 14px;
        border: 3px solid ${dayColor};
        background-color: #ffffff;
        box-shadow: ${boxShadow};
        transform: ${scaleTransform};
        opacity: ${opacity};
        pointer-events: ${pointerEvents};
        transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, opacity 0.2s ease;
        cursor: ${isGhost ? "default" : "pointer"};
        user-select: none;
      ">
        <div style="
          width: 100%;
          height: 100%;
          border-radius: 11px;
          overflow: hidden;
        ">
          ${interiorHtml}
        </div>

        <div style="
          position: absolute;
          top: -8px;
          left: -8px;
          width: 20px;
          height: 20px;
          border-radius: 9999px;
          background-color: ${dayColor};
          color: #ffffff;
          font-weight: 700;
          font-size: 11px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1.5px solid #ffffff;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.3);
        ">${stepNumberInDay}</div>

        <div style="
          position: absolute;
          bottom: -6px;
          right: -6px;
          width: 20px;
          height: 20px;
          border-radius: 9999px;
          background-color: #ffffff;
          border: 1.5px solid #CBD5E1;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 5px rgba(15, 23, 42, 0.22);
        ">${badgeSvg}</div>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -24],
  });

  medallionIconCache.set(cacheKey, icon);
  return icon;
}

const chevronIconCache = new Map<string, L.DivIcon>();

function getDirectionalChevronIcon(params: {
  angleDeg: number;
  color: string;
  isGhost: boolean;
  isSelected?: boolean;
  isInteractive?: boolean;
  edgeKey?: string;
}): L.DivIcon {
  const {
    angleDeg,
    color,
    isGhost,
    isSelected = false,
    isInteractive = false,
    edgeKey = "",
  } = params;
  const roundedAngle = Math.round(angleDeg);
  const cacheKey = `${roundedAngle}|${color}|${isGhost ? 1 : 0}|${isSelected ? 1 : 0}|${isInteractive ? 1 : 0}|${edgeKey}`;
  const cached = chevronIconCache.get(cacheKey);
  if (cached) return cached;

  const opacity = isGhost ? 0.16 : 1;
  const ringShadow = isSelected
    ? "0 0 0 4px rgba(37, 99, 235, 0.35), 0 4px 12px rgba(15, 23, 42, 0.45)"
    : "0 2px 6px rgba(15, 23, 42, 0.28)";
  const size = isSelected ? 28 : 22;
  const borderWidth = isSelected ? 3 : 2;
  const pointerEvents = isInteractive && !isGhost ? "auto" : "none";
  const cursor =
    isInteractive && !isGhost ? (isSelected ? "grab" : "pointer") : "default";

  const icon = L.divIcon({
    className: "itinerary-route-chevron",
    html: `
      <div
        ${edgeKey ? `data-edge-key="${escapeHtmlAttr(edgeKey)}"` : ""}
        style="
          width: ${size}px;
          height: ${size}px;
          box-sizing: border-box;
          border-radius: 9999px;
          background-color: #ffffff;
          border: ${borderWidth}px solid ${color};
          box-shadow: ${ringShadow};
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: ${opacity};
          pointer-events: ${pointerEvents};
          cursor: ${cursor};
          user-select: none;
          transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.2s ease;
        "
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          style="display: block; overflow: visible;"
          aria-hidden="true"
        >
          <g transform="rotate(${roundedAngle} 9 9)">
            <path
              d="M 6.4 4.8 L 12.6 9 L 6.4 13.2 L 8.1 9 Z"
              fill="${color}"
            />
          </g>
        </svg>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

  chevronIconCache.set(cacheKey, icon);
  return icon;
}

interface QuadraticBezierResult {
  points: [number, number][];
  midpoint: [number, number];
  angleDeg: number;
  showChevron: boolean;
}

function buildQuadraticBezier(
  from: [number, number],
  to: [number, number],
  samples = 24,
  sagittaRatio = DEFAULT_CURVE_RATIO
): QuadraticBezierResult {
  const [lat1, lng1] = from;
  const [lat2, lng2] = to;

  const geoDist = Math.hypot(lat2 - lat1, lng2 - lng1);
  if (geoDist < 1e-7) {
    return {
      points: [from, to],
      midpoint: from,
      angleDeg: 0,
      showChevron: false,
    };
  }

  const crs = L.CRS.EPSG3857;
  const p0 = crs.project(L.latLng(lat1, lng1));
  const p2 = crs.project(L.latLng(lat2, lng2));

  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 1e-3) {
    return {
      points: [from, to],
      midpoint: from,
      angleDeg: 0,
      showChevron: false,
    };
  }

  const sagitta = sagittaRatio * dist;
  const perpX = -dy / dist;
  const perpY = dx / dist;

  const ctrlX = (p0.x + p2.x) / 2 + sagitta * perpX;
  const ctrlY = (p0.y + p2.y) / 2 + sagitta * perpY;

  const points: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const oneMinusT = 1 - t;
    const x =
      oneMinusT * oneMinusT * p0.x +
      2 * oneMinusT * t * ctrlX +
      t * t * p2.x;
    const y =
      oneMinusT * oneMinusT * p0.y +
      2 * oneMinusT * t * ctrlY +
      t * t * p2.y;
    const latLng = crs.unproject(L.point(x, y));
    points.push([latLng.lat, latLng.lng]);
  }

  const midX = 0.25 * p0.x + 0.5 * ctrlX + 0.25 * p2.x;
  const midY = 0.25 * p0.y + 0.5 * ctrlY + 0.25 * p2.y;
  const midLatLng = crs.unproject(L.point(midX, midY));

  const angleDeg = (Math.atan2(-dy, dx) * 180) / Math.PI;

  return {
    points,
    midpoint: [midLatLng.lat, midLatLng.lng],
    angleDeg,
    showChevron: geoDist > 0.0006,
  };
}

function computeCurveRatioFromPointer(
  from: [number, number],
  to: [number, number],
  pointerLatLng: L.LatLng
): number {
  const crs = L.CRS.EPSG3857;
  const p0 = crs.project(L.latLng(from[0], from[1]));
  const p2 = crs.project(L.latLng(to[0], to[1]));
  const pm = crs.project(pointerLatLng);

  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-3) return DEFAULT_CURVE_RATIO;

  const perpX = -dy / dist;
  const perpY = dx / dist;

  const midX = (p0.x + p2.x) / 2;
  const midY = (p0.y + p2.y) / 2;

  const signedSagitta = (pm.x - midX) * perpX + (pm.y - midY) * perpY;
  const ratio = (2 * signedSagitta) / dist;
  return Math.max(-0.9, Math.min(0.9, ratio));
}

interface ResolvedStep {
  item: ItineraryItem;
  day: ItineraryDay;
  poi: Poi;
  dayColor: string;
  stepNumberInDay: number;
  position: [number, number];
  occurrenceIndex: number;
  totalOccurrences: number;
}

interface DayGroup {
  day: ItineraryDay;
  dayColor: string;
  steps: ResolvedStep[];
}

interface RouteSegment {
  id: string;
  edgeKey: string;
  type: "intra" | "inter";
  dayId: string;
  nextDayId?: string;
  baseColor: string;
  color: string;
  from: [number, number];
  to: [number, number];
  curveRatio: number;
  bezier: QuadraticBezierResult;
}

interface GeoBreadcrumbItem {
  key: string;
  label: string;
  onClick?: () => void;
}

type FocusRequest =
  | { type: "all"; ts: number }
  | { type: "days"; dayIds: string[]; ts: number }
  | { type: "step"; step: ResolvedStep; ts: number }
  | { type: "deselect"; itemId?: string; ts: number };

interface RouteCurveControllerProps {
  selectedEdgeKey: string | null;
  draggingEdgeKey: string | null;
  editableSegments: RouteSegment[];
  onStartDrag: (edgeKey: string) => void;
  onUpdateDraftCurve: (edgeKey: string, ratio: number) => void;
  onCommitDrag: (edgeKey: string, ratio: number) => void;
  onResetEdgeCurve: (edgeKey: string) => void;
  onCancelSelection: () => void;
}

function RouteCurveController({
  selectedEdgeKey,
  draggingEdgeKey,
  editableSegments,
  onStartDrag,
  onUpdateDraftCurve,
  onCommitDrag,
  onResetEdgeCurve,
  onCancelSelection,
}: RouteCurveControllerProps) {
  const map = useMap();
  const draftRatioRef = useRef<number | null>(null);

  useEffect(() => {
    if (!draggingEdgeKey) {
      draftRatioRef.current = null;
      map.dragging.enable();
      return;
    }

    const seg = editableSegments.find((s) => s.edgeKey === draggingEdgeKey);
    if (!seg) return;

    map.dragging.disable();
    const container = map.getContainer();
    const prevCursor = container.style.cursor;
    container.style.cursor = "grabbing";

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const point = L.point(e.clientX - rect.left, e.clientY - rect.top);
      const latLng = map.containerPointToLatLng(point);
      const nextRatio = computeCurveRatioFromPointer(seg.from, seg.to, latLng);
      draftRatioRef.current = nextRatio;
      onUpdateDraftCurve(draggingEdgeKey, nextRatio);
    };

    const handleMouseUp = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const point = L.point(e.clientX - rect.left, e.clientY - rect.top);
      const latLng = map.containerPointToLatLng(point);
      const finalRatio =
        draftRatioRef.current ??
        computeCurveRatioFromPointer(seg.from, seg.to, latLng);
      onCommitDrag(draggingEdgeKey, finalRatio);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      map.dragging.enable();
      container.style.cursor = prevCursor;
    };
  }, [
    draggingEdgeKey,
    editableSegments,
    map,
    onUpdateDraftCurve,
    onCommitDrag,
  ]);

  useEffect(() => {
    if (!selectedEdgeKey || draggingEdgeKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCancelSelection();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedEdgeKey, draggingEdgeKey, onCancelSelection]);

  useEffect(() => {
    const container = map.getContainer();

    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const chevronEl = target?.closest("[data-edge-key]") as HTMLElement | null;
      const edgeKey = chevronEl?.getAttribute("data-edge-key") ?? null;

      if (selectedEdgeKey && edgeKey === selectedEdgeKey) {
        e.preventDefault();
        e.stopPropagation();
        onResetEdgeCurve(selectedEdgeKey);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || !selectedEdgeKey) return;
      const target = e.target as HTMLElement | null;
      const chevronEl = target?.closest("[data-edge-key]") as HTMLElement | null;
      const edgeKey = chevronEl?.getAttribute("data-edge-key");
      if (edgeKey === selectedEdgeKey) {
        onStartDrag(selectedEdgeKey);
      }
    };

    container.addEventListener("contextmenu", handleContextMenu, true);
    container.addEventListener("mousedown", handleMouseDown, true);

    return () => {
      container.removeEventListener("contextmenu", handleContextMenu, true);
      container.removeEventListener("mousedown", handleMouseDown, true);
    };
  }, [map, selectedEdgeKey, onResetEdgeCurve, onStartDrag]);

  return null;
}

interface MapControllerProps {
  open: boolean;
  isSidebarOpen: boolean;
  isNightMode: boolean;
  baseLayer: BaseMapLayer;
  allSteps: ResolvedStep[];
  dayGroups: DayGroup[];
  focusRequest: FocusRequest | null;
  onFocusHandled: () => void;
  markerRefs: React.MutableRefObject<Record<string, L.Marker | null>>;
}

function MapController({
  open,
  isSidebarOpen,
  isNightMode,
  baseLayer,
  allSteps,
  dayGroups,
  focusRequest,
  onFocusHandled,
  markerRefs,
}: MapControllerProps) {
  const map = useMap();
  const hasInitialFittedRef = useRef(false);
  const pendingStepCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = map.getContainer();
    container.classList.toggle(
      "dark-osm-tiles",
      isNightMode && baseLayer === "osm"
    );
  }, [map, isNightMode, baseLayer]);

  useEffect(() => {
    if (!open && pendingStepCleanupRef.current) {
      pendingStepCleanupRef.current();
      pendingStepCleanupRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      hasInitialFittedRef.current = false;
      return;
    }

    const t1 = setTimeout(() => map.invalidateSize(), 60);
    const t2 = setTimeout(() => map.invalidateSize(), 220);
    const t3 = setTimeout(() => map.invalidateSize(), 400);

    const container = map.getContainer();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && container) {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      observer.observe(container);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      observer?.disconnect();
    };
  }, [open, map]);

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize({ animate: true });
    }, 240);
    return () => clearTimeout(timer);
  }, [isSidebarOpen, map]);

  useEffect(() => {
    if (!open || hasInitialFittedRef.current) return;
    hasInitialFittedRef.current = true;

    const timer = setTimeout(() => {
      map.invalidateSize();
      if (allSteps.length === 1) {
        map.setView(allSteps[0].position, 14);
      } else if (allSteps.length > 1) {
        const bounds = L.latLngBounds(allSteps.map((s) => s.position));
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [70, 70], maxZoom: 15 });
        }
      } else {
        map.setView([36.5, 138], 6);
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [open, allSteps, map]);

  useEffect(() => {
    if (!focusRequest) return;

    if (pendingStepCleanupRef.current) {
      pendingStepCleanupRef.current();
      pendingStepCleanupRef.current = null;
    }

    if (focusRequest.type === "deselect") {
      if (focusRequest.itemId) {
        markerRefs.current[focusRequest.itemId]?.closePopup();
      }
      map.closePopup();
      onFocusHandled();
      return;
    }

    if (focusRequest.type === "all") {
      map.closePopup();
      if (allSteps.length === 1) {
        map.flyTo(allSteps[0].position, 14, { duration: 0.85 });
      } else if (allSteps.length > 1) {
        const bounds = L.latLngBounds(allSteps.map((s) => s.position));
        if (bounds.isValid()) {
          map.flyToBounds(bounds, {
            padding: [70, 70],
            maxZoom: 15,
            duration: 0.85,
          });
        }
      } else {
        map.flyTo([36.5, 138], 6, { duration: 0.85 });
      }
      onFocusHandled();
      return;
    }

    if (focusRequest.type === "days") {
      map.closePopup();
      const targetSet = new Set(focusRequest.dayIds);
      const matchingSteps = dayGroups
        .filter((g) => targetSet.has(g.day.id))
        .flatMap((g) => g.steps);

      if (matchingSteps.length === 1) {
        map.flyTo(matchingSteps[0].position, 14, { duration: 0.85 });
      } else if (matchingSteps.length > 1) {
        const bounds = L.latLngBounds(matchingSteps.map((s) => s.position));
        if (bounds.isValid()) {
          map.flyToBounds(bounds, {
            padding: [75, 75],
            maxZoom: 15,
            duration: 0.85,
          });
        }
      }
      onFocusHandled();
      return;
    }

    if (focusRequest.type === "step") {
      const targetStep = focusRequest.step;
      const targetLatLng = L.latLng(targetStep.position);
      const isAlreadyCentered =
        map.getZoom() === 15 && map.getCenter().distanceTo(targetLatLng) < 10;

      let settled = false;
      let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

      const openTargetPopup = () => {
        if (settled) return;
        settled = true;
        if (fallbackTimer !== null) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        map.off("moveend", openTargetPopup);
        pendingStepCleanupRef.current = null;

        requestAnimationFrame(() => {
          const marker = markerRefs.current[targetStep.item.id];
          if (marker) {
            marker.openPopup();
          }
        });
      };

      pendingStepCleanupRef.current = () => {
        settled = true;
        if (fallbackTimer !== null) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        map.off("moveend", openTargetPopup);
      };

      if (isAlreadyCentered) {
        fallbackTimer = setTimeout(openTargetPopup, 60);
      } else {
        map.once("moveend", openTargetPopup);
        fallbackTimer = setTimeout(openTargetPopup, 850);
        map.flyTo(targetStep.position, 15, { duration: 0.75 });
      }

      onFocusHandled();
    }
  }, [focusRequest, allSteps, dayGroups, map, markerRefs, onFocusHandled]);

  return null;
}

export interface ItineraryMapModalProps {
  open: boolean;
  onClose: () => void;
  itineraryId: string;
}

export function ItineraryMapModal({
  open,
  onClose,
  itineraryId,
}: ItineraryMapModalProps) {
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const {
    t,
    getGeoName,
    getPoiName,
    getItineraryName,
    getDayTitle,
    getItineraryItemNotes,
  } = useTranslation();

  const itineraries = useItineraryStore((state) => state.itineraries);
  const days = useItineraryStore((state) => state.days);
  const items = useItineraryStore((state) => state.items);
  const setInterDayCurveOffset = useItineraryStore(
    (state) => state.setInterDayCurveOffset
  );

  const pois = useGeoStore((state) => state.pois);
  const regions = useGeoStore((state) => state.regions);
  const prefectures = useGeoStore((state) => state.prefectures);
  const cities = useGeoStore((state) => state.cities);
  const wards = useGeoStore((state) => state.wards);
  const districts = useGeoStore((state) => state.districts);
  const hiddenNodeIds = useGeoStore((state) => state.hiddenNodeIds);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);

  const [baseLayer, setBaseLayer] = useState<BaseMapLayer>("vector");
  const [mapMode, setMapMode] = useState<"category" | "geography">("category");
  const [showInterDayLinks, setShowInterDayLinks] = useState<boolean>(true);

  const [selectedGeoRegionId, setSelectedGeoRegionId] = useState<string | null>(null);
  const [selectedGeoPrefectureId, setSelectedGeoPrefectureId] = useState<string | null>(null);
  const [selectedGeoCityId, setSelectedGeoCityId] = useState<string | null>(null);
  const [selectedGeoWardId, setSelectedGeoWardId] = useState<string | null>(null);
  const [selectedGeoDistrictId, setSelectedGeoDistrictId] = useState<string | null>(null);
  const [focusedPrefectureId, setFocusedPrefectureId] = useState<string | null>(null);
  const [geoZoomTarget, setGeoZoomTarget] = useState<GeoZoomTarget | null>(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  // Multi-sélection par checkbox dans "Filtrer par journées" (vide = Tous les jours)
  const [selectedDayIds, setSelectedDayIds] = useState<string[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const [selectedEdgeKey, setSelectedEdgeKey] = useState<string | null>(null);
  const [draggingEdgeKey, setDraggingEdgeKey] = useState<string | null>(null);
  const [draftCurveOffsets, setDraftCurveOffsets] = useState<Record<string, number>>({});

  const markerRefs = useRef<Record<string, L.Marker | null>>({});
  const timelineItemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const timelineDayRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (open) {
      setSelectedDayIds([]);
      setSelectedItemId(null);
      setHoveredItemId(null);
      setSelectedEdgeKey(null);
      setDraggingEdgeKey(null);
      setDraftCurveOffsets({});
      setSelectedGeoRegionId(null);
      setSelectedGeoPrefectureId(null);
      setSelectedGeoCityId(null);
      setSelectedGeoWardId(null);
      setSelectedGeoDistrictId(null);
    }
  }, [open, itineraryId]);

  const selectedDaySet = useMemo(() => new Set(selectedDayIds), [selectedDayIds]);
  const hasDayFilter = selectedDayIds.length > 0;

  const itinerary = useMemo(
    () => itineraries.find((it) => it.id === itineraryId),
    [itineraries, itineraryId]
  );

  const hiddenSets = useMemo(() => {
    return getEffectiveHiddenSets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getEffectiveHiddenSets, hiddenNodeIds, regions, prefectures, cities, wards, districts, pois]);

  const poiMap = useMemo(() => {
    return new Map<string, Poi>(pois.map((p) => [p.id, p]));
  }, [pois]);

  const sortedDays = useMemo(() => {
    return days
      .filter((d) => d.itineraryId === itineraryId)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  }, [days, itineraryId]);

  const { dayGroups, allSteps } = useMemo(() => {
    const { hiddenPoiIds } = hiddenSets;

    const rawOrderedEntries: {
      day: ItineraryDay;
      item: ItineraryItem;
      poi: Poi;
      dayColor: string;
      stepNumberInDay: number;
    }[] = [];

    const totalOccurrencesByPoi = new Map<string, number>();

    for (const day of sortedDays) {
      const dayColor = getDayColor(day.dayNumber);
      const dayItems = items
        .filter((i) => i.dayId === day.id && !hiddenPoiIds.has(i.poiId))
        .sort((a, b) => a.order - b.order);

      let stepCounter = 0;
      for (const item of dayItems) {
        const poi = poiMap.get(item.poiId);
        if (
          !poi ||
          typeof poi.latitude !== "number" ||
          typeof poi.longitude !== "number" ||
          isNaN(poi.latitude) ||
          isNaN(poi.longitude)
        ) {
          continue;
        }
        stepCounter += 1;
        rawOrderedEntries.push({
          day,
          item,
          poi,
          dayColor,
          stepNumberInDay: stepCounter,
        });
        totalOccurrencesByPoi.set(
          poi.id,
          (totalOccurrencesByPoi.get(poi.id) || 0) + 1
        );
      }
    }

    const OFFSET_RADIUS_DEG = 0.00018;
    const seenOccurrencesByPoi = new Map<string, number>();
    const stepsByDayId = new Map<string, ResolvedStep[]>();
    const flatSteps: ResolvedStep[] = [];

    for (const entry of rawOrderedEntries) {
      const { day, item, poi, dayColor, stepNumberInDay } = entry;
      const occurrenceIndex = seenOccurrencesByPoi.get(poi.id) || 0;
      seenOccurrencesByPoi.set(poi.id, occurrenceIndex + 1);
      const totalOccurrences = totalOccurrencesByPoi.get(poi.id) || 1;

      let lat = poi.latitude;
      let lng = poi.longitude;

      if (occurrenceIndex > 0) {
        const siblingCount = Math.max(1, totalOccurrences - 1);
        const angle =
          ((occurrenceIndex - 1) * 2 * Math.PI) / siblingCount + Math.PI / 6;
        lat = poi.latitude + OFFSET_RADIUS_DEG * Math.sin(angle);
        lng = poi.longitude + OFFSET_RADIUS_DEG * Math.cos(angle);
      }

      const resolved: ResolvedStep = {
        item,
        day,
        poi,
        dayColor,
        stepNumberInDay,
        position: [lat, lng],
        occurrenceIndex,
        totalOccurrences,
      };

      flatSteps.push(resolved);
      const existingList = stepsByDayId.get(day.id) || [];
      existingList.push(resolved);
      stepsByDayId.set(day.id, existingList);
    }

    const groups: DayGroup[] = sortedDays.map((day) => ({
      day,
      dayColor: getDayColor(day.dayNumber),
      steps: stepsByDayId.get(day.id) || [],
    }));

    return { dayGroups: groups, allSteps: flatSteps };
  }, [sortedDays, items, hiddenSets, poiMap]);

  const activeItineraryPois = useMemo(() => {
    const map = new Map<string, Poi>();
    for (const step of allSteps) {
      map.set(step.poi.id, step.poi);
    }
    return Array.from(map.values());
  }, [allSteps]);

  const savedCurveOffsets = itinerary?.interDayCurveOffsets ?? {};

  const { intraDaySegments, interDaySegments } = useMemo(() => {
    const intra: RouteSegment[] = [];
    const inter: RouteSegment[] = [];

    const resolveRatio = (edgeKey: string) => {
      if (Object.prototype.hasOwnProperty.call(draftCurveOffsets, edgeKey)) {
        return draftCurveOffsets[edgeKey];
      }
      if (Object.prototype.hasOwnProperty.call(savedCurveOffsets, edgeKey)) {
        return savedCurveOffsets[edgeKey];
      }
      return DEFAULT_CURVE_RATIO;
    };

    const nonEmptyGroups = dayGroups.filter((g) => g.steps.length > 0);

    for (let gIdx = 0; gIdx < nonEmptyGroups.length; gIdx++) {
      const group = nonEmptyGroups[gIdx];

      for (let i = 0; i < group.steps.length - 1; i++) {
        const fromStep = group.steps[i];
        const toStep = group.steps[i + 1];
        const edgeKey = `${group.day.id}:step:${fromStep.item.id}->${toStep.item.id}`;
        const curveRatio = resolveRatio(edgeKey);
        const isSelected =
          selectedEdgeKey === edgeKey || draggingEdgeKey === edgeKey;

        intra.push({
          id: `intra-${edgeKey}`,
          edgeKey,
          type: "intra",
          dayId: group.day.id,
          baseColor: group.dayColor,
          color: isSelected ? SELECTED_ROUTE_COLOR : group.dayColor,
          from: fromStep.position,
          to: toStep.position,
          curveRatio,
          bezier: buildQuadraticBezier(
            fromStep.position,
            toStep.position,
            24,
            curveRatio
          ),
        });
      }

      if (gIdx < nonEmptyGroups.length - 1) {
        const nextGroup = nonEmptyGroups[gIdx + 1];
        const lastStepOfDay = group.steps[group.steps.length - 1];
        const firstStepOfNextDay = nextGroup.steps[0];
        const edgeKey = `${group.day.id}->${nextGroup.day.id}`;
        const curveRatio = resolveRatio(edgeKey);
        const isSelected =
          selectedEdgeKey === edgeKey || draggingEdgeKey === edgeKey;

        inter.push({
          id: `inter-${edgeKey}`,
          edgeKey,
          type: "inter",
          dayId: group.day.id,
          nextDayId: nextGroup.day.id,
          baseColor: DEFAULT_INTER_DAY_COLOR,
          color: isSelected ? SELECTED_ROUTE_COLOR : DEFAULT_INTER_DAY_COLOR,
          from: lastStepOfDay.position,
          to: firstStepOfNextDay.position,
          curveRatio,
          bezier: buildQuadraticBezier(
            lastStepOfDay.position,
            firstStepOfNextDay.position,
            24,
            curveRatio
          ),
        });
      }
    }

    return { intraDaySegments: intra, interDaySegments: inter };
  }, [
    dayGroups,
    draftCurveOffsets,
    savedCurveOffsets,
    selectedEdgeKey,
    draggingEdgeKey,
  ]);

  const editableSegments = useMemo(
    () => [
      ...intraDaySegments,
      ...(showInterDayLinks ? interDaySegments : []),
    ],
    [intraDaySegments, interDaySegments, showInterDayLinks]
  );

  const handleStartDrag = useCallback((edgeKey: string) => {
    setDraggingEdgeKey(edgeKey);
  }, []);

  const handleUpdateDraftCurve = useCallback((edgeKey: string, ratio: number) => {
    setDraftCurveOffsets((prev) => ({ ...prev, [edgeKey]: ratio }));
  }, []);

  const handleCommitDrag = useCallback(
    async (edgeKey: string, ratio: number) => {
      setDraggingEdgeKey(null);
      setSelectedEdgeKey(null);
      setDraftCurveOffsets((prev) => {
        const next = { ...prev };
        delete next[edgeKey];
        return next;
      });
      await setInterDayCurveOffset(itineraryId, edgeKey, ratio);
    },
    [itineraryId, setInterDayCurveOffset]
  );

  const handleResetEdgeCurve = useCallback(
    async (edgeKey: string) => {
      setDraggingEdgeKey(null);
      setSelectedEdgeKey(null);
      setDraftCurveOffsets((prev) => {
        const next = { ...prev };
        delete next[edgeKey];
        return next;
      });
      await setInterDayCurveOffset(itineraryId, edgeKey, null);
    },
    [itineraryId, setInterDayCurveOffset]
  );

  const handleCancelEdgeSelection = useCallback(() => {
    setDraggingEdgeKey(null);
    setSelectedEdgeKey(null);
    setDraftCurveOffsets({});
  }, []);

  const handleSelectAllDays = () => {
    setSelectedDayIds([]);
    setSelectedItemId(null);
    setFocusRequest({ type: "all", ts: Date.now() });
  };

  const handleToggleDayCheckbox = (dayId: string) => {
    setSelectedItemId(null);
    const exists = selectedDaySet.has(dayId);
    const nextIds = exists
      ? selectedDayIds.filter((id) => id !== dayId)
      : [...selectedDayIds, dayId];

    setSelectedDayIds(nextIds);

    if (nextIds.length === 0) {
      setFocusRequest({ type: "all", ts: Date.now() });
    } else {
      setFocusRequest({ type: "days", dayIds: nextIds, ts: Date.now() });
      const dayEl = timelineDayRefs.current[dayId];
      if (dayEl) {
        dayEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  };

  // Comportement exclusif conservé pour la frise chronologique
  const handleTimelineExclusiveDayClick = (dayId: string) => {
    setSelectedItemId(null);
    const isAlreadyExclusive =
      selectedDayIds.length === 1 && selectedDayIds[0] === dayId;

    if (isAlreadyExclusive) {
      setSelectedDayIds([]);
      setFocusRequest({ type: "all", ts: Date.now() });
      return;
    }

    setSelectedDayIds([dayId]);
    setFocusRequest({ type: "days", dayIds: [dayId], ts: Date.now() });
    const dayEl = timelineDayRefs.current[dayId];
    if (dayEl) {
      dayEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleTimelineStepClick = (step: ResolvedStep) => {
    if (selectedItemId === step.item.id) {
      setSelectedItemId(null);
      setFocusRequest({
        type: "deselect",
        itemId: step.item.id,
        ts: Date.now(),
      });
      return;
    }

    setSelectedItemId(step.item.id);
    if (hasDayFilter) {
      setSelectedDayIds([step.day.id]);
    }
    setFocusRequest({ type: "step", step, ts: Date.now() });
  };

  const handleMarkerClick = (step: ResolvedStep) => {
    setSelectedItemId(step.item.id);
    const el = timelineItemRefs.current[step.item.id];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const handleSelectGeoRegion = useCallback((regionId: string | null) => {
    setSelectedGeoRegionId(regionId);
    setSelectedGeoPrefectureId(null);
    setSelectedGeoCityId(null);
    setSelectedGeoWardId(null);
    setSelectedGeoDistrictId(null);
  }, []);

  const handleSelectPrefectureFromLegend = useCallback(
    (regionId: string, prefectureId: string) => {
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

  const handleFocusHandled = useCallback(() => {
    setFocusRequest(null);
  }, []);

  const geoBreadcrumbItems = useMemo<GeoBreadcrumbItem[]>(() => {
    const effectivePrefId = selectedGeoPrefectureId;
    const effectiveRegionId =
      selectedGeoRegionId ||
      (effectivePrefId
        ? prefectures.find((p) => p.id === effectivePrefId)?.regionId
        : null);

    if (!effectiveRegionId) return [];

    const crumbs: GeoBreadcrumbItem[] = [
      {
        key: "all-regions",
        label: t("map.allRegions"),
        onClick: () => {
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

    const region = regions.find((r) => r.id === effectiveRegionId);
    if (region) {
      crumbs.push({
        key: `region-${region.id}`,
        label: getGeoName(region),
        onClick: () => {
          setSelectedGeoRegionId(region.id);
          setSelectedGeoPrefectureId(null);
          setSelectedGeoCityId(null);
          setSelectedGeoWardId(null);
          setSelectedGeoDistrictId(null);
          setGeoZoomTarget({ type: "region", regionId: region.id, ts: Date.now() });
        },
      });
    }

    if (effectivePrefId) {
      const pref = prefectures.find((p) => p.id === effectivePrefId);
      if (pref) {
        crumbs.push({
          key: `pref-${pref.id}`,
          label: getGeoName(pref),
          onClick: () => {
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

    if (!isTokyo && selectedGeoCityId) {
      const city = cities.find((c) => c.id === selectedGeoCityId);
      if (city) {
        crumbs.push({
          key: `city-${city.id}`,
          label: getGeoName(city),
        });
      }
    }

    if (isTokyo && selectedGeoWardId) {
      const ward = wards.find((w) => w.id === selectedGeoWardId);
      if (ward) {
        crumbs.push({
          key: `ward-${ward.id}`,
          label: getGeoName(ward),
        });
      }
    }

    return crumbs;
  }, [
    selectedGeoRegionId,
    selectedGeoPrefectureId,
    selectedGeoCityId,
    selectedGeoWardId,
    regions,
    prefectures,
    cities,
    wards,
    getGeoName,
    t,
  ]);

  const svgRenderer = useMemo(
    () => (typeof window !== "undefined" ? L.svg({ padding: 2 }) : undefined),
    []
  );

  if (!itinerary) return null;

  const daysCountLabel =
    sortedDays.length <= 1
      ? t("itinerary.dayCountOne", { count: sortedDays.length })
      : t("itinerary.dayCountMany", { count: sortedDays.length });

  const stepsCountLabel =
    allSteps.length <= 1
      ? t("itinerary.stepCountOne", { count: allSteps.length })
      : t("itinerary.stepCountMany", { count: allSteps.length });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="max-w-[1800px]"
      className="w-[96vw] h-[92vh] flex flex-col bg-[#FBF7F0] border-slate-300 dark:bg-[#121721] dark:border-slate-700 dark:text-[#F3EFE6]"
      contentClassName="p-0 flex-1 min-h-0 flex flex-col overflow-hidden dark:bg-[#121721] dark:text-[#F3EFE6]"
    >
      {/* En-tête de la modale */}
      <div className="shrink-0 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6 py-3 dark:border-slate-800 dark:bg-[#161C28]/95">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer dark:border-slate-700 dark:bg-[#1E2736] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-[#F3EFE6]"
            title={
              isSidebarOpen
                ? t("itinerary.collapseTimeline")
                : t("itinerary.expandTimeline")
            }
            aria-label={
              isSidebarOpen
                ? t("itinerary.collapseTimeline")
                : t("itinerary.expandTimeline")
            }
          >
            {isSidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-5 bg-[#C53D43] rounded-full shrink-0 dark:bg-[#F07A7F]" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate dark:text-[#F3EFE6]">
              {getItineraryName(itinerary)}
            </h2>
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#C53D43] shrink-0 dark:bg-[#C53D43]/15 dark:border-[#E05258]/35 dark:text-[#F48A8F]">
              {t("itinerary.itineraryMapBtn")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 bg-[#FBF7F0] border border-slate-200/90 px-3 py-1.5 rounded-lg dark:bg-[#18202C] dark:border-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
              <Calendar className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
              {daysCountLabel}
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
              <MapPin className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
              {stepsCountLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer dark:border-slate-700 dark:bg-[#1E2736] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-[#F3EFE6]"
            aria-label={t("itinerary.closeMapAria")}
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">{t("itinerary.close")}</span>
          </button>
        </div>
      </div>

      {/* Corps principal */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* PANNEAU LATÉRAL */}
        <aside
          className={cn(
            "z-[1001] flex flex-col border-r border-slate-200 bg-[#FBF7F0] transition-all duration-200 ease-out shrink-0 overflow-hidden dark:border-slate-800 dark:bg-[#121721]",
            "absolute inset-y-0 left-0 md:static shadow-2xl md:shadow-none",
            isSidebarOpen
              ? "w-[320px] sm:w-[340px] opacity-100"
              : "w-0 opacity-0 pointer-events-none border-r-0"
          )}
        >
          <div className="shrink-0 border-b border-slate-200/90 bg-white/90 p-3 space-y-2 dark:border-slate-800 dark:bg-[#161C28]">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              <span className="flex items-center gap-1.5">
                <ListOrdered className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
                {t("itinerary.filterByDay")}
              </span>
              {hasDayFilter && (
                <span className="text-[10px] font-medium text-slate-500 normal-case dark:text-slate-400">
                  {t("itinerary.ghostModeActive")}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-0.5">
              <label
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border select-none",
                  !hasDayFilter
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs dark:bg-[#C53D43] dark:border-[#C53D43]"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:bg-[#1E2736] dark:text-slate-200 dark:border-slate-700 dark:hover:border-slate-600 dark:hover:bg-[#263244]"
                )}
              >
                <input
                  type="checkbox"
                  checked={!hasDayFilter}
                  onChange={handleSelectAllDays}
                  className="h-3 w-3 rounded accent-[#C53D43] dark:accent-[#F07A7F] cursor-pointer"
                />
                <span>{t("itinerary.allDays")}</span>
              </label>

              {dayGroups.map((group) => {
                const isEmpty = group.steps.length === 0;
                const isSelected = selectedDaySet.has(group.day.id);
                const dayTitle = getDayTitle(group.day);
                const dayShortLabel = t("itinerary.dayShort", {
                  number: group.day.dayNumber,
                });
                const groupStepsLabel =
                  group.steps.length <= 1
                    ? t("itinerary.stepCountOne", { count: group.steps.length })
                    : t("itinerary.stepCountMany", { count: group.steps.length });

                return (
                  <label
                    key={group.day.id}
                    style={
                      isEmpty
                        ? undefined
                        : isSelected
                        ? {
                            backgroundColor: group.dayColor,
                            borderColor: group.dayColor,
                            color: "#ffffff",
                          }
                        : {
                            borderColor: `${group.dayColor}66`,
                            color: group.dayColor,
                            backgroundColor: isNightMode ? "#1E2736" : "#ffffff",
                          }
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-all select-none",
                      isEmpty
                        ? "bg-slate-100 border-slate-200 text-slate-400 opacity-50 cursor-not-allowed dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-500"
                        : isSelected
                        ? "shadow-xs scale-[1.02] cursor-pointer"
                        : "hover:bg-slate-50 cursor-pointer dark:hover:bg-slate-700/60"
                    )}
                    title={
                      isEmpty
                        ? t("itinerary.dayPillEmptyTitle", { day: dayShortLabel })
                        : t("itinerary.dayPillTitle", {
                            day: dayShortLabel,
                            title: dayTitle,
                            steps: groupStepsLabel,
                          })
                    }
                  >
                    <input
                      type="checkbox"
                      disabled={isEmpty}
                      checked={isSelected}
                      onChange={() => handleToggleDayCheckbox(group.day.id)}
                      style={
                        !isEmpty && isSelected
                          ? { accentColor: "#ffffff" }
                          : !isEmpty
                          ? { accentColor: group.dayColor }
                          : undefined
                      }
                      className={cn(
                        "h-3 w-3 rounded",
                        isEmpty ? "cursor-not-allowed" : "cursor-pointer"
                      )}
                    />
                    <span>{dayShortLabel}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {allSteps.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-white/70 dark:border-slate-700 dark:bg-[#18202C]/70">
                <MapPin className="h-7 w-7 text-slate-300 mb-2 dark:text-slate-600" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t("itinerary.noVisibleStepsTitle")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1 dark:text-slate-500">
                  {t("itinerary.noVisibleStepsDesc")}
                </p>
              </div>
            ) : (
              dayGroups.map((group) => {
                const isDayDimmed =
                  hasDayFilter && !selectedDaySet.has(group.day.id);
                const dayTitle = getDayTitle(group.day);
                const groupStepsLabel =
                  group.steps.length <= 1
                    ? t("itinerary.stepCountOne", { count: group.steps.length })
                    : t("itinerary.stepCountMany", { count: group.steps.length });

                return (
                  <div
                    key={group.day.id}
                    ref={(el) => {
                      timelineDayRefs.current[group.day.id] = el;
                    }}
                    className={cn(
                      "rounded-2xl border bg-white/95 p-3 shadow-2xs transition-opacity duration-200 dark:bg-[#1E2736]/95 dark:shadow-black/20",
                      isDayDimmed
                        ? "border-slate-200/70 opacity-50 hover:opacity-90 dark:border-slate-700"
                        : "border-slate-200/90 opacity-100 dark:border-slate-700"
                    )}
                  >
                    <button
                      type="button"
                      disabled={group.steps.length === 0}
                      onClick={() => handleTimelineExclusiveDayClick(group.day.id)}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-100 text-left dark:border-slate-700",
                        group.steps.length > 0 ? "cursor-pointer" : "cursor-default"
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          style={{ backgroundColor: group.dayColor }}
                          className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-bold text-white shrink-0"
                        >
                          {t("itinerary.dayShort", { number: group.day.dayNumber })}
                        </span>
                        <span className="text-xs font-bold text-slate-800 truncate dark:text-[#F3EFE6]">
                          {dayTitle}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-slate-400 shrink-0 dark:text-slate-500">
                        {groupStepsLabel}
                      </span>
                    </button>

                    {group.steps.length === 0 ? (
                      <p className="text-[11px] italic text-slate-400 py-1 px-1 dark:text-slate-500">
                        {t("itinerary.dayWithoutSteps")}
                      </p>
                    ) : (
                      <div className="relative pl-3 space-y-2">
                        {group.steps.length > 1 && (
                          <div
                            aria-hidden="true"
                            style={{ backgroundColor: `${group.dayColor}40` }}
                            className="absolute left-[21px] top-4 bottom-4 w-0.5 rounded-full"
                          />
                        )}

                        {group.steps.map((step) => {
                          const isSelected = selectedItemId === step.item.id;
                          const isHovered = hoveredItemId === step.item.id;
                          const poiDisplayName = getPoiName(step.poi);
                          const displayNotes = getItineraryItemNotes(step.item);
                          const catColor =
                            categoryColors[step.poi.category] || categoryColors.other;

                          return (
                            <div
                              key={step.item.id}
                              ref={(el) => {
                                timelineItemRefs.current[step.item.id] = el;
                              }}
                              onClick={() => handleTimelineStepClick(step)}
                              onMouseEnter={() => setHoveredItemId(step.item.id)}
                              onMouseLeave={() =>
                                setHoveredItemId((prev) =>
                                  prev === step.item.id ? null : prev
                                )
                              }
                              title={
                                isSelected
                                  ? t("itinerary.clickToDeselect")
                                  : t("itinerary.centerAndShowPoi", {
                                      name: poiDisplayName,
                                    })
                              }
                              style={
                                isSelected
                                  ? {
                                      borderColor: group.dayColor,
                                      backgroundColor: `${group.dayColor}0D`,
                                    }
                                  : undefined
                              }
                              className={cn(
                                "group relative flex items-start gap-2.5 rounded-xl border p-2 transition-all cursor-pointer",
                                isSelected
                                  ? "shadow-xs"
                                  : isHovered
                                  ? "border-slate-300 bg-slate-50/90 dark:border-slate-600 dark:bg-slate-700/60"
                                  : "border-transparent hover:border-slate-200 hover:bg-slate-50/70 dark:hover:border-slate-700 dark:hover:bg-slate-700/40"
                              )}
                            >
                              <div
                                style={{ backgroundColor: group.dayColor }}
                                className="relative z-10 mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ring-2 ring-white shadow-2xs dark:ring-[#1E2736]"
                              >
                                {step.stepNumberInDay}
                              </div>

                              <div
                                className={cn(
                                  "relative h-10 w-10 rounded-xl overflow-hidden shrink-0 border flex items-center justify-center",
                                  catColor.bg,
                                  catColor.border
                                )}
                              >
                                {step.poi.imageUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={step.poi.imageUrl}
                                    alt={poiDisplayName}
                                    className="h-full w-full object-cover"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLElement).style.display =
                                        "none";
                                    }}
                                  />
                                ) : (
                                  <CategoryIcon
                                    category={step.poi.category}
                                    className={cn("h-4 w-4", catColor.text)}
                                  />
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-slate-800 group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white truncate">
                                  {poiDisplayName}
                                </p>

                                <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <CategoryIcon
                                    category={step.poi.category}
                                    className="h-3 w-3 text-slate-400 dark:text-slate-500"
                                  />
                                  <span className="truncate">
                                    {t(`categories.${step.poi.category}`)}
                                  </span>
                                  {step.totalOccurrences > 1 && (
                                    <span className="ml-auto text-[10px] font-medium px-1.5 py-0 rounded bg-slate-100 text-slate-500 shrink-0 dark:bg-slate-700 dark:text-slate-300">
                                      #{step.occurrenceIndex + 1}
                                    </span>
                                  )}
                                </div>

                                {displayNotes && displayNotes.trim().length > 0 && (
                                  <div className="mt-1 flex items-center gap-1 text-[11px] text-amber-800/90 bg-amber-50/80 border border-amber-200/60 rounded-md px-1.5 py-0.5 dark:bg-amber-950/35 dark:border-amber-800/60 dark:text-amber-200">
                                    <FileText className="h-2.5 w-2.5 text-amber-600 shrink-0 dark:text-amber-400" />
                                    <span className="italic truncate">
                                      {displayNotes}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* ZONE CARTE INTERACTIVE LEAFLET */}
        <div className="relative z-0 flex-1 min-w-0 h-full">
          {/* Barre d'outils flottante */}
          <div
            data-map-ui="true"
            className="absolute top-3.5 left-3.5 right-3.5 z-[1000] flex flex-wrap items-center gap-2 pointer-events-none"
          >
            <div
              role="group"
              aria-label={t("map.baseLayerAria")}
              className="pointer-events-auto inline-flex items-center bg-white/95 backdrop-blur-xs p-1 rounded-xl shadow-lg border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700 dark:shadow-black/30"
            >
              <button
                type="button"
                onClick={() => setBaseLayer("vector")}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  baseLayer === "vector"
                    ? "bg-slate-800 text-white shadow-xs dark:bg-[#F07A7F] dark:text-[#121721]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-700/60"
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{t("map.layerVector")}</span>
              </button>

              <button
                type="button"
                onClick={() => setBaseLayer("osm")}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  baseLayer === "osm"
                    ? "bg-slate-800 text-white shadow-xs dark:bg-[#F07A7F] dark:text-[#121721]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-700/60"
                )}
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>{t("map.layerOsm")}</span>
              </button>

              <button
                type="button"
                onClick={() => setBaseLayer("satellite")}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  baseLayer === "satellite"
                    ? "bg-slate-800 text-white shadow-xs dark:bg-[#F07A7F] dark:text-[#121721]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-700/60"
                )}
              >
                <Satellite className="h-3.5 w-3.5" />
                <span>{t("map.layerSatellite")}</span>
              </button>
            </div>

            <div
              role="group"
              aria-label={t("map.displayModeAria")}
              className="pointer-events-auto inline-flex items-center bg-white/95 backdrop-blur-xs p-1 rounded-xl shadow-lg border border-slate-200 dark:bg-[#18202C]/95 dark:border-slate-700 dark:shadow-black/30"
            >
              <button
                type="button"
                onClick={() => {
                  setMapMode("category");
                  handleSelectGeoRegion(null);
                }}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  mapMode === "category"
                    ? "bg-[#C53D43] text-white shadow-xs dark:bg-[#F07A7F] dark:text-[#121721]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-700/60"
                )}
              >
                <Tags className="h-3.5 w-3.5" />
                <span>{t("itinerary.modeCategoriesShort")}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMapMode("geography");
                  handleSelectGeoRegion(null);
                }}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  mapMode === "geography"
                    ? "bg-[#C53D43] text-white shadow-xs dark:bg-[#F07A7F] dark:text-[#121721]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-700/60"
                )}
              >
                <Globe2 className="h-3.5 w-3.5" />
                <span>{t("itinerary.modeGeographyShort")}</span>
              </button>
            </div>

            <label
              className="pointer-events-auto inline-flex items-center gap-2
              bg-white/95 dark:bg-[#18202C]/95
              backdrop-blur-xs px-3 py-2 rounded-xl shadow-lg
              border border-slate-200 dark:border-slate-700
              text-xs font-semibold text-slate-700 dark:text-slate-400
              hover:bg-white dark:hover:bg-[#1E2736]
              cursor-pointer select-none transition-colors"
            >
              <input
                type="checkbox"
                checked={showInterDayLinks}
                onChange={(e) => {
                  setShowInterDayLinks(e.target.checked);
                  if (!e.target.checked) {
                    handleCancelEdgeSelection();
                  }
                }}
                className="rounded text-[#C53D43] dark:accent-[#F07A7F] focus:ring-[#C53D43] cursor-pointer"
              />
              <Route className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>{t("itinerary.interDayLinks")}</span>
            </label>
          </div>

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
            doubleClickZoom={false}
            style={{ backgroundColor: isNightMode ? "#121721" : "#dce8f2" }}
            className={cn(
              "w-full h-full rounded-none",
              isNightMode && baseLayer === "osm" && "dark-osm-tiles"
            )}
          >
            {baseLayer === "osm" && (
              <TileLayer
                key="itinerary-osm-tiles"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            )}

            {baseLayer === "satellite" && (
              <TileLayer
                key="itinerary-satellite-tiles"
                attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
            )}

            <ZoomControl position="bottomleft" />

            <MapController
              open={open}
              isSidebarOpen={isSidebarOpen}
              isNightMode={isNightMode}
              baseLayer={baseLayer}
              allSteps={allSteps}
              dayGroups={dayGroups}
              focusRequest={focusRequest}
              onFocusHandled={handleFocusHandled}
              markerRefs={markerRefs}
            />

            <RouteCurveController
              selectedEdgeKey={selectedEdgeKey}
              draggingEdgeKey={draggingEdgeKey}
              editableSegments={editableSegments}
              onStartDrag={handleStartDrag}
              onUpdateDraftCurve={handleUpdateDraftCurve}
              onCommitDrag={handleCommitDrag}
              onResetEdgeCurve={handleResetEdgeCurve}
              onCancelSelection={handleCancelEdgeSelection}
            />

            <GeographyOverlay
              mapMode={mapMode}
              baseLayer={baseLayer}
              regions={regions}
              prefectures={prefectures}
              cities={cities}
              wards={wards}
              activePois={activeItineraryPois}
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

            <Pane name="itinerary-routes-pane" style={{ zIndex: 450 }}>
              {showInterDayLinks &&
                interDaySegments.map((seg) => {
                  const isGhost =
                    hasDayFilter &&
                    !(
                      selectedDaySet.has(seg.dayId) ||
                      (seg.nextDayId ? selectedDaySet.has(seg.nextDayId) : false)
                    );
                  const isSelected =
                    selectedEdgeKey === seg.edgeKey ||
                    draggingEdgeKey === seg.edgeKey;

                  return (
                    <React.Fragment key={seg.id}>
                      {isSelected && (
                        <Polyline
                          positions={seg.bezier.points}
                          pane="itinerary-routes-pane"
                          interactive={false}
                          pathOptions={{
                            color: SELECTED_ROUTE_COLOR,
                            weight: 10,
                            opacity: 0.28,
                            lineCap: "round",
                          }}
                        />
                      )}
                      <Polyline
                        positions={seg.bezier.points}
                        pane="itinerary-routes-pane"
                        interactive={false}
                        pathOptions={{
                          color: seg.color,
                          weight: isSelected ? 4.5 : 2.5,
                          dashArray: isSelected ? "8, 6" : "6, 8",
                          opacity: isGhost ? 0.16 : isSelected ? 0.95 : 0.75,
                          lineCap: "round",
                        }}
                      />
                    </React.Fragment>
                  );
                })}

              {intraDaySegments.map((seg) => {
                const isGhost =
                  hasDayFilter && !selectedDaySet.has(seg.dayId);
                const isSelected =
                  selectedEdgeKey === seg.edgeKey ||
                  draggingEdgeKey === seg.edgeKey;

                return (
                  <React.Fragment key={seg.id}>
                    {isSelected && (
                      <Polyline
                        positions={seg.bezier.points}
                        pane="itinerary-routes-pane"
                        interactive={false}
                        pathOptions={{
                          color: SELECTED_ROUTE_COLOR,
                          weight: 11,
                          opacity: 0.28,
                          lineCap: "round",
                          lineJoin: "round",
                        }}
                      />
                    )}
                    <Polyline
                      positions={seg.bezier.points}
                      pane="itinerary-routes-pane"
                      interactive={false}
                      pathOptions={{
                        color:
                          isNightMode && baseLayer === "vector" ? "#18202C" : "#ffffff",
                        weight: 6.5,
                        opacity: isGhost ? 0.16 : 0.85,
                        lineCap: "round",
                        lineJoin: "round",
                      }}
                    />
                    <Polyline
                      positions={seg.bezier.points}
                      pane="itinerary-routes-pane"
                      interactive={false}
                      pathOptions={{
                        color: seg.color,
                        weight: isSelected ? 5 : 4,
                        opacity: isGhost ? 0.16 : 0.95,
                        lineCap: "round",
                        lineJoin: "round",
                      }}
                    />
                  </React.Fragment>
                );
              })}
            </Pane>

            <Pane name="itinerary-chevrons-pane" style={{ zIndex: 480 }}>
              {showInterDayLinks &&
                interDaySegments.map((seg) => {
                  if (!seg.bezier.showChevron) return null;
                  const isGhost =
                    hasDayFilter &&
                    !(
                      selectedDaySet.has(seg.dayId) ||
                      (seg.nextDayId ? selectedDaySet.has(seg.nextDayId) : false)
                    );
                  const isSelected =
                    selectedEdgeKey === seg.edgeKey ||
                    draggingEdgeKey === seg.edgeKey;
                  return (
                    <Marker
                      key={`chevron-${seg.id}-${isSelected ? "sel" : "idle"}-${seg.color}`}
                      position={seg.bezier.midpoint}
                      pane="itinerary-chevrons-pane"
                      icon={getDirectionalChevronIcon({
                        angleDeg: seg.bezier.angleDeg,
                        color: seg.color,
                        isGhost,
                        isSelected,
                        isInteractive: true,
                        edgeKey: seg.edgeKey,
                      })}
                      interactive={!isGhost}
                      zIndexOffset={isSelected ? 500 : 150}
                      eventHandlers={{
                        dblclick: (e) => {
                          L.DomEvent.stopPropagation(e);
                          if (!isGhost) {
                            setSelectedEdgeKey(seg.edgeKey);
                          }
                        },
                      }}
                    />
                  );
                })}

              {intraDaySegments.map((seg) => {
                if (!seg.bezier.showChevron) return null;
                const isGhost =
                  hasDayFilter && !selectedDaySet.has(seg.dayId);
                const isSelected =
                  selectedEdgeKey === seg.edgeKey ||
                  draggingEdgeKey === seg.edgeKey;
                return (
                  <Marker
                    key={`chevron-${seg.id}-${isSelected ? "sel" : "idle"}-${seg.color}`}
                    position={seg.bezier.midpoint}
                    pane="itinerary-chevrons-pane"
                    icon={getDirectionalChevronIcon({
                      angleDeg: seg.bezier.angleDeg,
                      color: seg.color,
                      isGhost,
                      isSelected,
                      isInteractive: true,
                      edgeKey: seg.edgeKey,
                    })}
                    interactive={!isGhost}
                    zIndexOffset={isSelected ? 520 : 220}
                    eventHandlers={{
                      dblclick: (e) => {
                        L.DomEvent.stopPropagation(e);
                        if (!isGhost) {
                          setSelectedEdgeKey(seg.edgeKey);
                        }
                      },
                    }}
                  />
                );
              })}
            </Pane>

            <Pane name="itinerary-markers-pane" style={{ zIndex: 620 }}>
              {allSteps.map((step, globalIdx) => {
                const isGhost =
                  hasDayFilter && !selectedDaySet.has(step.day.id);
                const isHighlighted =
                  !isGhost &&
                  (selectedItemId === step.item.id ||
                    hoveredItemId === step.item.id);

                const icon = getHybridMedallionIcon({
                  poi: step.poi,
                  dayColor: step.dayColor,
                  stepNumberInDay: step.stepNumberInDay,
                  isHighlighted,
                  isGhost,
                });

                const zIndexOffset = isHighlighted
                  ? 1000
                  : isGhost
                  ? 100
                  : 300 + globalIdx;

                return (
                  <Marker
                    key={step.item.id}
                    ref={(marker) => {
                      markerRefs.current[step.item.id] = marker;
                    }}
                    position={step.position}
                    pane="itinerary-markers-pane"
                    icon={icon}
                    interactive={!isGhost}
                    zIndexOffset={zIndexOffset}
                    eventHandlers={{
                      click: () => {
                        if (!isGhost) {
                          handleMarkerClick(step);
                        }
                      },
                      mouseover: () => {
                        if (!isGhost) {
                          setHoveredItemId(step.item.id);
                        }
                      },
                      mouseout: () => {
                        setHoveredItemId((prev) =>
                          prev === step.item.id ? null : prev
                        );
                      },
                      popupclose: () => {
                        setSelectedItemId((prev) =>
                          prev === step.item.id ? null : prev
                        );
                      },
                    }}
                  >
                    <Popup
                      pane="popupPane"
                      className="custom-leaflet-popup"
                      minWidth={300}
                      maxWidth={380}
                    >
                      <PoiPopupContent
                        poi={step.poi}
                        dayBadge={{
                          label: t("itinerary.dayStepBadge", {
                            day: step.day.dayNumber,
                            step: step.stepNumberInDay,
                          }),
                          color: step.dayColor,
                        }}
                        itineraryNote={getItineraryItemNotes(step.item)}
                      />
                    </Popup>
                  </Marker>
                );
              })}
            </Pane>
          </LeafletMapContainer>

          {/* Fil d'Ariane interactif en Mode Géographie */}
          {mapMode === "geography" && geoBreadcrumbItems.length > 0 && (
            <nav
              aria-label={t("map.geoBreadcrumbAria")}
              data-map-ui="true"
              className="absolute bottom-2.5 left-14 z-[1000] max-w-[calc(100%-340px)] bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-lg shadow-md border border-slate-200 text-xs text-slate-700 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap dark:bg-[#18202C]/95 dark:border-slate-700 dark:text-slate-300 dark:shadow-black/30"
              onClick={(e) => e.stopPropagation()}
            >
              {geoBreadcrumbItems.map((crumb, index) => {
                const isLast = index === geoBreadcrumbItems.length - 1;
                return (
                  <React.Fragment key={crumb.key}>
                    {index > 0 && (
                      <span className="text-slate-400 select-none dark:text-slate-600">→</span>
                    )}
                    {isLast || !crumb.onClick ? (
                      <span className="font-semibold text-[#C53D43]">
                        {crumb.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="text-slate-600 hover:text-[#C53D43] hover:underline transition-colors cursor-pointer dark:text-slate-400 dark:hover:text-[#F07A7F]"
                      >
                        {crumb.label}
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
              activePois={activeItineraryPois}
              hiddenSets={hiddenSets}
              selectedRegionId={selectedGeoRegionId}
              onSelectRegion={handleSelectGeoRegion}
              onSelectPrefecture={handleSelectPrefectureFromLegend}
            />
          )}
        </div>
      </div>
    </Dialog>
  );
}

export default ItineraryMapModal;