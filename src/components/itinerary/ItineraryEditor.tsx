"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  DndContext,
  pointerWithin,
  closestCenter,
  CollisionDetection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from "@dnd-kit/sortable";

import { useItineraryStore } from "@/store/useItineraryStore";
import { useGeoStore } from "@/store/useGeoStore";
import { DayColumn } from "@/components/itinerary/DayColumn";
import { PoiDetailModal } from "@/components/itinerary/PoiDetailModal";
import { PoiForm } from "@/components/forms/PoiForm";
import type { ItineraryMapModalProps } from "@/components/itinerary/ItineraryMapModal";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ItineraryItem, Poi } from "@/types";
import { CategoryIcon } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PriorityBadge } from "@/components/shared/PriorityBadge";
import { useTranslation } from "@/hooks/useTranslation";
import {
  ArrowLeft,
  Plus,
  Edit2,
  Calendar,
  MapPin,
  Layers,
  GripVertical,
  Copy,
  Lock,
  Loader2,
  Map as MapIcon,
} from "lucide-react";

const ItineraryMapModal = dynamic<ItineraryMapModalProps>(
  () => import("@/components/itinerary/ItineraryMapModal"),
  { ssr: false }
);

export function ItineraryEditor() {
  const {
    t,
    getGeoName,
    getPoiName,
    getItineraryName,
    getItineraryDescription,
    getDayTitle,
    getItineraryItemNotes,
  } = useTranslation();

  const selectedItineraryId = useItineraryStore((state) => state.selectedItineraryId);
  const selectItinerary = useItineraryStore((state) => state.selectItinerary);
  const itineraries = useItineraryStore((state) => state.itineraries);
  const days = useItineraryStore((state) => state.days);
  const items = useItineraryStore((state) => state.items);
  const addDay = useItineraryStore((state) => state.addDay);
  const updateItinerary = useItineraryStore((state) => state.updateItinerary);
  const duplicateItinerary = useItineraryStore((state) => state.duplicateItinerary);
  const reorderDays = useItineraryStore((state) => state.reorderDays);
  const reorderItems = useItineraryStore((state) => state.reorderItems);
  const moveItemToDay = useItineraryStore((state) => state.moveItemToDay);

  const pois = useGeoStore((state) => state.pois);
  const regions = useGeoStore((state) => state.regions);
  const prefectures = useGeoStore((state) => state.prefectures);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);

  type DayEntity = (typeof days)[number];

  const [activeDragItem, setActiveDragItem] = useState<ItineraryItem | null>(null);
  const [activeDragDay, setActiveDragDay] = useState<DayEntity | null>(null);

  const [selectedPoiDetail, setSelectedPoiDetail] = useState<{
    poiId: string;
    itemId: string;
    dayNumber: number;
    dayTitle: string;
  } | null>(null);
  const [poiToEdit, setPoiToEdit] = useState<Poi | null>(null);

  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editScope, setEditScope] = useState<string[]>([]);
  const [isSavingItin, setIsSavingItin] = useState(false);

  const itinerary = useMemo(() => {
    return itineraries.find((it) => it.id === selectedItineraryId);
  }, [itineraries, selectedItineraryId]);

  const itineraryDays = useMemo(() => {
    if (!selectedItineraryId) return [];
    return days
      .filter((d) => d.itineraryId === selectedItineraryId)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  }, [days, selectedItineraryId]);

  const dayIds = useMemo(() => {
    return itineraryDays.map((d) => d.id);
  }, [itineraryDays]);

  const dayIdSet = useMemo(() => {
    return new Set(dayIds);
  }, [dayIds]);

  const itineraryItems = useMemo(() => {
    return items.filter((i) => dayIdSet.has(i.dayId));
  }, [items, dayIdSet]);

  const { hiddenPoiIds } = getEffectiveHiddenSets();

  const visibleItineraryItems = useMemo(() => {
    return itineraryItems.filter((i) => !hiddenPoiIds.has(i.poiId));
  }, [itineraryItems, hiddenPoiIds]);

  const visiblePoiIds = useMemo(() => {
    return visibleItineraryItems.map((i) => i.poiId);
  }, [visibleItineraryItems]);

  const allItineraryPoiIds = useMemo(() => {
    return itineraryItems.map((i) => i.poiId);
  }, [itineraryItems]);

  const poiMap = useMemo(() => {
    return new Map<string, Poi>(pois.map((p) => [p.id, p]));
  }, [pois]);

  const lockedRegionIds = useMemo(() => {
    const locked = new Set<string>();
    const prefToRegionMap = new Map<string, string>(
      prefectures.map((p) => [p.id, p.regionId])
    );

    for (const item of itineraryItems) {
      const poi = poiMap.get(item.poiId);
      if (!poi) continue;

      if (poi.regionId) {
        locked.add(poi.regionId);
      } else if (poi.prefectureId && prefToRegionMap.has(poi.prefectureId)) {
        locked.add(prefToRegionMap.get(poi.prefectureId)!);
      }
    }

    return locked;
  }, [itineraryItems, poiMap, prefectures]);

  const uniquePoisCount = useMemo(() => {
    return new Set(visiblePoiIds).size;
  }, [visiblePoiIds]);

  const representedRegions = useMemo(() => {
    const rSet = new Set<string>();
    for (const item of visibleItineraryItems) {
      const p = poiMap.get(item.poiId);
      if (p?.regionId) {
        const r = regions.find((reg) => reg.id === p.regionId);
        if (r) rSet.add(getGeoName(r));
      }
    }
    return Array.from(rSet);
  }, [visibleItineraryItems, poiMap, regions, getGeoName]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 4,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Utilise closestCenter uniquement entre les journées lors du drag d'une colonne,
  // et conserve pointerWithin pour le déplacement des POIs.
  const customCollisionDetection: CollisionDetection = (args) => {
    const activeId = String(args.active.id);
    const isDraggingDay =
      args.active.data.current?.type === "day" || dayIdSet.has(activeId);

    if (isDraggingDay) {
      const dayContainers = args.droppableContainers.filter(
        (container) =>
          container.data.current?.type === "day" ||
          dayIdSet.has(String(container.id))
      );
      return closestCenter({
        ...args,
        droppableContainers: dayContainers,
      });
    }

    return pointerWithin(args);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const activeId = String(event.active.id);
    const isDraggingDay =
      event.active.data.current?.type === "day" || dayIdSet.has(activeId);

    if (isDraggingDay) {
      const day = itineraryDays.find((d) => d.id === activeId) ?? null;
      setActiveDragDay(day);
      setActiveDragItem(null);
      return;
    }

    const item = items.find((i) => i.id === activeId) ?? null;
    setActiveDragItem(item);
    setActiveDragDay(null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragItem(null);
    setActiveDragDay(null);

    if (!over || !itinerary) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // 1. Réorganisation des journées
    const isDraggingDay =
      active.data.current?.type === "day" || dayIdSet.has(activeId);

    if (isDraggingDay) {
      if (activeId === overId) return;

      const targetDayId = dayIdSet.has(overId)
        ? overId
        : items.find((i) => i.id === overId)?.dayId;

      if (!targetDayId || targetDayId === activeId) return;

      const oldIndex = itineraryDays.findIndex((d) => d.id === activeId);
      const newIndex = itineraryDays.findIndex((d) => d.id === targetDayId);

      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        const reorderedDays = arrayMove(itineraryDays, oldIndex, newIndex);
        await reorderDays(
          itinerary.id,
          reorderedDays.map((d) => d.id)
        );
      }
      return;
    }

    // 2. Déplacement d'un point d'intérêt
    const activeItem = items.find((i) => i.id === activeId);
    if (!activeItem) return;

    const overDay = days.find((d) => d.id === overId);
    if (overDay) {
      if (activeItem.dayId !== overDay.id) {
        if (items.some((i) => i.dayId === overDay.id && i.poiId === activeItem.poiId)) return;
        await moveItemToDay(activeId, overDay.id);
      }
      return;
    }

    const overItem = items.find((i) => i.id === overId);
    if (overItem) {
      if (activeItem.dayId === overItem.dayId) {
        const dayItems = items
          .filter((i) => i.dayId === activeItem.dayId)
          .sort((a, b) => a.order - b.order);
        const oldIndex = dayItems.findIndex((i) => i.id === activeId);
        const newIndex = dayItems.findIndex((i) => i.id === overId);

        if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
          const reordered = [...dayItems];
          const [moved] = reordered.splice(oldIndex, 1);
          reordered.splice(newIndex, 0, moved);
          await reorderItems(
            activeItem.dayId,
            reordered.map((i) => i.id)
          );
        }
      } else {
        if (items.some((i) => i.dayId === overItem.dayId && i.poiId === activeItem.poiId)) return;
        await moveItemToDay(activeId, overItem.dayId);

        const targetDayItems = items
          .filter((i) => i.dayId === overItem.dayId && i.id !== activeId)
          .sort((a, b) => a.order - b.order);
        const targetIndex = targetDayItems.findIndex((i) => i.id === overId);

        if (targetIndex !== -1) {
          targetDayItems.splice(targetIndex, 0, activeItem);
          await reorderItems(
            overItem.dayId,
            targetDayItems.map((i) => i.id)
          );
        }
      }
    }
  };

  const handleOpenEdit = () => {
    if (!itinerary) return;
    setEditName(getItineraryName(itinerary));
    setEditDesc(getItineraryDescription(itinerary));
    const baseScope = itinerary.regionScope || [];
    const initialScope = Array.from(new Set([...baseScope, ...Array.from(lockedRegionIds)]));
    setEditScope(initialScope);
    setIsEditModalOpen(true);
  };

  const handleToggleScopeRegion = (rId: string) => {
    if (lockedRegionIds.has(rId)) {
      return;
    }
    setEditScope((prev) =>
      prev.includes(rId) ? prev.filter((id) => id !== rId) : [...prev, rId]
    );
  };

  const handleSelectAllScope = () => {
    if (regions.every((r) => editScope.includes(r.id))) {
      setEditScope(Array.from(lockedRegionIds));
    } else {
      setEditScope(regions.map((r) => r.id));
    }
  };

  const handleSaveItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itinerary || !editName.trim()) return;

    try {
      setIsSavingItin(true);
      const finalScope = Array.from(new Set([...editScope, ...Array.from(lockedRegionIds)]));
      await updateItinerary(itinerary.id, {
        name: editName.trim(),
        description: editDesc.trim(),
        regionScope: finalScope,
      });
      setIsEditModalOpen(false);
    } catch (err) {
      console.error("Save itinerary error:", err);
    } finally {
      setIsSavingItin(false);
    }
  };

  const handleDuplicateCurrentItinerary = async () => {
    if (!itinerary) return;
    try {
      setIsDuplicating(true);
      const newId = await duplicateItinerary(itinerary.id);
      selectItinerary(newId);
    } catch (err) {
      console.error("Duplicate current itinerary error:", err);
    } finally {
      setIsDuplicating(false);
    }
  };

  const handleAddDay = async () => {
    if (!itinerary) return;
    await addDay(itinerary.id);
  };

  const daysContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = daysContainerRef.current;
    if (!container) return;

    let targetScrollLeft = container.scrollLeft;
    let rafId: number | null = null;

    const SPEED_MULTIPLIER = 1.4;
    const EASING = 0.18;

    const animateScroll = () => {
      const current = container.scrollLeft;
      const diff = targetScrollLeft - current;

      if (Math.abs(diff) < 0.5) {
        container.scrollLeft = targetScrollLeft;
        rafId = null;
        return;
      }

      container.scrollLeft = current + diff * EASING;
      rafId = requestAnimationFrame(animateScroll);
    };

    const handleWheel = (e: WheelEvent) => {
      if (container.scrollWidth <= container.clientWidth) return;
      if (e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      let target = e.target as HTMLElement | null;
      while (target && target !== container) {
        const { overflowY } = window.getComputedStyle(target);
        const canScrollVertically =
          (overflowY === "auto" || overflowY === "scroll") &&
          target.scrollHeight > target.clientHeight;

        if (canScrollVertically) {
          const atTop = target.scrollTop <= 0 && e.deltaY < 0;
          const atBottom =
            target.scrollTop + target.clientHeight >= target.scrollHeight - 1 &&
            e.deltaY > 0;
          if (!atTop && !atBottom) return;
        }
        target = target.parentElement;
      }

      e.preventDefault();

      if (rafId === null) {
        targetScrollLeft = container.scrollLeft;
      }

      const delta = e.deltaMode === 1 ? e.deltaY * 20 : e.deltaY;
      const maxScroll = container.scrollWidth - container.clientWidth;

      targetScrollLeft = Math.max(
        0,
        Math.min(maxScroll, targetScrollLeft + delta * SPEED_MULTIPLIER)
      );

      if (rafId === null) {
        rafId = requestAnimationFrame(animateScroll);
      }
    };

    const handlePointerDown = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    container.addEventListener("pointerdown", handlePointerDown);

    return () => {
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("pointerdown", handlePointerDown);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [itinerary?.id]);

  if (!itinerary) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 bg-[#FBF7F0] dark:bg-[#121721]">
        <p className="text-slate-500 text-sm dark:text-slate-400">{t("itinerary.notFound")}</p>
        <Button
          variant="outline"
          onClick={() => selectItinerary(null)}
          className="mt-4 gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t("itinerary.backToList")}</span>
        </Button>
      </div>
    );
  }

  const displayName = getItineraryName(itinerary);
  const displayDescription = getItineraryDescription(itinerary);

  const activePoi = activeDragItem ? poiMap.get(activeDragItem.poiId) : null;
  const activeDragDayStepsCount = activeDragDay
    ? items.filter((i) => i.dayId === activeDragDay.id).length
    : 0;

  const detailPoi = selectedPoiDetail ? poiMap.get(selectedPoiDetail.poiId) || null : null;
  const detailItem = selectedPoiDetail
    ? items.find((i) => i.id === selectedPoiDetail.itemId)
    : undefined;

  const daysCountLabel =
    itineraryDays.length <= 1
      ? t("itinerary.dayCountOne", { count: itineraryDays.length })
      : t("itinerary.dayCountMany", { count: itineraryDays.length });

  const visitsLabel =
    visibleItineraryItems.length <= 1
      ? t("itinerary.visitCountOne", { count: visibleItineraryItems.length })
      : t("itinerary.visitCountMany", { count: visibleItineraryItems.length });

  const uniqueLabel =
    uniquePoisCount <= 1
      ? t("itinerary.uniqueCountOne", { count: uniquePoisCount })
      : t("itinerary.uniqueCountMany", { count: uniquePoisCount });

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#FBF7F0] dark:bg-[#121721]">
      {/* Top Header Bar */}
      <div className="shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur-xs px-6 py-4 dark:border-slate-800 dark:bg-[#161C28]/95">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Back button & Title */}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => selectItinerary(null)}
              className="gap-1.5 text-slate-600 hover:text-slate-900 -ml-2 h-9 dark:text-slate-400 dark:hover:text-[#F3EFE6]"
              title={t("itinerary.backToItinerariesTitle")}
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t("itinerary.itinerariesLabel")}</span>
            </Button>

            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />

            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 dark:text-[#F3EFE6]">
                <span className="w-2 h-5 bg-[#C53D43] rounded-full inline-block dark:bg-[#F07A7F]" />
                {displayName}
              </h1>
              <button
                type="button"
                onClick={handleOpenEdit}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors dark:text-slate-500 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-800/70"
                title={t("itinerary.editDetailsTitle")}
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDuplicateCurrentItinerary}
                disabled={isDuplicating}
                className="p-1 text-slate-400 hover:text-[#C53D43] rounded-md hover:bg-slate-100 transition-colors disabled:opacity-50 dark:text-slate-500 dark:hover:text-[#F07A7F] dark:hover:bg-slate-800/70"
                title={t("itinerary.duplicateTitle")}
                aria-label={t("itinerary.duplicateTitle")}
              >
                {isDuplicating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C53D43] dark:text-[#F07A7F]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Quick Stats, Map View, Duplicate & Add Day buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-3 text-xs bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600 dark:bg-[#18202C] dark:border-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
                <Calendar className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
                {daysCountLabel}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
                <MapPin className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
                {visitsLabel} ({uniqueLabel})
              </span>
              {representedRegions.length > 0 && (
                <>
                  <span>•</span>
                  <span
                    className="flex items-center gap-1 font-medium text-slate-600 truncate max-w-[160px] dark:text-slate-400"
                    title={representedRegions.join(", ")}
                  >
                    <Layers className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                    {representedRegions.join(", ")}
                  </span>
                </>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsMapModalOpen(true)}
              className="gap-1.5 border-[#C53D43]/40 bg-red-50/60 text-[#C53D43] hover:bg-[#C53D43] hover:text-white hover:border-[#C53D43] h-9 text-xs font-semibold shadow-xs transition-colors cursor-pointer dark:border-[#F07A7F]/45 dark:bg-[#C53D43]/15 dark:text-[#F07A7F] dark:hover:bg-[#C53D43] dark:hover:text-white"
              title={t("itinerary.viewOnMapTitle")}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>{t("itinerary.itineraryMapBtn")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDuplicateCurrentItinerary}
              disabled={isDuplicating}
              className="gap-1.5 border-slate-300 text-slate-700 hover:text-[#C53D43] hover:bg-red-50 h-9 text-xs font-semibold shadow-xs cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:text-[#F07A7F] dark:hover:bg-[#C53D43]/15"
              title={t("itinerary.duplicateTitle")}
            >
              {isDuplicating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C53D43] dark:text-[#F07A7F]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{t("itinerary.duplicateBtn")}</span>
            </Button>

            <Button
              onClick={handleAddDay}
              className="gap-1.5 bg-[#C53D43] hover:bg-[#9E2F34] text-white shadow-xs h-9 text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t("itinerary.addDayBtn")}</span>
            </Button>
          </div>
        </div>

        {/* Description preview if present */}
        {displayDescription && (
          <p className="text-xs text-slate-500 mt-2 line-clamp-1 max-w-4xl dark:text-slate-400">
            {displayDescription}
          </p>
        )}
      </div>

      {/* Main Drag-and-Drop Horizontal Days Container */}
      <div
        ref={daysContainerRef}
        className="flex-1 overflow-x-auto overflow-y-hidden p-6"
      >
        <DndContext
          sensors={sensors}
          collisionDetection={customCollisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={dayIds}
            strategy={horizontalListSortingStrategy}
          >
            <div className="flex h-full gap-5 items-stretch min-w-max pb-2">
              {itineraryDays.map((day) => {
                const dayItems = items.filter((i) => i.dayId === day.id);
                return (
                  <DayColumn
                    key={day.id}
                    day={day}
                    items={dayItems}
                    regionScope={itinerary.regionScope}
                    allItineraryPoiIds={allItineraryPoiIds}
                    onSelectPoi={(poi, item, selectedDay) =>
                      setSelectedPoiDetail({
                        poiId: poi.id,
                        itemId: item.id,
                        dayNumber: selectedDay.dayNumber,
                        dayTitle: getDayTitle(selectedDay),
                      })
                    }
                  />
                );
              })}

              {/* Add Day card at the end */}
              <div
                onClick={handleAddDay}
                className="flex h-full w-72 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/40 hover:bg-white hover:border-[#C53D43]/50 cursor-pointer transition-all group p-6 text-center select-none dark:border-slate-700 dark:bg-[#18202C]/45 dark:hover:bg-[#1E2736] dark:hover:border-[#F07A7F]/50"
              >
                <div className="w-12 h-12 rounded-full bg-slate-100 group-hover:bg-red-50 flex items-center justify-center text-slate-400 group-hover:text-[#C53D43] transition-colors mb-2 dark:bg-slate-700/70 dark:group-hover:bg-[#C53D43]/15 dark:text-slate-400 dark:group-hover:text-[#F07A7F]">
                  <Plus className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-700 group-hover:text-[#C53D43] transition-colors dark:text-slate-200 dark:group-hover:text-[#F07A7F]">
                  {t("itinerary.addDayCardTitle")}
                </h4>
                <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">
                  {t("itinerary.dayLabel", { number: itineraryDays.length + 1 })}
                </p>
              </div>
            </div>
          </SortableContext>

          {/* Drag Overlay Preview */}
          <DragOverlay>
            {activeDragDay && (
              <div className="w-80 rounded-2xl border-2 border-[#C53D43] bg-white/95 p-4 shadow-2xl scale-[1.02] backdrop-blur-xs dark:border-[#F07A7F] dark:bg-[#1E2736]/95">
                <div className="flex items-center gap-2.5">
                  <div className="p-1 -ml-1 text-[#C53D43] dark:text-[#F07A7F]">
                    <GripVertical className="h-4 w-4" />
                  </div>
                  <span className="inline-flex items-center justify-center rounded-lg bg-[#C53D43] px-2 py-0.5 text-xs font-bold text-white shadow-xs dark:bg-[#F07A7F] dark:text-[#121721]">
                    {t("itinerary.dayShort", { number: activeDragDay.dayNumber })}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 truncate dark:text-[#F3EFE6]">
                      {getDayTitle(activeDragDay) ||
                        t("itinerary.dayLabel", { number: activeDragDay.dayNumber })}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeDragDayStepsCount <= 1
                        ? t("itinerary.stepCountOne", { count: activeDragDayStepsCount })
                        : t("itinerary.stepCountMany", { count: activeDragDayStepsCount })}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeDragItem && (
              <div className="w-72 rounded-xl border-2 border-[#C53D43] bg-white p-3 shadow-2xl scale-105 opacity-95 dark:border-[#F07A7F] dark:bg-[#1E2736]">
                <div className="flex items-start gap-2">
                  <div className="p-1 -ml-1 text-[#C53D43]">
                    <GripVertical className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 truncate dark:text-[#F3EFE6]">
                      {activePoi ? getPoiName(activePoi) : t("itinerary.placeFallback")}
                    </h5>
                    {activePoi && (
                      <div className="flex items-center gap-1.5 flex-wrap mt-1">
                        <span className="flex items-center gap-1 text-[10px] text-slate-500 font-medium dark:text-slate-400">
                          <CategoryIcon category={activePoi.category} className="h-3 w-3 text-[#C53D43] dark:text-[#F07A7F]" />
                          <span>{t(`categories.${activePoi.category}`)}</span>
                        </span>
                        <StatusBadge status={activePoi.status} showIcon={false} className="py-0 px-1.5 text-[9px]" />
                        <PriorityBadge priority={activePoi.priority} showIcon={true} className="py-0 px-1.5 text-[9px]" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Modale de carte interactive de l'itinéraire */}
      {isMapModalOpen && (
        <ItineraryMapModal
          open={isMapModalOpen}
          onClose={() => setIsMapModalOpen(false)}
          itineraryId={itinerary.id}
        />
      )}

      {/* Modale de détail du lieu */}
      <PoiDetailModal
        open={Boolean(selectedPoiDetail && detailPoi)}
        onClose={() => setSelectedPoiDetail(null)}
        poi={detailPoi}
        itineraryNote={detailItem ? getItineraryItemNotes(detailItem) : undefined}
        dayContext={
          selectedPoiDetail
            ? {
                dayNumber: selectedPoiDetail.dayNumber,
                dayTitle: selectedPoiDetail.dayTitle,
              }
            : undefined
        }
        onEditPoi={(poi) => setPoiToEdit(poi)}
      />

      {/* Tiroir CRUD d'édition du lieu */}
      <PoiForm
        open={Boolean(poiToEdit)}
        onClose={() => setPoiToEdit(null)}
        poi={poiToEdit}
      />

      {/* Edit Itinerary Details Dialog */}
      <Dialog
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={t("itinerary.editDialogTitle")}
        maxWidth="max-w-md"
        className="dark:bg-[#18202C] dark:border-slate-700"
      >
        <form onSubmit={handleSaveItinerary} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 dark:text-slate-200">
              {t("itinerary.nameLabel")} <span className="text-[#C53D43]">*</span>
            </label>
            <Input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder={t("itinerary.editNamePlaceholder")}
              className="dark:border-slate-700 dark:bg-[#121721] dark:text-[#F3EFE6] dark:placeholder:text-slate-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 dark:text-slate-200">
              {t("itinerary.descriptionLabel")}
            </label>
            <Textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder={t("itinerary.editDescPlaceholder")}
              className="dark:border-slate-700 dark:bg-[#121721] dark:text-[#F3EFE6] dark:placeholder:text-slate-500"
              rows={3}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("itinerary.regionScopeLabel")}
              </label>
              {regions.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAllScope}
                  className="text-[11px] text-[#C53D43] hover:underline font-medium"
                >
                  {regions.every((r) => editScope.includes(r.id))
                    ? t("itinerary.deselectAll")
                    : t("itinerary.allRegions")}
                </button>
              )}
            </div>

            {lockedRegionIds.size > 0 && (
              <div className="flex items-start gap-2 p-2 mb-2 rounded-lg bg-amber-50/90 border border-amber-200/90 text-amber-900 dark:bg-amber-950/35 dark:border-amber-800/70 dark:text-amber-200 text-[11px] leading-tight">
                <Lock className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {lockedRegionIds.size === 1
                    ? t("itinerary.lockedRegionsBannerOne")
                    : t("itinerary.lockedRegionsBannerMany", { count: lockedRegionIds.size })}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-lg dark:bg-[#121721] dark:border-slate-700">
              {regions.map((region) => {
                const isLocked = lockedRegionIds.has(region.id);
                const isChecked = isLocked || editScope.includes(region.id);
                return (
                  <label
                    key={region.id}
                    title={isLocked ? t("itinerary.lockedRegionTooltip") : undefined}
                    className={`flex items-center justify-between gap-2 p-1.5 rounded text-xs select-none transition-colors ${
                      isLocked
                        ? "bg-amber-50/80 border border-amber-200/80 text-amber-950 font-medium cursor-not-allowed dark:bg-amber-950/30 dark:border-amber-800/70 dark:text-amber-200"
                        : "hover:bg-white text-slate-700 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isLocked}
                        onChange={() => handleToggleScopeRegion(region.id)}
                        className={`rounded focus:ring-[#C53D43] ${
                          isLocked
                            ? "text-amber-600 border-amber-300 opacity-90 cursor-not-allowed"
                            : "text-[#C53D43]"
                        }`}
                      />
                      <span className="truncate">{getGeoName(region)}</span>
                    </div>
                    {isLocked && (
                      <span
                        className="flex items-center text-amber-600 shrink-0 ml-1"
                        title={t("itinerary.lockedRegionTooltip")}
                      >
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isSavingItin}
            >
              {t("itinerary.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSavingItin || !editName.trim()}
              className="bg-[#C53D43] hover:bg-[#9E2F34] text-white"
            >
              {t("itinerary.save")}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}