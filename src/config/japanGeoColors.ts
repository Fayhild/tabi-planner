// src/config/japanGeoColors.ts

export interface RegionColorConfig {
  regionId: string;
  name: string;
  nameJa: string;
  /** Couleur dominante de la région */
  color: string;
  /** Couleur de bordure solide Seterra */
  borderColor: string;
  /** Couleur du badge compteur */
  badgeBg: string;
}

export interface PrefectureColorConfig {
  prefectureId: string;
  regionId: string;
  name: string;
  nameJa: string;
  /** Nuance harmonisée rattachée à la région parente */
  color: string;
  /** Couleur de bordure solide */
  borderColor: string;
}

export const REGION_GEO_COLORS: Record<string, RegionColorConfig> = {
  "region-hokkaido": {
    regionId: "region-hokkaido",
    name: "Hokkaidō",
    nameJa: "北海道",
    color: "#0D9488", // Teal profond
    borderColor: "#0F766E",
    badgeBg: "#0F766E",
  },
  "region-tohoku": {
    regionId: "region-tohoku",
    name: "Tōhoku",
    nameJa: "東北",
    color: "#4F46E5", // Indigo
    borderColor: "#3730A3",
    badgeBg: "#4338CA",
  },
  "region-kanto": {
    regionId: "region-kanto",
    name: "Kantō",
    nameJa: "関東",
    color: "#E11D48", // Rouge / Corail vermillon
    borderColor: "#9F1239",
    badgeBg: "#BE123C",
  },
  "region-chubu": {
    regionId: "region-chubu",
    name: "Chūbu",
    nameJa: "中部",
    color: "#D97706", // Ambre / Or chaud
    borderColor: "#92400E",
    badgeBg: "#B45309",
  },
  "region-kansai": {
    regionId: "region-kansai",
    name: "Kansai",
    nameJa: "関西",
    color: "#2563EB", // Bleu royal dominant
    borderColor: "#1E40AF",
    badgeBg: "#1D4ED8",
  },
  "region-chugoku": {
    regionId: "region-chugoku",
    name: "Chūgoku",
    nameJa: "中国",
    color: "#059669", // Émeraude
    borderColor: "#065F46",
    badgeBg: "#047857",
  },
  "region-shikoku": {
    regionId: "region-shikoku",
    name: "Shikoku",
    nameJa: "四国",
    color: "#EA580C", // Orange terracotta
    borderColor: "#9A3412",
    badgeBg: "#C2410C",
  },
  "region-kyushu": {
    regionId: "region-kyushu",
    name: "Kyūshū",
    nameJa: "九州",
    color: "#7C3AED", // Violet impérial
    borderColor: "#5B21B6",
    badgeBg: "#6D28D9",
  },
  "region-okinawa": {
    regionId: "region-okinawa",
    name: "Okinawa",
    nameJa: "沖縄",
    color: "#0891B2", // Turquoise lagon
    borderColor: "#155E75",
    badgeBg: "#0E7490",
  },
};

