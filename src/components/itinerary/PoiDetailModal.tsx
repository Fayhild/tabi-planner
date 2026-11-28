"use client";

import React, { useMemo } from "react";
import { Poi } from "@/types";
import { useGeoStore } from "@/store/useGeoStore";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PriorityBadge } from "@/components/shared/PriorityBadge";
import { useTranslation } from "@/hooks/useTranslation";
import {
  MapPin,
  ChevronRight,
  FileText,
  ExternalLink,
  Calendar,
  Info,
} from "lucide-react";

const TOKYO_PREF_ID = "pref-tokyo";

export interface PoiDetailModalProps {
  open: boolean;
  onClose: () => void;
  poi: Poi | null;
  itineraryNote?: string;
  dayContext?: {
    dayNumber: number;
    dayTitle: string;
  };
  onEditPoi?: (poi: Poi) => void;
}

export function PoiDetailModal({
  open,
  onClose,
  poi,
  itineraryNote,
  dayContext,
}: PoiDetailModalProps) {
  const { t, getGeoName, getPoiName, getPoiDescription, locale } = useTranslation();

  const regions = useGeoStore((state) => state.regions);
  const prefectures = useGeoStore((state) => state.prefectures);
  const cities = useGeoStore((state) => state.cities);
  const wards = useGeoStore((state) => state.wards);
  const districts = useGeoStore((state) => state.districts);

  const hierarchyPath = useMemo(() => {
    if (!poi) return [];

    const path: { label: string; subLabel?: string }[] = [];

    const toStep = (item?: { name: string; nameJa?: string }) => {
      if (!item) return null;
      return {
        label: getGeoName(item),
        subLabel:
          locale === "ja" ? (item.nameJa ? item.name : undefined) : item.nameJa,
      };
    };

    const regionStep = toStep(regions.find((r) => r.id === poi.regionId));
    if (regionStep) path.push(regionStep);

    const prefectureStep = toStep(
      prefectures.find((p) => p.id === poi.prefectureId)
    );
    if (prefectureStep) path.push(prefectureStep);

    if (poi.prefectureId === TOKYO_PREF_ID) {
      if (poi.wardId) {
        const wardStep = toStep(wards.find((w) => w.id === poi.wardId));
        if (wardStep) path.push(wardStep);
      }
      if (poi.districtId) {
        const districtStep = toStep(
          districts.find((d) => d.id === poi.districtId)
        );
        if (districtStep) path.push(districtStep);
      }
    } else if (poi.cityId) {
      const cityStep = toStep(cities.find((c) => c.id === poi.cityId));
      if (cityStep) path.push(cityStep);
    }

    return path;
  }, [poi, regions, prefectures, cities, wards, districts, getGeoName, locale]);

  if (!poi) return null;

  const poiName = getPoiName(poi);
  const poiDescription = getPoiDescription(poi);

  const hasValidCoords =
    typeof poi.latitude === "number" &&
    typeof poi.longitude === "number" &&
    !isNaN(poi.latitude) &&
    !isNaN(poi.longitude);

  const googleMapsUrl = hasValidCoords
    ? `https://www.google.com/maps/search/?api=1&query=${poi.latitude},${poi.longitude}`
    : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={poiName}
      maxWidth="max-w-xl"
      className="dark:bg-[#18202C] dark:border-slate-700 dark:text-[#F3EFE6]"
    >
      <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
        {/* Image du lieu */}
        {poi.imageUrl && (
          <div className="relative h-48 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={poi.imageUrl}
              alt={poiName}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget.parentElement as HTMLElement).style.display = "none";
              }}
            />
          </div>
        )}

        {/* Badges : Catégorie, Statut & Priorité */}
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={poi.category} showIcon={true} />
          <StatusBadge status={poi.status} showIcon={true} />
          <PriorityBadge priority={poi.priority} showIcon={true} />
        </div>

        {/* Fil d'Ariane de la hiérarchie géographique */}
        <div className="rounded-xl border border-slate-200/80 bg-[#FBF7F0]/70 px-3.5 py-2.5 dark:border-slate-700 dark:bg-[#121721]/80">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 dark:text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
            <span>{t("map.popupLocation")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1 text-xs text-slate-700 dark:text-slate-300">
            {hierarchyPath.map((step, idx) => (
              <React.Fragment key={`${step.label}-${idx}`}>
                {idx > 0 && (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0 dark:text-slate-500" />
                )}
                <span
                  className={
                    idx === hierarchyPath.length - 1
                      ? "font-semibold text-slate-900 dark:text-[#F3EFE6]"
                      : "text-slate-600 dark:text-slate-400"
                  }
                >
                  {step.label}
                  {step.subLabel && (
                    <span className="ml-1 text-[11px] font-normal text-slate-400 dark:text-slate-500">
                      ({step.subLabel})
                    </span>
                  )}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Description & Conseils */}
        <div className="space-y-1.5">
          <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 dark:text-slate-200">
            <Info className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            <span>{t("map.popupDescription")}</span>
          </h4>
          {poiDescription ? (
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line rounded-xl bg-slate-50 border border-slate-100 p-3.5 dark:bg-[#121721] dark:border-slate-700 dark:text-slate-300">
              {poiDescription}
            </p>
          ) : (
            <p className="text-xs italic text-slate-400 rounded-xl bg-slate-50/70 border border-dashed border-slate-200 p-3 dark:bg-[#121721]/70 dark:border-slate-700 dark:text-slate-500">
              {t("itinerary.noPoiDescription")}
            </p>
          )}
        </div>

        {/* Note spécifique à la journée de l'itinéraire */}
        {itineraryNote && itineraryNote.trim().length > 0 && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 space-y-1 dark:border-amber-800/70 dark:bg-amber-950/30">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-900 dark:text-amber-200">
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{t("map.popupItineraryNote")}</span>
              </span>
              {dayContext && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-100/80 dark:text-amber-200 dark:bg-amber-900/50 px-2 py-0.5 rounded-full">
                  <Calendar className="h-3 w-3" />
                  {t("itinerary.dayShort", { number: dayContext.dayNumber })} ·{" "}
                  {dayContext.dayTitle}
                </span>
              )}
            </div>
            <p className="text-xs text-amber-950/90 leading-relaxed whitespace-pre-line dark:text-amber-100/90">
              {itineraryNote}
            </p>
          </div>
        )}

        {/* Coordonnées GPS & lien externe */}
        {hasValidCoords && (
          <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs text-slate-500 dark:bg-[#121721] dark:border-slate-700 dark:text-slate-400">
            <span className="font-mono">
              {t("itinerary.gpsPrefix", {
                lat: poi.latitude.toFixed(5),
                lng: poi.longitude.toFixed(5),
              })}
            </span>
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#C53D43] hover:underline dark:text-[#F07A7F]"
              >
                <span>Google Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Pied de modale : Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-700">
          <Button
            type="button"
            size="sm"
            onClick={onClose}
            className="bg-[#C53D43] hover:bg-[#9E2F34] text-white cursor-pointer dark:bg-[#C53D43] dark:hover:bg-[#E05258]"
          >
            {t("itinerary.close")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}