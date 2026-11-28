"use client";

import React, { useState } from "react";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ItineraryDay, ItineraryItem, Poi } from "@/types";
import { useGeoStore } from "@/store/useGeoStore";
import { useItineraryStore } from "@/store/useItineraryStore";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PoiPicker } from "@/components/itinerary/PoiPicker";
import { Button } from "@/components/ui/button";
import { PriorityBadge } from "@/components/shared/PriorityBadge";
import { useTranslation } from "@/hooks/useTranslation";
import {
  GripVertical,
  Trash2,
  Plus,
  Edit2,
  Check,
  X,
  FileText,
  MapPin,
} from "lucide-react";

interface SortablePoiItemProps {
  item: ItineraryItem;
  index: number;
  poi?: Poi;
  onRemove: (itemId: string) => void;
  onUpdateNotes: (itemId: string, notes: string) => void;
  onSelectPoi?: (poi: Poi, item: ItineraryItem) => void;
}

function SortablePoiItem({
  item,
  index,
  poi,
  onRemove,
  onUpdateNotes,
  onSelectPoi,
}: SortablePoiItemProps) {
  const { t, getPoiName, getItineraryItemNotes } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    data: {
      type: "item",
      item,
    },
  });

  const displayNotes = getItineraryItemNotes(item);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState(displayNotes);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const handleSaveNotes = () => {
    onUpdateNotes(item.id, notesValue);
    setIsEditingNotes(false);
  };

  const handleCancelNotes = () => {
    setNotesValue(displayNotes);
    setIsEditingNotes(false);
  };

  const handleCardClick = () => {
    if (poi && onSelectPoi) {
      onSelectPoi(poi, item);
    }
  };

  const poiDisplayName = poi ? getPoiName(poi) : "";

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={handleCardClick}
      className={`group relative rounded-xl border bg-white p-3 shadow-xs transition-all dark:bg-[#1E2736] dark:shadow-black/20 ${
        isDragging
          ? "border-[#C53D43] shadow-md z-30 dark:border-[#F07A7F]"
          : poi
          ? "border-slate-200/90 hover:border-[#C53D43]/40 hover:shadow-sm cursor-pointer dark:border-slate-700 dark:hover:border-[#F07A7F]/50"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm dark:border-slate-700 dark:hover:border-slate-600"
      }`}
    >
      <div className="flex items-start gap-2">
        {/* Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="mt-0.5 p-1 -ml-1 text-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing rounded hover:bg-slate-100 transition-colors dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700/70"
          title={t("itinerary.dragToReorder")}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {/* Index Badge */}
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700 dark:bg-slate-700/80 dark:text-slate-200">
          {index + 1}
        </div>

        {/* POI Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1.5">
            <h5
              className={`text-xs font-semibold text-slate-800 truncate transition-colors dark:text-[#F3EFE6] ${
                poi ? "group-hover:text-[#C53D43] dark:group-hover:text-[#F07A7F]" : ""
              }`}
              title={poiDisplayName || t("itinerary.unknownPlace")}
            >
              {poi ? poiDisplayName : t("itinerary.deletedPlace")}
            </h5>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(item.id);
              }}
              className="text-slate-300 hover:text-red-600 p-0.5 rounded opacity-0 dark:text-slate-500 dark:hover:text-red-400 group-hover:opacity-100 transition-opacity cursor-pointer"
              title={t("itinerary.removeFromDay")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {poi && (
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span className="flex items-center gap-1 text-[10px] text-slate-500 font-medium dark:text-slate-400">
                <CategoryIcon category={poi.category} className="h-3 w-3 text-[#C53D43] dark:text-[#F07A7F]" />
                <span>{t(`categories.${poi.category}`)}</span>
              </span>
              <StatusBadge status={poi.status} showIcon={false} className="py-0 px-1.5 text-[9px]" />
              <PriorityBadge priority={poi.priority} showIcon={true} className="py-0 px-1.5 text-[9px]" />
            </div>
          )}

          {/* Notes display & inline editing */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700"
          >
            {isEditingNotes ? (
              <div className="space-y-1.5">
                <textarea
                  value={notesValue}
                  onChange={(e) => setNotesValue(e.target.value)}
                  placeholder={t("itinerary.notesPlaceholder")}
                  rows={2}
                  className="w-full text-xs p-1.5 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-[#C53D43] text-slate-700 resize-none dark:border-slate-600 dark:bg-[#121721] dark:text-[#F3EFE6] dark:placeholder:text-slate-500"
                  autoFocus
                />
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={handleCancelNotes}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded dark:text-slate-500 dark:hover:text-slate-200"
                    title={t("itinerary.cancel")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="flex items-center gap-1 px-2 py-0.5 bg-[#C53D43] text-white rounded text-[11px] font-medium hover:bg-[#9E2F34]"
                  >
                    <Check className="h-3 w-3" />
                    <span>{t("itinerary.validate")}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => {
                  setNotesValue(displayNotes);
                  setIsEditingNotes(true);
                }}
                className="group/note flex items-center justify-between text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer rounded px-1.5 py-1 hover:bg-slate-50 transition-colors dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-700/50"
                title={t("itinerary.editNotesTitle")}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <FileText className="h-3 w-3 text-slate-400 shrink-0 dark:text-slate-500" />
                  <span className={displayNotes ? "italic truncate" : "text-slate-400 dark:text-slate-500"}>
                    {displayNotes || t("itinerary.addNotePlaceholder")}
                  </span>
                </div>
                <Edit2 className="h-2.5 w-2.5 text-slate-400 opacity-0 group-hover/note:opacity-100 shrink-0 dark:text-slate-500" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface DayColumnProps {
  day: ItineraryDay;
  items: ItineraryItem[];
  regionScope?: string[];
  allItineraryPoiIds?: string[];
  onSelectPoi?: (poi: Poi, item: ItineraryItem, day: ItineraryDay) => void;
}

export function DayColumn({
  day,
  items,
  regionScope = [],
  allItineraryPoiIds = [],
  onSelectPoi,
}: DayColumnProps) {
  const { t, getDayTitle } = useTranslation();
  const pois = useGeoStore((state) => state.pois);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);
  const updateDay = useItineraryStore((state) => state.updateDay);
  const deleteDay = useItineraryStore((state) => state.deleteDay);
  const addItemToDay = useItineraryStore((state) => state.addItemToDay);
  const removeItem = useItineraryStore((state) => state.removeItem);

  const displayTitle = getDayTitle(day);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(displayTitle);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    active,
    over,
  } = useSortable({
    id: day.id,
    data: {
      type: "day",
      day,
    },
  });

  const columnStyle: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const isDraggingItem = active?.data.current?.type === "item";
  const isItemOverColumn =
    isDraggingItem &&
    (over?.id === day.id || over?.data.current?.item?.dayId === day.id);

  const poiMap = React.useMemo(() => {
    return new Map<string, Poi>(pois.map((p) => [p.id, p]));
  }, [pois]);

  const handleSaveTitle = async () => {
    const trimmed = titleValue.trim();
    if (trimmed && trimmed !== displayTitle) {
      await updateDay(day.id, { title: trimmed });
    } else {
      setTitleValue(displayTitle);
    }
    setIsEditingTitle(false);
  };

  const handleKeyDownTitle = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSaveTitle();
    } else if (e.key === "Escape") {
      setTitleValue(displayTitle);
      setIsEditingTitle(false);
    }
  };

  const handleAddPoiFromPicker = async (poiId: string) => {
    if (items.some((i) => i.poiId === poiId)) return;
    await addItemToDay(day.id, poiId);
  };

  const handleUpdateNotes = async (itemId: string, notes: string) => {
    const dbInstance = (await import("@/lib/db")).db;
    await dbInstance.itineraryItems.update(itemId, { notes });
    useItineraryStore.setState((state) => ({
      items: state.items.map((i) => (i.id === itemId ? { ...i, notes } : i)),
    }));
  };

  const handleDeleteColumn = async () => {
    await deleteDay(day.id);
    setIsConfirmDeleteOpen(false);
  };

  const { hiddenPoiIds } = getEffectiveHiddenSets();
  const sortedItems = [...items].sort((a, b) => a.order - b.order);
  const visibleItems = sortedItems.filter((item) => !hiddenPoiIds.has(item.poiId));
  const itemIds = visibleItems.map((item) => item.id);
  const dayPoiIds = React.useMemo(() => items.map((item) => item.poiId), [items]);

  const placeCountLabel =
    visibleItems.length <= 1
      ? t("itinerary.placeCountOne", { count: visibleItems.length })
      : t("itinerary.placeCountMany", { count: visibleItems.length });

  return (
    <div
      ref={setNodeRef}
      style={columnStyle}
      className={`flex h-full w-80 shrink-0 flex-col rounded-2xl bg-white border shadow-sm overflow-hidden select-none dark:bg-[#18202C] dark:shadow-black/20 ${
        isDragging
          ? "border-dashed border-[#C53D43] z-20 dark:border-[#F07A7F]"
          : "border-slate-200 dark:border-slate-700"
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/75 px-4 py-3 dark:border-slate-700 dark:bg-[#1E2736]">
        {/* Day Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="mr-1.5 -ml-1.5 p-1 text-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing rounded-md hover:bg-slate-200/70 transition-colors shrink-0 touch-none dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700/70"
          title={t("itinerary.dragToReorder")}
          aria-label={t("itinerary.dragToReorder")}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div className="flex-1 min-w-0 mr-2">
          {isEditingTitle ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={handleKeyDownTitle}
                className="w-full text-xs font-bold text-slate-800 bg-white border border-[#C53D43] dark:bg-[#121721] dark:text-[#F3EFE6] dark:border-[#F07A7F] rounded px-2 py-1 focus:outline-none"
                autoFocus
              />
              <button
                onClick={handleSaveTitle}
                className="p-1 text-emerald-600 hover:bg-white rounded dark:text-emerald-400 dark:hover:bg-slate-700"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div
              onClick={() => {
                setTitleValue(displayTitle);
                setIsEditingTitle(true);
              }}
              className="group/title flex items-center gap-1.5 cursor-pointer"
              title={t("itinerary.clickToRename")}
            >
              <div className="flex items-center gap-1 text-xs font-bold text-slate-800 truncate dark:text-[#F3EFE6]">
                <span className="text-[#C53D43] font-mono dark:text-[#F07A7F]">
                  {t("itinerary.dayShort", { number: day.dayNumber })}
                </span>
                <span className="text-slate-400 dark:text-slate-500">·</span>
                <span className="truncate">{displayTitle}</span>
              </div>
              <Edit2 className="h-3 w-3 text-slate-400 opacity-0 group-hover/title:opacity-100 dark:text-slate-500 transition-opacity" />
            </div>
          )}

          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            <span>{placeCountLabel}</span>
          </div>
        </div>

        {/* Actions on column */}
        <div className="flex items-center gap-1">
          {isConfirmDeleteOpen ? (
            <div className="flex items-center gap-1 bg-red-50 p-1 rounded-md border border-red-200 dark:bg-red-950/40 dark:border-red-900/70">
              <span className="text-[10px] text-red-700 font-medium dark:text-red-300">
                {t("itinerary.confirmDeleteShort")}
              </span>
              <button
                type="button"
                onClick={handleDeleteColumn}
                className="p-1 text-red-600 hover:bg-red-100 rounded dark:text-red-400 dark:hover:bg-red-900/50"
                title={t("itinerary.confirmDeleteTitle")}
              >
                <Check className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmDeleteOpen(false)}
                className="p-1 text-slate-400 hover:bg-slate-200 rounded dark:text-slate-500 dark:hover:bg-slate-700"
                title={t("itinerary.cancel")}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsConfirmDeleteOpen(true)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              title={t("itinerary.deleteDayTitle")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Column Items Body */}
      <div
        className={`flex-1 overflow-y-auto p-3 space-y-2.5 transition-colors ${
          isItemOverColumn
            ? "bg-red-50/30 dark:bg-[#C53D43]/10"
            : "bg-slate-50/30 dark:bg-[#121721]/55"
        }`}
      >
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {visibleItems.map((item, index) => (
            <SortablePoiItem
              key={item.id}
              item={item}
              index={index}
              poi={poiMap.get(item.poiId)}
              onRemove={removeItem}
              onUpdateNotes={handleUpdateNotes}
              onSelectPoi={(selectedPoi, selectedItem) =>
                onSelectPoi?.(selectedPoi, selectedItem, day)
              }
            />
          ))}
        </SortableContext>

        {visibleItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center rounded-xl border border-dashed border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500">
            <MapPin className="h-6 w-6 text-slate-300 mb-1.5 dark:text-slate-600 stroke-[1.5]" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("itinerary.emptyDayTitle")}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 dark:text-slate-500">
              {t("itinerary.emptyDayHint")}
            </p>
          </div>
        )}
      </div>

      {/* Column Footer: Add POI Button */}
      <div className="border-t border-slate-100 p-3 bg-white dark:border-slate-700 dark:bg-[#18202C]">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsPickerOpen(true)}
          className="w-full gap-1.5 border-dashed border-slate-300 text-slate-700 hover:border-[#C53D43] hover:text-[#C53D43] h-9 text-xs font-semibold dark:border-slate-600 dark:text-slate-300 dark:hover:border-[#F07A7F] dark:hover:text-[#F07A7F]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t("itinerary.addPlace")}</span>
        </Button>
      </div>

      {/* POI Picker Dialog */}
      <PoiPicker
        open={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelectPoi={handleAddPoiFromPicker}
        existingPoiIds={allItineraryPoiIds}
        excludedPoiIds={dayPoiIds}
        regionScope={regionScope}
      />
    </div>
  );
}