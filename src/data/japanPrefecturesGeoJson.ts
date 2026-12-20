// src/data/japanPrefecturesGeoJson.ts
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from "geojson";
import { feature, merge } from "topojson-client";
import type {
  Topology,
  GeometryCollection,
  Polygon as TopoPolygon,
  MultiPolygon as TopoMultiPolygon,
} from "topojson-specification";
import rawJapanTopology from "./japan.topo.json";
import { City, Poi } from "@/types";

export interface JapanPrefectureProperties {
  jisCode: number;
  prefectureId: string;
  regionId: string;
  name: string;
  nameJa: string;
  /** Centre visuel [latitude, longitude] sur la masse terrestre principale */
  center: [number, number];
}

export type JapanPrefectureFeature = Feature<
  Polygon | MultiPolygon,
  JapanPrefectureProperties
>;

export type JapanPrefecturesFeatureCollection = FeatureCollection<
  Polygon | MultiPolygon,
  JapanPrefectureProperties
>;

interface RawJapanObjectProperties {
  id: number; // Code JIS officiel 1..47
  nam: string;
  nam_ja: string;
}

/**
 * Correspondance officielle des 47 codes JIS (1..47) avec les IDs de Tabi Planner
 */
const JIS_TO_PREFECTURE: Record<
  number,
  { prefectureId: string; regionId: string; name: string; nameJa: string }
