// src/data/tokyoWardsGeoJson.ts
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from "geojson";
import rawTokyoWards from "./tokyo-wards.json";
import { Ward } from "@/types";

export interface TokyoWardProperties {
  wardId: string;
  name: string;
  nameJa: string;
  center: [number, number];
}

export type TokyoWardFeature = Feature<Polygon | MultiPolygon, TokyoWardProperties>;
export type TokyoWardsFeatureCollection = FeatureCollection<
  Polygon | MultiPolygon,
  TokyoWardProperties
>;

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-\s]?ku$/i, "")
    .trim();
}

export function resolveTokyoWardFeatures(storeWards: Ward[]): TokyoWardFeature[] {
  const collection = rawTokyoWards as unknown as TokyoWardsFeatureCollection;

  return collection.features.map((feat) => {
    const featNorm = normalize(feat.properties.name);
    const featJa = feat.properties.nameJa;

    const matchedWard = storeWards.find(
      (w) =>
        (featJa && w.nameJa === featJa) ||
        normalize(w.name) === featNorm ||
        normalize(w.id).includes(featNorm)
    );

    return {
      ...feat,
      properties: {
        ...feat.properties,
        wardId: matchedWard ? matchedWard.id : `ward-${featNorm}`,
        name: matchedWard?.name || feat.properties.name,
        nameJa: matchedWard?.nameJa || feat.properties.nameJa,
      },
    };
  });
}