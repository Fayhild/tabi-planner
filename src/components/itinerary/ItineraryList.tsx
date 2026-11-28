"use client";

import React, { useState } from "react";
import { useItineraryStore } from "@/store/useItineraryStore";
import { useGeoStore } from "@/store/useGeoStore";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Plus,
  Calendar,
  MapPin,
  Trash2,
  Compass,
  ArrowRight,
  Copy,
  Loader2,
} from "lucide-react";

export function ItineraryList() {
  const { t, getGeoName, getItineraryName, getItineraryDescription } = useTranslation();

  const itineraries = useItineraryStore((state) => state.itineraries);
  const days = useItineraryStore((state) => state.days);
  const items = useItineraryStore((state) => state.items);
  const selectItinerary = useItineraryStore((state) => state.selectItinerary);
  const createItinerary = useItineraryStore((state) => state.createItinerary);
  const duplicateItinerary = useItineraryStore((state) => state.duplicateItinerary);
  const deleteItinerary = useItineraryStore((state) => state.deleteItinerary);

  const regions = useGeoStore((state) => state.regions);
  const getEffectiveHiddenSets = useGeoStore((state) => state.getEffectiveHiddenSets);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenCreate = () => {
    setName("");
    setDescription("");
    setSelectedRegions([]);
    setIsCreateOpen(true);
  };

  const handleToggleRegion = (regionId: string) => {
    setSelectedRegions((prev) =>
      prev.includes(regionId)
        ? prev.filter((id) => id !== regionId)
        : [...prev, regionId]
    );
  };

  const handleSelectAllRegions = () => {
    if (selectedRegions.length === regions.length) {
      setSelectedRegions([]);
    } else {
      setSelectedRegions(regions.map((r) => r.id));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      const newId = await createItinerary({
        name: name.trim(),
        description: description.trim(),
        regionScope: selectedRegions,
      });
      setIsCreateOpen(false);
      selectItinerary(newId);
    } catch (err) {
      console.error("Create itinerary error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDuplicate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setDuplicatingId(id);
      await duplicateItinerary(id);
    } catch (err) {
      console.error("Duplicate itinerary error:", err);
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteItinerary(id);
    setDeleteConfirmId(null);
  };

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto bg-[#FBF7F0] p-6 lg:p-8 dark:bg-[#121721]">
      <div className="max-w-6xl w-full mx-auto space-y-6">
        {/* Header & New Button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-6 bg-[#C53D43] rounded-full inline-block dark:bg-[#F07A7F]" />
              <h2 className="text-2xl font-bold text-slate-800 tracking-tight dark:text-[#F3EFE6]">
                {t("itinerary.listTitle")}
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1 dark:text-slate-400">
              {t("itinerary.listSubtitle")}
            </p>
          </div>

          <Button
            onClick={handleOpenCreate}
            className="gap-2 bg-[#C53D43] hover:bg-[#9E2F34] text-white shadow-md self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            <span>{t("itinerary.createBtn")}</span>
          </Button>
        </div>

        {/* Itinerary Grid or Empty State */}
        {itineraries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 dark:border-slate-700 dark:bg-[#18202C]/70">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center text-[#C53D43] mb-4 shadow-xs dark:bg-[#C53D43]/15 dark:text-[#F07A7F]">
              <Compass className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-[#F3EFE6]">
              {t("itinerary.emptyListTitle")}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mt-1 mb-6 dark:text-slate-400">
              {t("itinerary.emptyListDesc")}
            </p>
            <Button
              onClick={handleOpenCreate}
              className="gap-2 bg-[#C53D43] hover:bg-[#9E2F34] text-white"
            >
              <Plus className="h-4 w-4" />
              <span>{t("itinerary.createFirstBtn")}</span>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {itineraries.map((itinerary) => {
              const { hiddenPoiIds } = getEffectiveHiddenSets();
              const itinDays = days.filter((d) => d.itineraryId === itinerary.id);
              const dayIds = new Set(itinDays.map((d) => d.id));
              const poiCount = items.filter((i) => dayIds.has(i.dayId) && !hiddenPoiIds.has(i.poiId)).length;

              const displayName = getItineraryName(itinerary);
              const displayDescription = getItineraryDescription(itinerary);
              const isConfirmingDelete = deleteConfirmId === itinerary.id;

              const daysCountLabel =
                itinDays.length <= 1
                  ? t("itinerary.dayCountOne", { count: itinDays.length })
                  : t("itinerary.dayCountMany", { count: itinDays.length });

              const placesCountLabel =
                poiCount <= 1
                  ? t("itinerary.placeCountOne", { count: poiCount })
                  : t("itinerary.placeCountMany", { count: poiCount });

              return (
                <div
                  key={itinerary.id}
                  onClick={() => selectItinerary(itinerary.id)}
                  className="group relative flex flex-col justify-between rounded-2xl bg-white p-5 shadow-xs border border-slate-200/90 hover:border-[#C53D43]/50 hover:shadow-lg transition-all cursor-pointer overflow-hidden dark:bg-[#18202C] dark:border-slate-700 dark:hover:border-[#F07A7F]/50 dark:hover:shadow-black/30"
                >
                  {/* Decorative top accent line */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-slate-200 group-hover:bg-[#C53D43] transition-colors dark:bg-slate-700 dark:group-hover:bg-[#F07A7F]" />

                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-bold text-slate-800 group-hover:text-[#C53D43] transition-colors line-clamp-1 dark:text-[#F3EFE6] dark:group-hover:text-[#F07A7F]">
                        {displayName}
                      </h3>

                      {/* Card actions: Duplicate & Delete */}
                      <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleDuplicate(itinerary.id, e)}
                          disabled={duplicatingId === itinerary.id}
                          className="p-1.5 text-slate-400 hover:text-[#C53D43] hover:bg-red-50 rounded-lg transition-colors dark:text-slate-500 dark:hover:text-[#F07A7F] dark:hover:bg-[#C53D43]/15 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 disabled:opacity-50"
                          title={t("itinerary.duplicateTitle")}
                          aria-label={t("itinerary.duplicateTitle")}
                        >
                          {duplicatingId === itinerary.id ? (
                            <Loader2 className="h-4 w-4 animate-spin text-[#C53D43]" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1 bg-red-50 p-1 rounded-md border border-red-200 dark:bg-red-950/40 dark:border-red-900/70">
                            <span className="text-[10px] text-red-700 font-semibold dark:text-red-300">
                              {t("itinerary.deleteConfirmQuestion")}
                            </span>
                            <button
                              onClick={(e) => handleDelete(itinerary.id, e)}
                              className="px-2 py-0.5 text-xs bg-red-600 text-white rounded font-medium hover:bg-red-700"
                            >
                              {t("itinerary.yes")}
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-200 rounded dark:text-slate-400 dark:hover:bg-slate-700"
                            >
                              {t("itinerary.no")}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(itinerary.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-950/40"
                            title={t("itinerary.deleteItineraryTitle")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Description */}
                    {displayDescription ? (
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2 min-h-[32px] dark:text-slate-300">
                        {displayDescription}
                      </p>
                    ) : (
                      <p className="text-xs italic text-slate-400 mt-2 min-h-[32px] dark:text-slate-500">
                        {t("itinerary.noDescription")}
                      </p>
                    )}

                    {/* Region Scope badges */}
                    {itinerary.regionScope && itinerary.regionScope.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {itinerary.regionScope.slice(0, 3).map((rId) => {
                          const region = regions.find((r) => r.id === rId);
                          const rName = region ? getGeoName(region) : rId;
                          return (
                            <span
                              key={rId}
                              className="text-[10px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full dark:bg-slate-700/70 dark:text-slate-200"
                            >
                              {rName}
                            </span>
                          );
                        })}
                        {itinerary.regionScope.length > 3 && (
                          <span className="text-[10px] font-medium bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full dark:bg-slate-700/70 dark:text-slate-400">
                            +{itinerary.regionScope.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Footer stats */}
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                        <Calendar className="h-3.5 w-3.5 text-[#C53D43]" />
                        {daysCountLabel}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                        {placesCountLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-xs font-semibold text-[#C53D43] group-hover:translate-x-1 transition-transform">
                      <span>{t("itinerary.openBtn")}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={t("itinerary.createDialogTitle")}
        maxWidth="max-w-md"
        className="dark:bg-[#18202C] dark:border-slate-700"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 dark:text-slate-200">
              {t("itinerary.nameLabel")} <span className="text-[#C53D43]">*</span>
            </label>
            <Input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("itinerary.createNamePlaceholder")}
              className="dark:border-slate-700 dark:bg-[#121721] dark:text-[#F3EFE6] dark:placeholder:text-slate-500"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 dark:text-slate-200">
              {t("itinerary.descriptionOptionalLabel")}
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("itinerary.createDescPlaceholder")}
              className="dark:border-slate-700 dark:bg-[#121721] dark:text-[#F3EFE6] dark:placeholder:text-slate-500"
              rows={3}
            />
          </div>

          {/* Region Scope multi-select */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {t("itinerary.regionScopeLabel")}
              </label>
              <button
                type="button"
                onClick={handleSelectAllRegions}
                className="text-[11px] text-[#C53D43] hover:underline font-medium dark:text-[#F07A7F]"
              >
                {selectedRegions.length === regions.length
                  ? t("itinerary.deselectAll")
                  : t("itinerary.allRegions")}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mb-2 dark:text-slate-500">
              {t("itinerary.regionScopeHint")}
            </p>

            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-lg dark:bg-[#121721] dark:border-slate-700">
              {regions.map((region) => {
                const isChecked = selectedRegions.includes(region.id);
                return (
                  <label
                    key={region.id}
                    className="flex items-center gap-2 p-1.5 rounded hover:bg-white text-xs text-slate-700 cursor-pointer select-none dark:text-slate-300 dark:hover:bg-slate-700/60"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleRegion(region.id)}
                      className="rounded text-[#C53D43] focus:ring-[#C53D43]"
                    />
                    <span className="truncate">{getGeoName(region)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
              disabled={isSubmitting}
            >
              {t("itinerary.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="bg-[#C53D43] hover:bg-[#9E2F34] text-white"
            >
              {t("itinerary.createSubmitBtn")}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}