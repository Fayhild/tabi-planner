import {
  Region,
  Prefecture,
  City,
  Ward,
  District,
  PoiCategory,
  PoiStatus,
  PoiPriority,
} from "@/types";
import { CATEGORIES, categoryLabels } from "@/components/shared/CategoryIcon";
import { statusLabels } from "@/components/shared/StatusBadge";
import { priorityLabels } from "@/components/shared/PriorityBadge";

export const VALID_CATEGORIES: PoiCategory[] = CATEGORIES;

export const VALID_STATUSES: PoiStatus[] = ["to_visit", "visited", "favorite"];

export const VALID_PRIORITIES: PoiPriority[] = ["high", "medium", "low"];

export function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

export function parseJsonObject(raw: string): Record<string, unknown> {
  const cleaned = stripMarkdownJsonFence(raw);
  if (!cleaned) {
    throw new Error("Le JSON est vide.");
  }
  const parsed: unknown = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Fournissez un objet JSON unique ({ ... }).");
  }
  return parsed as Record<string, unknown>;
}

export interface GeoReferenceContext {
  regions: Region[];
  prefectures: Prefecture[];
  cities: City[];
  wards: Ward[];
  districts: District[];
}

export function buildCityJsonTemplate(values?: {
  name?: string;
  nameJa?: string;
  prefectureId?: string;
  latitude?: number | null;
  longitude?: number | null;
}): string {
  return JSON.stringify(
    {
      name: values?.name ?? "",
      nameJa: values?.nameJa ?? "",
      prefectureId: values?.prefectureId ?? "",
      latitude: values?.latitude ?? null,
      longitude: values?.longitude ?? null,
    },
    null,
    2
  );
}

export function buildPoiJsonTemplate(values?: {
  name?: string;
  category?: PoiCategory;
  description?: string;
  imageUrl?: string;
  status?: PoiStatus;
  priority?: PoiPriority;
  latitude?: number;
  longitude?: number;
  regionId?: string;
  prefectureId?: string;
  cityId?: string;
  wardId?: string;
  districtId?: string;
}): string {
  const prefId = values?.prefectureId ?? "";
  const isTokyo = prefId === "pref-tokyo";

  const base: Record<string, unknown> = {
    name: values?.name ?? "",
    category: values?.category ?? "temple",
    description: values?.description ?? "",
    imageUrl: "",
    status: values?.status ?? "to_visit",
    priority: values?.priority ?? "medium",
    latitude: values?.latitude ?? 35.6762,
    longitude: values?.longitude ?? 139.6503,
    regionId: values?.regionId ?? "",
    prefectureId: prefId,
  };

  if (isTokyo) {
    base.wardId = values?.wardId ?? "";
    if (values?.districtId) {
      base.districtId = values.districtId;
    }
  } else {
    base.cityId = values?.cityId ?? "";
  }

  return JSON.stringify(base, null, 2);
}

export function buildAiPrompt(params: {
  target: "city" | "district" | "poi";
  placeNameOrHint?: string;
  geo: GeoReferenceContext;
}): string {
  const { target, placeNameOrHint = "<NOM_DU_LIEU>", geo } = params;

  const compactPrefs = geo.prefectures.map((p) => ({
    id: p.id,
    name: p.name,
    regionId: p.regionId,
  }));

  const compactCities = geo.cities.map((c) => ({
    id: c.id,
    name: c.name,
    prefectureId: c.prefectureId,
  }));

  const compactWards = geo.wards.map((w) => ({
    id: w.id,
    name: w.name,
  }));

  const citySchema = buildCityJsonTemplate();

  const schemaExample =
    target === "poi"
      ? buildPoiJsonTemplate()
      : target === "district"
      ? JSON.stringify(
          {
            name: "",
            nameJa: "",
            wardId: "",
          },
          null,
          2
        )
      : citySchema;

  const lines = [
    `Remplis uniquement un objet JSON valide (sans champ "id", sans champ "hidden") pour le lieu : "${placeNameOrHint}".`,
    "Règle de clés : n'inclus jamais de clé vide ou inutile. Pour un POI hors Tokyo, mets \"cityId\" et OMETS \"wardId\" et \"districtId\". Pour Tokyo (\"pref-tokyo\"), mets \"wardId\" (et \"districtId\" si pertinent) et OMETS \"cityId\".",
  ];

  if (target === "poi") {
    lines.push(
      "Règles fixes : laisse toujours \"imageUrl\" vide (\"\"), laisse toujours \"status\" sur \"to_visit\" et \"priority\" sur \"medium\" (sauf demande explicite).",
      "Si la ville n'existe pas dans cities ci-dessous, ajoute après le JSON du POI un second objet JSON strictement conforme à ce schéma (sans \"id\" ni \"hidden\", dans cet ordre exact) :",
      citySchema,
      `categories autorisées : ${JSON.stringify(
        VALID_CATEGORIES.map((k) => ({ value: k, label: categoryLabels[k] }))
      )}`,
      `statuses autorisés : ${JSON.stringify(
        VALID_STATUSES.map((k) => ({ value: k, label: statusLabels[k] }))
      )}`,
      `priorities autorisées : ${JSON.stringify(
        VALID_PRIORITIES.map((k) => ({ value: k, label: priorityLabels[k] }))
      )}`
    );
  } else {
    lines.push("Utilise uniquement les IDs existants fournis ci-dessous.");
  }

  lines.push(
    "",
    "Structure attendue :",
    schemaExample,
    "",
    "Références existantes :",
    `regions: ${JSON.stringify(geo.regions.map((r) => ({ id: r.id, name: r.name })))}`,
    `prefectures: ${JSON.stringify(compactPrefs)}`,
    `cities: ${JSON.stringify(compactCities)}`,
    `wards: ${JSON.stringify(compactWards)}`
  );

  return lines.join("\n");
}