> = {
  1: { prefectureId: "pref-hokkaido", regionId: "region-hokkaido", name: "Hokkaidō", nameJa: "北海道" },
  2: { prefectureId: "pref-aomori", regionId: "region-tohoku", name: "Aomori", nameJa: "青森県" },
  3: { prefectureId: "pref-iwate", regionId: "region-tohoku", name: "Iwate", nameJa: "岩手県" },
  4: { prefectureId: "pref-miyagi", regionId: "region-tohoku", name: "Miyagi", nameJa: "宮城県" },
  5: { prefectureId: "pref-akita", regionId: "region-tohoku", name: "Akita", nameJa: "秋田県" },
  6: { prefectureId: "pref-yamagata", regionId: "region-tohoku", name: "Yamagata", nameJa: "山形県" },
  7: { prefectureId: "pref-fukushima", regionId: "region-tohoku", name: "Fukushima", nameJa: "福島県" },
  8: { prefectureId: "pref-ibaraki", regionId: "region-kanto", name: "Ibaraki", nameJa: "茨城県" },
  9: { prefectureId: "pref-tochigi", regionId: "region-kanto", name: "Tochigi", nameJa: "栃木県" },
  10: { prefectureId: "pref-gunma", regionId: "region-kanto", name: "Gunma", nameJa: "群馬県" },
  11: { prefectureId: "pref-saitama", regionId: "region-kanto", name: "Saitama", nameJa: "埼玉県" },
  12: { prefectureId: "pref-chiba", regionId: "region-kanto", name: "Chiba", nameJa: "千葉県" },
  13: { prefectureId: "pref-tokyo", regionId: "region-kanto", name: "Tokyo", nameJa: "東京都" },
  14: { prefectureId: "pref-kanagawa", regionId: "region-kanto", name: "Kanagawa", nameJa: "神奈川県" },
  15: { prefectureId: "pref-niigata", regionId: "region-chubu", name: "Niigata", nameJa: "新潟県" },
  16: { prefectureId: "pref-toyama", regionId: "region-chubu", name: "Toyama", nameJa: "富山県" },
  17: { prefectureId: "pref-ishikawa", regionId: "region-chubu", name: "Ishikawa", nameJa: "石川県" },
  18: { prefectureId: "pref-fukui", regionId: "region-chubu", name: "Fukui", nameJa: "福井県" },
  19: { prefectureId: "pref-yamanashi", regionId: "region-chubu", name: "Yamanashi", nameJa: "山梨県" },
  20: { prefectureId: "pref-nagano", regionId: "region-chubu", name: "Nagano", nameJa: "長野県" },
  21: { prefectureId: "pref-gifu", regionId: "region-chubu", name: "Gifu", nameJa: "岐阜県" },
  22: { prefectureId: "pref-shizuoka", regionId: "region-chubu", name: "Shizuoka", nameJa: "静岡県" },
  23: { prefectureId: "pref-aichi", regionId: "region-chubu", name: "Aichi", nameJa: "愛知県" },
  24: { prefectureId: "pref-mie", regionId: "region-kansai", name: "Mie", nameJa: "三重県" },
  25: { prefectureId: "pref-shiga", regionId: "region-kansai", name: "Shiga", nameJa: "滋賀県" },
  26: { prefectureId: "pref-kyoto", regionId: "region-kansai", name: "Kyoto", nameJa: "京都府" },
  27: { prefectureId: "pref-osaka", regionId: "region-kansai", name: "Osaka", nameJa: "大阪府" },
  28: { prefectureId: "pref-hyogo", regionId: "region-kansai", name: "Hyōgo", nameJa: "兵庫県" },
  29: { prefectureId: "pref-nara", regionId: "region-kansai", name: "Nara", nameJa: "奈良県" },
  30: { prefectureId: "pref-wakayama", regionId: "region-kansai", name: "Wakayama", nameJa: "和歌山県" },
  31: { prefectureId: "pref-tottori", regionId: "region-chugoku", name: "Tottori", nameJa: "鳥取県" },
  32: { prefectureId: "pref-shimane", regionId: "region-chugoku", name: "Shimane", nameJa: "島根県" },
  33: { prefectureId: "pref-okayama", regionId: "region-chugoku", name: "Okayama", nameJa: "岡山県" },
  34: { prefectureId: "pref-hiroshima", regionId: "region-chugoku", name: "Hiroshima", nameJa: "広島県" },
  35: { prefectureId: "pref-yamaguchi", regionId: "region-chugoku", name: "Yamaguchi", nameJa: "山口県" },
  36: { prefectureId: "pref-tokushima", regionId: "region-shikoku", name: "Tokushima", nameJa: "徳島県" },
  37: { prefectureId: "pref-kagawa", regionId: "region-shikoku", name: "Kagawa", nameJa: "香川県" },
  38: { prefectureId: "pref-ehime", regionId: "region-shikoku", name: "Ehime", nameJa: "愛媛県" },
  39: { prefectureId: "pref-kochi", regionId: "region-shikoku", name: "Kōchi", nameJa: "高知県" },
  40: { prefectureId: "pref-fukuoka", regionId: "region-kyushu", name: "Fukuoka", nameJa: "福岡県" },
  41: { prefectureId: "pref-saga", regionId: "region-kyushu", name: "Saga", nameJa: "佐賀県" },
  42: { prefectureId: "pref-nagasaki", regionId: "region-kyushu", name: "Nagasaki", nameJa: "長崎県" },
  43: { prefectureId: "pref-kumamoto", regionId: "region-kyushu", name: "Kumamoto", nameJa: "熊本県" },
  44: { prefectureId: "pref-oita", regionId: "region-kyushu", name: "Ōita", nameJa: "大分県" },
  45: { prefectureId: "pref-miyazaki", regionId: "region-kyushu", name: "Miyazaki", nameJa: "宮崎県" },
  46: { prefectureId: "pref-kagoshima", regionId: "region-kyushu", name: "Kagoshima", nameJa: "鹿児島県" },
  47: { prefectureId: "pref-okinawa", regionId: "region-okinawa", name: "Okinawa", nameJa: "沖縄県" },
};

/**
 * Calcule le centre [lat, lng] du polygone principal (le plus grand anneau)
 * afin d'éviter que les îles éloignées (Okinawa, Tokyo/Ogasawara, Kagoshima) ne décentrent le badge.
 */
function computeMainLandmassCenter(
  geometry: Polygon | MultiPolygon
): [number, number] {
  const rings: number[][][] =
    geometry.type === "Polygon"
      ? [geometry.coordinates[0]]
      : geometry.coordinates.map((poly) => poly[0]);

  let mainRing = rings[0] || [];
  let maxLen = mainRing.length;

  for (const ring of rings) {
    if (ring.length > maxLen) {
      maxLen = ring.length;
      mainRing = ring;
    }
  }

  if (mainRing.length === 0) return [36.5, 138.0];

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const [lng, lat] of mainRing) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
}

// Décodage unique au chargement du module
const topology = rawJapanTopology as unknown as Topology<{
  japan: GeometryCollection<RawJapanObjectProperties>;
}>;

