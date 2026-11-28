"use client";

import React, { useMemo } from "react";
import { Poi } from "@/types";
import { useGeoStore } from "@/store/useGeoStore";
import { CategoryBadge } from "@/components/shared/CategoryIcon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PriorityBadge } from "@/components/shared/PriorityBadge";
import { useTranslation } from "@/hooks/useTranslation";
import {
  MapPin,
  ChevronRight,
  ExternalLink,
  Info,
  Calendar,
  FileText,
} from "lucide-react";

const TOKYO_PREF_ID = "pref-tokyo";

export interface PoiPopupContentProps {
  poi: Poi;
  onEdit?: (poi: Poi) => void;
  dayBadge?: { label: string; color: string };
  itineraryNote?: string;
}

export function PoiPopupContent({
  poi,
  dayBadge,
  itineraryNote,
}: PoiPopupContentProps) {
  const regions = useGeoStore((state) => state.regions);
  const prefectures = useGeoStore((state) => state.prefectures);
  const cities = useGeoStore((state) => state.cities);
  const wards = useGeoStore((state) => state.wards);
  const districts = useGeoStore((state) => state.districts);
  const { t, getGeoName, getPoiName, getPoiDescription, locale } = useTranslation();

  const poiName = getPoiName(poi);
  const poiDescription = getPoiDescription(poi);

  // Fil d'Ariane : Région -> Préfecture -> (Arrondissement -> Quartier | Ville)
  const hierarchyPath = useMemo(() => {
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

  const hasValidCoords =
    typeof poi.latitude === "number" &&
    typeof poi.longitude === "number" &&
    !isNaN(poi.latitude) &&
    !isNaN(poi.longitude);

  const googleMapsUrl = hasValidCoords
    ? `https://www.google.com/maps/search/?api=1&query=${poi.latitude},${poi.longitude}`
    : null;

  return (
    <div className="flex flex-col gap-2.5 p-0.5 text-slate-800 dark:text-slate-200">
      {/* Badge d'étape d'itinéraire (si affiché depuis la carte d'itinéraire) */}
      {dayBadge && (
        <div className="pr-6">
          <span
            style={{ backgroundColor: dayBadge.color }}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs"
          >
            <Calendar className="h-3 w-3 shrink-0" />
            <span>{dayBadge.label}</span>
          </span>
        </div>
      )}

      {/* Image du lieu */}
      {poi.imageUrl && (
        <div className="relative h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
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

      {/* Titre & Badges */}
      <div className="space-y-1.5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F3EFE6] leading-snug pr-5">
          {poiName}
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          <CategoryBadge category={poi.category} showIcon={true} />
          <StatusBadge status={poi.status} showIcon={true} />
          <PriorityBadge priority={poi.priority} showIcon={true} />
        </div>
      </div>

      {/* Note personnelle de l'étape */}
      {itineraryNote && itineraryNote.trim().length > 0 && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 dark:border-amber-500/30 dark:bg-amber-500/15 p-2.5 space-y-1">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
            <FileText className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{t("map.popupItineraryNote")}</span>
          </div>
          <p className="text-xs text-amber-950/90 dark:text-amber-100/90 leading-relaxed whitespace-pre-line max-h-20 overflow-y-auto">
            {itineraryNote}
          </p>
        </div>
      )}

      {/* Fil d'Ariane de localisation */}
      {hierarchyPath.length > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-[#FBF7F0]/70 dark:border-slate-700/80 dark:bg-[#121822]/90 px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            <MapPin className="h-3 w-3 text-[#C53D43] dark:text-[#F07A7F]" />
            <span>{t("map.popupLocation")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-0.5 text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
            {hierarchyPath.map((step, idx) => (
              <React.Fragment key={`${step.label}-${idx}`}>
                {idx > 0 && (
                  <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
                )}
                <span
                  className={
                    idx === hierarchyPath.length - 1
                      ? "font-semibold text-slate-900 dark:text-[#F3EFE6]"
                      : "text-slate-600 dark:text-slate-300"
                  }
                >
                  {step.label}
                  {step.subLabel && (
                    <span className="ml-0.5 text-[10px] font-normal text-slate-400">
                      ({step.subLabel})
                    </span>
                  )}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Description & Conseils */}
      {poiDescription && (
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
            <Info className="h-3 w-3 text-slate-400" />
            <span>{t("map.popupDescription")}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line rounded-xl bg-slate-50 border border-slate-100 dark:bg-[#121822]/90 dark:border-slate-800 p-2.5 max-h-24 overflow-y-auto">
            {poiDescription}
          </p>
        </div>
      )}

      {/* Coordonnées GPS & lien Google Maps */}
      {hasValidCoords && (
        <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200/70 dark:bg-[#121822]/90 dark:border-slate-700/80 px-2.5 py-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-mono">
            {poi.latitude.toFixed(4)}, {poi.longitude.toFixed(4)}
          </span>
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#C53D43] dark:text-[#F07A7F] hover:underline"
            >
              <span>Google Maps</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}