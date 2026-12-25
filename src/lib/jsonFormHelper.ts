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

export function extractJsonObjects(raw: string): Record<string, unknown>[] {
  const cleaned = stripMarkdownJsonFence(raw).trim();
  if (!cleaned) {
    throw new Error("Le contenu est vide.");
  }

  try {
    const parsed: unknown = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === "object" && !Array.isArray(item)
      );
    }
    if (parsed && typeof parsed === "object") {
      return [parsed as Record<string, unknown>];
    }
  } catch {
    // Fallback vers extraction des blocs ```json``` ou objets {...}
  }

  const objects: Record<string, unknown>[] = [];
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(raw)) !== null) {
    const block = match[1].trim();
    if (!block) continue;
    const parsed: unknown = JSON.parse(block);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          objects.push(item as Record<string, unknown>);
        }
      }
    } else if (parsed && typeof parsed === "object") {
      objects.push(parsed as Record<string, unknown>);
    }
  }

  if (objects.length > 0) return objects;

  let depth = 0;
  let start = -1;
  let inString = false;
  let escape = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && start !== -1) {
        const candidate = raw.slice(start, i + 1);
        const parsed: unknown = JSON.parse(candidate);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          objects.push(parsed as Record<string, unknown>);
        }
        start = -1;
      }
    }
  }

  if (objects.length === 0) {
    throw new Error("Aucun objet JSON valide trouvé dans la réponse.");
  }
  return objects;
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

export function buildDistrictJsonTemplate(values?: {
  name?: string;
  nameJa?: string;
  wardId?: string;
}): string {
  return JSON.stringify(
    {
      name: values?.name ?? "",
      nameJa: values?.nameJa ?? "",
      wardId: values?.wardId ?? "",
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
    base.districtId = values?.districtId ?? "";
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
  const cityWithIdSchema = JSON.stringify(
    {
      id: "<uuid-v4>",
      name: "",
      nameJa: "",
      prefectureId: "",
      latitude: null,
      longitude: null,
    },
    null,
    2
  );
  const districtSchema = buildDistrictJsonTemplate();
  const poiSchema = buildPoiJsonTemplate();

  const targetLabel =
    target === "district"
      ? "un QUARTIER de Tokyo (district, PAS un POI)"
      : target === "city"
      ? "une VILLE hors Tokyo (city, PAS un POI)"
      : "un POINT D'INTÉRÊT (POI)";

  const lines = [
    `Tu dois préparer les données pour ${targetLabel} : "${placeNameOrHint}".`,
    "Réponds en deux parties dans cet ordre exact :",
    "1) D'abord une FICHE RECAP MINIMALISTE (texte/markdown court) : Nom, Kanji, Catégorie, Région / Préfecture / Ville ou Arrondissement, Coordonnées (lat, lng), résumé court, et photo du lieu.",
    "2) Ensuite UNIQUEMENT le(s) bloc(s) ```json``` prêt(s) à copier-coller.",
    "",
    "Règles JSON générales :",
    "- N'inclus jamais de clé vide ou inutile.",
  ];

  if (target === "district") {
    lines.push(
      "- TYPE OBLIGATOIRE : QUARTIER uniquement. INTERDIT de renvoyer un POI (pas de category, status, priority, latitude, longitude, regionId, prefectureId, cityId).",
      '- Sans champ "id". Utilise uniquement un "wardId" existant dans wards ci-dessous.',
      "",
      "Schéma Quartier OBLIGATOIRE :",
      districtSchema
    );
  } else if (target === "city") {
    lines.push(
      "- TYPE OBLIGATOIRE : VILLE uniquement. INTERDIT de renvoyer un POI ou un quartier.",
      '- Sans champ "id". Utilise uniquement un "prefectureId" existant dans prefectures ci-dessous.',
      "",
      "Schéma Ville OBLIGATOIRE :",
      citySchema
    );
  } else {
    lines.push(
      '- Pour un POI hors Tokyo, remplis "cityId" et OMETS "wardId" et "districtId".',
      '- Pour Tokyo ("pref-tokyo"), remplis "wardId" (et "districtId" si pertinent) et OMETS "cityId".',
      '- Règles fixes : laisse "imageUrl" vide (""), "status" sur "to_visit" et "priority" sur "medium" (sauf demande explicite).',
      '- Si la ville n\'existe pas dans cities ci-dessous : ajoute un second bloc ```json``` pour la ville avec un UUID v4 dans "id", puis mets ce même UUID dans "cityId" du JSON du POI.',
      `categories autorisées : ${JSON.stringify(
        VALID_CATEGORIES.map((k) => ({ value: k, label: categoryLabels[k] }))
      )}`,
      `statuses autorisés : ${JSON.stringify(
        VALID_STATUSES.map((k) => ({ value: k, label: statusLabels[k] }))
      )}`,
      `priorities autorisées : ${JSON.stringify(
        VALID_PRIORITIES.map((k) => ({ value: k, label: priorityLabels[k] }))
      )}`,
      "",
      "Schéma POI OBLIGATOIRE :",
      poiSchema,
      "",
      "Schéma Ville (UNIQUEMENT si la ville est absente de cities, avec id UUID v4) :",
      cityWithIdSchema
    );
  }

  lines.push(
    "",
    "Références existantes :",
    `regions: ${JSON.stringify(geo.regions.map((r) => ({ id: r.id, name: r.name })))}`,
    `prefectures: ${JSON.stringify(compactPrefs)}`,
    `cities: ${JSON.stringify(compactCities)}`,
    `wards: ${JSON.stringify(compactWards)}`
  );

  return lines.join("\n");
}