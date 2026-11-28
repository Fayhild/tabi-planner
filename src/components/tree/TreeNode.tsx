"use client";

import * as React from "react";
import {
  ChevronRight,
  ChevronDown,
  Eye,
  Edit2,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { TreeNodeData, Poi } from "@/types";
import { useGeoStore } from "@/store/useGeoStore";
import { CategoryIcon, CategoryBadge } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PriorityBadge } from "@/components/shared/PriorityBadge";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export type TreeLocateTarget =
  | { type: "region"; id: string }
  | { type: "prefecture"; id: string }
  | { type: "city"; id: string }
  | { type: "ward"; id: string }
  | { type: "district"; id: string }
  | { type: "poi"; poi: Poi };

interface TreeNodeProps {
  node: TreeNodeData;
  depth?: number;
  onEditPoi?: (poi: Poi) => void;
  onSelectPoi?: (poi: Poi) => void;
  onEditCity?: (cityId: string) => void;
  onLocateNode?: (target: TreeLocateTarget) => void;
  defaultExpanded?: boolean;
}

function countPois(node: TreeNodeData): number {
  if (node.type === "poi") return 1;
  if (!node.children || node.children.length === 0) return 0;
  return node.children.reduce((acc, child) => acc + countPois(child), 0);
}

export function TreeNode({
  node,
  depth = 0,
  onEditPoi,
  onSelectPoi,
  onEditCity,
  onLocateNode,
  defaultExpanded = false,
}: TreeNodeProps) {
  const toggleHideNode = useGeoStore((state) => state.toggleHideNode);
  const searchQuery = useGeoStore((state) => state.searchQuery);
  const { t, getGeoName, getPoiName, getPoiDescription, locale } = useTranslation();

  const [isManualOpen, setIsManualOpen] = React.useState<boolean | null>(null);
  const [showPoiDetails, setShowPoiDetails] = React.useState(false);

  React.useEffect(() => {
    setIsManualOpen(null);
  }, [searchQuery]);

  const isSearchActive = Boolean(searchQuery && searchQuery.trim().length > 0);
  const isOpen = isSearchActive
    ? isManualOpen !== null
      ? isManualOpen
      : true
    : isManualOpen !== null
    ? isManualOpen
    : defaultExpanded;

  const hasChildren = Boolean(node.children && node.children.length > 0);
  const poiCount = React.useMemo(() => countPois(node), [node]);

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren) {
      setIsManualOpen(!isOpen);
    }
  };

  const handleToggleHidden = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleHideNode(node.id);
  };

  const handleLocate = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.type === "poi" && node.poi) {
      onLocateNode?.({ type: "poi", poi: node.poi });
      onSelectPoi?.(node.poi);
      return;
    }

    if (
      node.type === "region" ||
      node.type === "prefecture" ||
      node.type === "city" ||
      node.type === "ward" ||
      node.type === "district"
    ) {
      onLocateNode?.({ type: node.type, id: node.id });
    }
  };

  const getTypeBadge = () => {
    switch (node.type) {
      case "region":
        return (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-red-100 text-[#C53D43] dark:bg-[#C53D43]/20 dark:text-[#F48A8F]">
            {t("tree.nodeTypeRegion")}
          </span>
        );
      case "prefecture":
        return (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 dark:bg-slate-700/80 dark:text-slate-200">
            {t("tree.nodeTypePrefecture")}
          </span>
        );
      case "ward":
        return (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
            {t("tree.nodeTypeWard")}
          </span>
        );
      case "district":
        return (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-500/20 dark:text-purple-300">
            {t("tree.nodeTypeDistrict")}
          </span>
        );
      case "city":
        return (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300">
            {t("tree.nodeTypeCity")}
          </span>
        );
      default:
        return null;
    }
  };

  // ----------------------------------------------------
  // Render POI Node
  // ----------------------------------------------------
  if (node.type === "poi" && node.poi) {
    const poi = node.poi;
    const poiName = getPoiName(poi);
    const poiDescription = getPoiDescription(poi);

    return (
      <div className="group select-none">
        <div
          style={{ paddingLeft: `${depth * 18 + 12}px` }}
          onClick={() => {
            setShowPoiDetails((prev) => !prev);
          }}
          className="flex items-center justify-between py-1.5 pr-3 text-sm rounded-md transition-colors cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800/70"
        >
          {/* Left: Icon + Name */}
          <div className="flex items-center gap-2 min-w-0 mr-2">
            <div className="p-1 rounded bg-slate-100 text-slate-700 group-hover:bg-white group-hover:shadow-xs dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-slate-700 transition-all shrink-0">
              <CategoryIcon category={poi.category} className="h-3.5 w-3.5" />
            </div>
            <span className="font-medium truncate text-slate-800 dark:text-[#F3EFE6] text-xs sm:text-sm">
              {poiName}
            </span>
          </div>

          {/* Right: Status & Priority badges + Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <StatusBadge status={poi.status} className="scale-90 sm:scale-100" />
            <PriorityBadge priority={poi.priority} className="scale-90 sm:scale-100" />

            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
              <button
                type="button"
                onClick={handleToggleHidden}
                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-xs dark:hover:bg-slate-700 dark:hover:text-white transition-all cursor-pointer"
                title={t("tree.hidePoi")}
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleLocate}
                className="rounded p-1 text-slate-400 hover:bg-white hover:text-[#C53D43] hover:shadow-xs dark:hover:bg-slate-700 dark:hover:text-[#F07A7F] transition-all cursor-pointer"
                title={t("tree.locateOnMap")}
              >
                <MapPin className="h-3.5 w-3.5" />
              </button>
              {onEditPoi && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditPoi(poi);
                  }}
                  className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-xs dark:hover:bg-slate-700 dark:hover:text-white transition-all cursor-pointer"
                  title={t("tree.editPoi")}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* POI Expanded Details */}
        {showPoiDetails && (
          <div
            style={{ marginLeft: `${depth * 18 + 28}px` }}
            className="my-1.5 mr-3 rounded-lg border border-slate-200 bg-white p-3 shadow-xs text-xs space-y-2 animate-in fade-in duration-200 dark:border-slate-700/80 dark:bg-[#141A25]"
          >
            {poi.imageUrl && (
              <div className="relative h-28 w-full overflow-hidden rounded-md bg-slate-100 dark:bg-slate-800 mb-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={poi.imageUrl}
                  alt={poiName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                  }}
                />
              </div>
            )}

            <div className="flex items-center gap-1.5 flex-wrap">
              <CategoryBadge category={poi.category} showIcon={true} />
              <StatusBadge status={poi.status} showIcon={true} />
              <PriorityBadge priority={poi.priority} showIcon={true} />
            </div>

            {poiDescription && (
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {poiDescription}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 gap-2 text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1 text-[11px]">
                <MapPin className="h-3 w-3 text-[#C53D43] dark:text-[#F07A7F]" />
                <span>
                  {poi.latitude.toFixed(4)}, {poi.longitude.toFixed(4)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLocate}
                  className="text-xs text-[#C53D43] dark:text-[#F07A7F] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <span>{t("tree.centerOnMap")}</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
                {onEditPoi && (
                  <button
                    type="button"
                    onClick={() => onEditPoi(poi)}
                    className="text-xs text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white font-medium cursor-pointer"
                  >
                    {t("common.edit")}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Render Container Nodes (Region, Prefecture, City, Ward, District)
  // ----------------------------------------------------
  const primaryName = getGeoName(node);
  const secondaryName =
    locale === "ja" ? (node.nameJa ? node.name : undefined) : node.nameJa;

  return (
    <div className="select-none">
      <div
        style={{ paddingLeft: `${depth * 16 + 4}px` }}
        onClick={handleToggleExpand}
        className={cn(
          "group flex items-center justify-between py-1.5 pr-2.5 rounded-md transition-colors cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800/60",
          node.type === "region" && "font-semibold text-slate-900 bg-slate-50/50 dark:text-[#F3EFE6] dark:bg-slate-800/35 my-0.5",
          node.type === "prefecture" && "font-medium text-slate-800 dark:text-slate-100",
          node.type === "city" && "text-slate-700 dark:text-slate-200",
          node.type === "ward" && "text-slate-700 dark:text-slate-200",
          node.type === "district" && "text-slate-600 dark:text-slate-300 text-xs"
        )}
      >
        {/* Left: Chevron + Primary Name + Secondary Name + Badge */}
        <div className="flex items-center gap-1.5 min-w-0 mr-2">
          {hasChildren ? (
            <button
              type="button"
              onClick={handleToggleExpand}
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
              aria-label={isOpen ? t("tree.collapse") : t("tree.expand")}
            >
              {isOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="w-5 shrink-0" />
          )}

          <span
            className={cn(
              "truncate",
              node.type === "region" && "text-sm font-bold text-slate-900 dark:text-[#F3EFE6]",
              node.type === "prefecture" && "text-sm font-semibold text-slate-800 dark:text-slate-100",
              (node.type === "city" || node.type === "ward") && "text-xs sm:text-sm font-medium",
              node.type === "district" && "text-xs font-normal"
            )}
          >
            {primaryName}
          </span>

          {secondaryName && (
            <span className="text-[11px] text-slate-400 dark:text-slate-400 shrink-0 font-normal">
              {secondaryName}
            </span>
          )}

          <div className="hidden sm:inline-block shrink-0">{getTypeBadge()}</div>
        </div>

        {/* Right: Actions + Child count */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleHidden}
              className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-xs dark:hover:bg-slate-700 dark:hover:text-white transition-all cursor-pointer"
              title={t("tree.hideNode")}
            >
              <Eye className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleLocate}
              className="rounded p-1 text-slate-400 hover:bg-white hover:text-[#C53D43] hover:shadow-xs dark:hover:bg-slate-700 dark:hover:text-[#F07A7F] transition-all cursor-pointer"
              title={t("tree.locateOnMap")}
            >
              <MapPin className="h-3.5 w-3.5" />
            </button>

            {node.type === "city" && onEditCity && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditCity(node.id);
                }}
                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-800 hover:shadow-xs dark:hover:bg-slate-700 dark:hover:text-white transition-all cursor-pointer"
                title={t("tree.editCity")}
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {poiCount > 0 && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors",
                node.type === "region"
                  ? "bg-red-50 text-[#C53D43] dark:bg-[#C53D43]/20 dark:text-[#F48A8F]"
                  : "bg-slate-100 text-slate-600 group-hover:bg-white dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-slate-700"
              )}
            >
              {poiCount}
            </span>
          )}
        </div>
      </div>

      {/* Children list */}
      {isOpen && hasChildren && node.children && (
        <div className="relative border-l border-slate-200/60 dark:border-slate-700/60 ml-3.5 pl-0.5">
          {node.children.map((childNode) => (
            <TreeNode
              key={childNode.id}
              node={childNode}
              depth={depth + 1}
              onEditPoi={onEditPoi}
              onSelectPoi={onSelectPoi}
              onEditCity={onEditCity}
              onLocateNode={onLocateNode}
              defaultExpanded={defaultExpanded}
            />
          ))}
        </div>
      )}
    </div>
  );
}