const objectKey = Object.keys(topology.objects)[0] as "japan";
const rawCollection = feature(topology, topology.objects[objectKey]);

const decodedFeatures: JapanPrefectureFeature[] = [];

for (const rawFeat of rawCollection.features) {
  const jisCode = Number(rawFeat.properties?.id);
  const meta = JIS_TO_PREFECTURE[jisCode];
  if (!meta || !rawFeat.geometry) continue;

  const geom = rawFeat.geometry as Polygon | MultiPolygon;
  decodedFeatures.push({
    type: "Feature",
    properties: {
      jisCode,
      prefectureId: meta.prefectureId,
      regionId: meta.regionId,
      name: meta.name,
      nameJa: meta.nameJa,
      center: computeMainLandmassCenter(geom),
    },
    geometry: geom,
  });
}

export const JAPAN_PREFECTURES_GEOJSON: JapanPrefecturesFeatureCollection = {
  type: "FeatureCollection",
  features: decodedFeatures,
};

/**
 * Fusionne topologiquement les préfectures visibles d'une région en un seul MultiPolygon
 * sans frontières internes entre préfectures (rendu Seterra).
 */
export function buildMergedRegionFeature(
  regionId: string,
  visiblePrefectureIds: Set<string>
): Feature<MultiPolygon, { regionId: string }> | null {
  const geometries = topology.objects[objectKey].geometries.filter(
    (
      geom
    ): geom is
      | TopoPolygon<RawJapanObjectProperties>
      | TopoMultiPolygon<RawJapanObjectProperties> => {
      if (geom.type !== "Polygon" && geom.type !== "MultiPolygon") {
        return false;
      }
      const jisCode = Number(geom.properties?.id);
      const meta = JIS_TO_PREFECTURE[jisCode];
      return Boolean(
        meta &&
          meta.regionId === regionId &&
          visiblePrefectureIds.has(meta.prefectureId)
      );
    }
  );

  if (geometries.length === 0) return null;

  const mergedGeometry = merge(topology, geometries);
  return {
    type: "Feature",
    properties: { regionId },
    geometry: mergedGeometry,
  };
}

export const REGION_DEFAULT_CENTERS: Record<string, [number, number]> = {
  "region-hokkaido": [43.4, 142.8],
  "region-tohoku": [39.15, 140.75],
  "region-kanto": [36.15, 139.75],
  "region-chubu": [36.15, 137.65],
  "region-kansai": [34.85, 135.55],
  "region-chugoku": [34.78, 132.85],
  "region-shikoku": [33.65, 133.55],
  "region-kyushu": [32.72, 130.85],
  "region-okinawa": [26.48, 127.95],
};

export function getRegionVisualCenter(
  regionId: string,
  visiblePrefectureIds: Set<string>
): [number, number] {
  const visibleFeatures = JAPAN_PREFECTURES_GEOJSON.features.filter(
    (f) =>
      f.properties.regionId === regionId &&
      visiblePrefectureIds.has(f.properties.prefectureId)
  );

  if (visibleFeatures.length === 0) {
    return REGION_DEFAULT_CENTERS[regionId] || [36.5, 138.0];
  }

  let latSum = 0;
  let lngSum = 0;
  for (const feat of visibleFeatures) {
    latSum += feat.properties.center[0];
    lngSum += feat.properties.center[1];
  }

  return [latSum / visibleFeatures.length, lngSum / visibleFeatures.length];
}