export const PREFECTURE_GEO_COLORS: Record<string, PrefectureColorConfig> = {
  // 1. Hokkaidō (Nuance Teal)
  "pref-hokkaido": {
    prefectureId: "pref-hokkaido",
    regionId: "region-hokkaido",
    name: "Hokkaidō",
    nameJa: "北海道",
    color: "#14B8A6",
    borderColor: "#0F766E",
  },

  // 2. Tōhoku (6 nuances d'Indigo / Bleu-violet)
  "pref-aomori": {
    prefectureId: "pref-aomori",
    regionId: "region-tohoku",
    name: "Aomori",
    nameJa: "青森県",
    color: "#3730A3",
    borderColor: "#312E81",
  },
  "pref-iwate": {
    prefectureId: "pref-iwate",
    regionId: "region-tohoku",
    name: "Iwate",
    nameJa: "岩手県",
    color: "#4338CA",
    borderColor: "#312E81",
  },
  "pref-miyagi": {
    prefectureId: "pref-miyagi",
    regionId: "region-tohoku",
    name: "Miyagi",
    nameJa: "宮城県",
    color: "#4F46E5",
    borderColor: "#3730A3",
  },
  "pref-akita": {
    prefectureId: "pref-akita",
    regionId: "region-tohoku",
    name: "Akita",
    nameJa: "秋田県",
    color: "#6366F1",
    borderColor: "#3730A3",
  },
  "pref-yamagata": {
    prefectureId: "pref-yamagata",
    regionId: "region-tohoku",
    name: "Yamagata",
    nameJa: "山形県",
    color: "#818CF8",
    borderColor: "#4338CA",
  },
  "pref-fukushima": {
    prefectureId: "pref-fukushima",
    regionId: "region-tohoku",
    name: "Fukushima",
    nameJa: "福島県",
    color: "#A5B4FC",
    borderColor: "#4338CA",
  },

  // 3. Kantō (7 nuances de Rouge / Rose-Corail)
  "pref-ibaraki": {
    prefectureId: "pref-ibaraki",
    regionId: "region-kanto",
    name: "Ibaraki",
    nameJa: "茨城県",
    color: "#9F1239",
    borderColor: "#881337",
  },
  "pref-tochigi": {
    prefectureId: "pref-tochigi",
    regionId: "region-kanto",
    name: "Tochigi",
    nameJa: "栃木県",
    color: "#BE123C",
    borderColor: "#881337",
  },
  "pref-gunma": {
    prefectureId: "pref-gunma",
    regionId: "region-kanto",
    name: "Gunma",
    nameJa: "群馬県",
    color: "#E11D48",
    borderColor: "#9F1239",
  },
  "pref-saitama": {
    prefectureId: "pref-saitama",
    regionId: "region-kanto",
    name: "Saitama",
    nameJa: "埼玉県",
    color: "#F43F5E",
    borderColor: "#9F1239",
  },
  "pref-chiba": {
    prefectureId: "pref-chiba",
    regionId: "region-kanto",
    name: "Chiba",
    nameJa: "千葉県",
    color: "#FB7185",
    borderColor: "#BE123C",
  },
  "pref-tokyo": {
    prefectureId: "pref-tokyo",
    regionId: "region-kanto",
    name: "Tokyo",
    nameJa: "東京都",
    color: "#C53D43",
    borderColor: "#881337",
  },
  "pref-kanagawa": {
    prefectureId: "pref-kanagawa",
    regionId: "region-kanto",
    name: "Kanagawa",
    nameJa: "神奈川県",
    color: "#FDA4AF",
    borderColor: "#BE123C",
  },

  // 4. Chūbu (9 nuances d'Ambre / Or)
  "pref-niigata": {
    prefectureId: "pref-niigata",
    regionId: "region-chubu",
    name: "Niigata",
    nameJa: "新潟県",
    color: "#78350F",
    borderColor: "#78350F",
  },
  "pref-toyama": {
    prefectureId: "pref-toyama",
    regionId: "region-chubu",
    name: "Toyama",
    nameJa: "富山県",
    color: "#92400E",
    borderColor: "#78350F",
  },
  "pref-ishikawa": {
    prefectureId: "pref-ishikawa",
    regionId: "region-chubu",
    name: "Ishikawa",
    nameJa: "石川県",
    color: "#B45309",
    borderColor: "#78350F",
  },
  "pref-fukui": {
    prefectureId: "pref-fukui",
    regionId: "region-chubu",
    name: "Fukui",
    nameJa: "福井県",
    color: "#D97706",
    borderColor: "#92400E",
  },
  "pref-yamanashi": {
    prefectureId: "pref-yamanashi",
    regionId: "region-chubu",
    name: "Yamanashi",
    nameJa: "山梨県",
    color: "#EAB308",
    borderColor: "#92400E",
  },
  "pref-nagano": {
    prefectureId: "pref-nagano",
    regionId: "region-chubu",
    name: "Nagano",
    nameJa: "長野県",
    color: "#F59E0B",
    borderColor: "#92400E",
  },
  "pref-gifu": {
    prefectureId: "pref-gifu",
    regionId: "region-chubu",
    name: "Gifu",
    nameJa: "岐阜県",
    color: "#FBBF24",
    borderColor: "#B45309",
  },
  "pref-shizuoka": {
    prefectureId: "pref-shizuoka",
    regionId: "region-chubu",
    name: "Shizuoka",
    nameJa: "静岡県",
    color: "#FCD34D",
    borderColor: "#B45309",
  },
  "pref-aichi": {
    prefectureId: "pref-aichi",
    regionId: "region-chubu",
    name: "Aichi",
    nameJa: "愛知県",
    color: "#CA8A04",
    borderColor: "#854D0E",
  },

  // 5. Kansai (7 nuances de Bleu)
  "pref-mie": {
    prefectureId: "pref-mie",
    regionId: "region-kansai",
    name: "Mie",
    nameJa: "三重県",
    color: "#1E3A8A", // Bleu marine
    borderColor: "#172554",
  },
  "pref-shiga": {
    prefectureId: "pref-shiga",
    regionId: "region-kansai",
    name: "Shiga",
    nameJa: "滋賀県",
    color: "#1D4ED8", // Bleu cobalt
    borderColor: "#1E3A8A",
  },
  "pref-kyoto": {
    prefectureId: "pref-kyoto",
    regionId: "region-kansai",
    name: "Kyoto",
    nameJa: "京都府",
    color: "#2563EB", // Bleu royal
    borderColor: "#1E3A8A",
  },
  "pref-osaka": {
    prefectureId: "pref-osaka",
    regionId: "region-kansai",
    name: "Osaka",
    nameJa: "大阪府",
    color: "#3B82F6", // Bleu azur
    borderColor: "#1D4ED8",
  },
  "pref-hyogo": {
    prefectureId: "pref-hyogo",
    regionId: "region-kansai",
    name: "Hyōgo",
    nameJa: "兵庫県",
    color: "#0284C7", // Bleu céruléen
    borderColor: "#075985",
  },
  "pref-nara": {
    prefectureId: "pref-nara",
    regionId: "region-kansai",
    name: "Nara",
    nameJa: "奈良県",
    color: "#60A5FA", // Bleu clair
    borderColor: "#1D4ED8",
  },
  "pref-wakayama": {
    prefectureId: "pref-wakayama",
    regionId: "region-kansai",
    name: "Wakayama",
    nameJa: "和歌山県",
    color: "#38BDF8", // Bleu ciel
    borderColor: "#0369A1",
  },

  // 6. Chūgoku (5 nuances d'Émeraude / Vert forêt)
  "pref-tottori": {
    prefectureId: "pref-tottori",
    regionId: "region-chugoku",
    name: "Tottori",
    nameJa: "鳥取県",
    color: "#065F46",
    borderColor: "#064E3B",
  },
  "pref-shimane": {
    prefectureId: "pref-shimane",
    regionId: "region-chugoku",
    name: "Shimane",
    nameJa: "島根県",
    color: "#047857",
    borderColor: "#064E3B",
  },
  "pref-okayama": {
    prefectureId: "pref-okayama",
    regionId: "region-chugoku",
    name: "Okayama",
    nameJa: "岡山県",
    color: "#059669",
    borderColor: "#065F46",
  },
  "pref-hiroshima": {
    prefectureId: "pref-hiroshima",
    regionId: "region-chugoku",
    name: "Hiroshima",
    nameJa: "広島県",
    color: "#10B981",
    borderColor: "#065F46",
  },
  "pref-yamaguchi": {
    prefectureId: "pref-yamaguchi",
    regionId: "region-chugoku",
    name: "Yamaguchi",
    nameJa: "山口県",
    color: "#34D399",
    borderColor: "#047857",
  },

  // 7. Shikoku (4 nuances d'Orange / Terracotta)
  "pref-tokushima": {
    prefectureId: "pref-tokushima",
    regionId: "region-shikoku",
    name: "Tokushima",
    nameJa: "徳島県",
    color: "#9A3412",
    borderColor: "#7C2D12",
  },
  "pref-kagawa": {
    prefectureId: "pref-kagawa",
    regionId: "region-shikoku",
    name: "Kagawa",
    nameJa: "香川県",
    color: "#C2410C",
    borderColor: "#7C2D12",
  },
  "pref-ehime": {
    prefectureId: "pref-ehime",
    regionId: "region-shikoku",
    name: "Ehime",
    nameJa: "愛媛県",
    color: "#EA580C",
    borderColor: "#9A3412",
  },
  "pref-kochi": {
    prefectureId: "pref-kochi",
    regionId: "region-shikoku",
    name: "Kōchi",
    nameJa: "高知県",
    color: "#FB923C",
    borderColor: "#C2410C",
  },

  // 8. Kyūshū (7 nuances de Violet / Pourpre)
  "pref-fukuoka": {
    prefectureId: "pref-fukuoka",
    regionId: "region-kyushu",
    name: "Fukuoka",
    nameJa: "福岡県",
    color: "#4C1D95",
    borderColor: "#3B0764",
  },
  "pref-saga": {
    prefectureId: "pref-saga",
    regionId: "region-kyushu",
    name: "Saga",
    nameJa: "佐賀県",
    color: "#5B21B6",
    borderColor: "#3B0764",
  },
  "pref-nagasaki": {
    prefectureId: "pref-nagasaki",
    regionId: "region-kyushu",
    name: "Nagasaki",
    nameJa: "長崎県",
    color: "#6D28D9",
    borderColor: "#4C1D95",
  },
  "pref-kumamoto": {
    prefectureId: "pref-kumamoto",
    regionId: "region-kyushu",
    name: "Kumamoto",
    nameJa: "熊本県",
    color: "#7C3AED",
    borderColor: "#4C1D95",
  },
  "pref-oita": {
    prefectureId: "pref-oita",
    regionId: "region-kyushu",
    name: "Ōita",
    nameJa: "大分県",
    color: "#8B5CF6",
    borderColor: "#5B21B6",
  },
  "pref-miyazaki": {
    prefectureId: "pref-miyazaki",
    regionId: "region-kyushu",
    name: "Miyazaki",
    nameJa: "宮崎県",
    color: "#A78BFA",
    borderColor: "#5B21B6",
  },
  "pref-kagoshima": {
    prefectureId: "pref-kagoshima",
    regionId: "region-kyushu",
    name: "Kagoshima",
    nameJa: "鹿児島県",
    color: "#C4B5FD",
    borderColor: "#6D28D9",
  },

  // 9. Okinawa (Nuance Turquoise)
  "pref-okinawa": {
    prefectureId: "pref-okinawa",
    regionId: "region-okinawa",
    name: "Okinawa",
    nameJa: "沖縄県",
    color: "#06B6D4",
    borderColor: "#155E75",
  },
};

