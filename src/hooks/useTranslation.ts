"use client";

import { useCallback } from "react";
import { useLocaleStore, Locale } from "@/store/useLocaleStore";
import type { Itinerary, ItineraryDay, ItineraryItem, Poi } from "@/types";
import { fr, TranslationDictionary } from "@/locales/fr";
import { en } from "@/locales/en";
import { ja } from "@/locales/ja";

const DICTIONARIES: Record<Locale, TranslationDictionary> = { fr, en, ja };

type NestedKeyOf<T extends object> = {
  [K in keyof T & string]: T[K] extends object
    ? `${K}.${NestedKeyOf<T[K]>}`
    : K;
}[keyof T & string];

export type TranslationKey = NestedKeyOf<TranslationDictionary>;

export function translateKey(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[locale] ?? fr;
  const parts = key.split(".");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let current: any = dict;

  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = current[part];
    } else {
      return key;
    }
  }

  if (typeof current !== "string") return key;

  if (!params) return current;

  return Object.entries(params).reduce(
    (acc, [paramKey, paramVal]) =>
      acc.replace(new RegExp(`\\{${paramKey}\\}`, "g"), String(paramVal)),
    current
  );
}

export function resolveSeedField(
  locale: Locale,
  key: string,
  storedValue?: string
): string {
  if (storedValue && storedValue.trim().length > 0) {
    return storedValue;
  }
  const translated = translateKey(locale, key);
  return translated !== key ? translated : "";
}

export function getLocalizedPoiName(
  poi: Pick<Poi, "id" | "name"> | null | undefined,
  locale: Locale
): string {
  if (!poi) return "";
  return resolveSeedField(locale, `seed.pois.${poi.id}.name`, poi.name);
}

export function getLocalizedPoiDescription(
  poi: Pick<Poi, "id" | "description"> | null | undefined,
  locale: Locale
): string {
  if (!poi) return "";
  return resolveSeedField(
    locale,
    `seed.pois.${poi.id}.description`,
    poi.description
  );
}

export function useTranslation() {
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>): string =>
      translateKey(locale, key, params),
    [locale]
  );

  // Affiche le nom japonais (Kanji/Kana) en mode JP si disponible
  const getGeoName = useCallback(
    (entity: { name: string; nameJa?: string } | null | undefined): string => {
      if (!entity) return "";
      if (locale === "ja" && entity.nameJa && entity.nameJa.trim().length > 0) {
        return entity.nameJa;
      }
      return entity.name;
    },
    [locale]
  );

  const getPoiName = useCallback(
    (poi: Pick<Poi, "id" | "name"> | null | undefined): string =>
      getLocalizedPoiName(poi, locale),
    [locale]
  );

  const getPoiDescription = useCallback(
    (poi: Pick<Poi, "id" | "description"> | null | undefined): string =>
      getLocalizedPoiDescription(poi, locale),
    [locale]
  );

  const getItineraryName = useCallback(
    (itinerary: Pick<Itinerary, "id" | "name"> | null | undefined): string => {
      if (!itinerary) return "";
      return resolveSeedField(
        locale,
        `seed.itineraries.${itinerary.id}.name`,
        itinerary.name
      );
    },
    [locale]
  );

  const getItineraryDescription = useCallback(
    (
      itinerary: Pick<Itinerary, "id" | "description"> | null | undefined
    ): string => {
      if (!itinerary) return "";
      return resolveSeedField(
        locale,
        `seed.itineraries.${itinerary.id}.description`,
        itinerary.description
      );
    },
    [locale]
  );

  const getDayTitle = useCallback(
    (day: Pick<ItineraryDay, "id" | "title"> | null | undefined): string => {
      if (!day) return "";
      return resolveSeedField(locale, `seed.days.${day.id}`, day.title);
    },
    [locale]
  );

  const getItineraryItemNotes = useCallback(
    (
      item: Pick<ItineraryItem, "id" | "notes"> | null | undefined
    ): string => {
      if (!item) return "";
      return resolveSeedField(
        locale,
        `seed.itineraryItems.${item.id}.notes`,
        item.notes
      );
    },
    [locale]
  );

  return {
    t,
    getGeoName,
    getPoiName,
    getPoiDescription,
    getItineraryName,
    getItineraryDescription,
    getDayTitle,
    getItineraryItemNotes,
    locale,
    setLocale,
  };
}