// --- Référentiel local hors-ligne des villes japonaises ---
const JAPAN_CITY_GAZETTEER: Record<string, [number, number]> = {
  "city-kyoto": [35.0116, 135.7681],
  "city-osaka": [34.6937, 135.5023],
  "city-nara": [34.6851, 135.8048],
  "city-sapporo": [43.0618, 141.3545],
  "city-hiroshima": [34.3853, 132.4553],
  "city-yokohama": [35.4437, 139.638],
  "city-kamakura": [35.3192, 139.5467],
  "city-fukuoka": [33.5902, 130.4017],
  "city-naha": [26.2124, 127.6809],
  sapporo: [43.0618, 141.3545],
  hakodate: [41.7687, 140.7288],
  otaru: [43.1907, 140.9947],
  asahikawa: [43.7706, 142.365],
  furano: [43.3421, 142.3832],
  aomori: [40.8222, 140.7474],
  hirosaki: [40.6031, 140.464],
  morioka: [39.702, 141.1545],
  sendai: [38.2682, 140.8694],
  akita: [39.72, 140.1025],
  yamagata: [38.2554, 140.3396],
  fukushima: [37.7608, 140.4747],
  mito: [36.3659, 140.4712],
  utsunomiya: [36.5551, 139.8828],
  nikko: [36.7199, 139.6982],
  maebashi: [36.3895, 139.0634],
  saitama: [35.8617, 139.6455],
  kawagoe: [35.9251, 139.4858],
  chiba: [35.6074, 140.1065],
  narita: [35.7767, 140.3188],
  yokohama: [35.4437, 139.638],
  kamakura: [35.3192, 139.5467],
  hakone: [35.2324, 139.1069],
  niigata: [37.9161, 139.0364],
  toyama: [36.6953, 137.2113],
  kanazawa: [36.5613, 136.6562],
  fukui: [36.0641, 136.2195],
  kofu: [35.6623, 138.5683],
  nagano: [36.6485, 138.1942],
  matsumoto: [36.238, 137.972],
  gifu: [35.4233, 136.7607],
  takayama: [36.1461, 137.2522],
  shizuoka: [34.9756, 138.3828],
  nagoya: [35.1815, 136.9066],
  ise: [34.4875, 136.7094],
  otsu: [35.0179, 135.8549],
  kyoto: [35.0116, 135.7681],
  uji: [34.8843, 135.7997],
  osaka: [34.6937, 135.5023],
  kobe: [34.6901, 135.1955],
  himeji: [34.8151, 134.6853],
  nara: [34.6851, 135.8048],
  wakayama: [34.2305, 135.1708],
  tottori: [35.5011, 134.2351],
  matsue: [35.4681, 133.0484],
  okayama: [34.6551, 133.9195],
  kurashiki: [34.585, 133.772],
  hiroshima: [34.3853, 132.4553],
  miyajima: [34.296, 132.3198],
  yamaguchi: [34.1785, 131.4737],
  tokushima: [34.0703, 134.5548],
  takamatsu: [34.3428, 134.0466],
  matsuyama: [33.8392, 132.7656],
  kochi: [33.5597, 133.5311],
  fukuoka: [33.5902, 130.4017],
  saga: [33.2635, 130.3009],
  nagasaki: [32.7503, 129.8777],
  kumamoto: [32.8031, 130.7079],
  oita: [33.2396, 131.6093],
  beppu: [33.2846, 131.4912],
  miyazaki: [31.9077, 131.4202],
  kagoshima: [31.5966, 130.5571],
  naha: [26.2124, 127.6809],
};

function normalizeCityKey(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
}

function isValidLatLng(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function resolveCityCoordinates(
  city: City,
  visiblePoisInCity: Poi[]
): [number, number] {
  const { latitude, longitude } = city;
  if (isValidLatLng(latitude, longitude) && typeof longitude === "number") {
    return [latitude, longitude];
  }

  if (JAPAN_CITY_GAZETTEER[city.id]) {
    return JAPAN_CITY_GAZETTEER[city.id];
  }
  // ... reste de la fonction inchangé

  const normalized = normalizeCityKey(city.name);
  if (normalized && JAPAN_CITY_GAZETTEER[normalized]) {
    return JAPAN_CITY_GAZETTEER[normalized];
  }

  if (visiblePoisInCity.length > 0) {
    const lat =
      visiblePoisInCity.reduce((sum, p) => sum + p.latitude, 0) /
      visiblePoisInCity.length;
    const lng =
      visiblePoisInCity.reduce((sum, p) => sum + p.longitude, 0) /
      visiblePoisInCity.length;
    return [lat, lng];
  }

  const prefFeature = JAPAN_PREFECTURES_GEOJSON.features.find(
    (f) => f.properties.prefectureId === city.prefectureId
  );
  const base = prefFeature?.properties.center || [36.5, 138.0];

  let hash = 0;
  for (let i = 0; i < city.id.length; i++) {
    hash = (hash * 31 + city.id.charCodeAt(i)) | 0;
  }
  const latOffset = ((hash % 15) - 7) * 0.015;
  const lngOffset = (((hash >> 4) % 15) - 7) * 0.015;

  return [base[0] + latOffset, base[1] + lngOffset];
}