const WARD_PALETTE = [
  { color: "#EF4444", borderColor: "#B91C1C" },
  { color: "#F97316", borderColor: "#C2410C" },
  { color: "#F59E0B", borderColor: "#B45309" },
  { color: "#10B981", borderColor: "#047857" },
  { color: "#06B6D4", borderColor: "#0E7490" },
  { color: "#3B82F6", borderColor: "#1D4ED8" },
  { color: "#6366F1", borderColor: "#4338CA" },
  { color: "#8B5CF6", borderColor: "#6D28D9" },
  { color: "#EC4899", borderColor: "#BE185D" },
  { color: "#14B8A6", borderColor: "#0F766E" },
];

export function getWardColor(wardId: string) {
  let hash = 0;
  for (let i = 0; i < wardId.length; i++) {
    hash = wardId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return WARD_PALETTE[Math.abs(hash) % WARD_PALETTE.length];
}

export function getRegionColor(regionId: string): RegionColorConfig {
  return (
    REGION_GEO_COLORS[regionId] || {
      regionId,
      name: regionId,
      nameJa: "",
      color: "#64748B",
      borderColor: "#334155",
      badgeBg: "#475569",
    }
  );
}

export function getPrefectureColor(prefectureId: string): PrefectureColorConfig {
  return (
    PREFECTURE_GEO_COLORS[prefectureId] || {
      prefectureId,
      regionId: "",
      name: prefectureId,
      nameJa: "",
      color: "#94A3B8",
      borderColor: "#475569",
    }
  );
}