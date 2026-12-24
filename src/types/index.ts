export type PoiCategory =
  | 'temple'
  | 'restaurant'
  | 'park'
  | 'shopping'
  | 'museum'
  | 'onsen'
  | 'viewpoint'
  | 'other';

export type PoiStatus = 'to_visit' | 'visited' | 'favorite';

export type PoiPriority = 'low' | 'medium' | 'high';

export interface Region {
  id: string;
  name: string;
  nameJa: string; // Japanese name
  hidden: boolean;
}

export interface Prefecture {
  id: string;
  regionId: string;
  name: string;
  nameJa: string;
  hidden: boolean;
}

export interface City {
  id: string;
  prefectureId: string;
  name: string;
  nameJa: string;
  hidden: boolean;
  latitude?: number;
  longitude?: number;
}

// Tokyo-specific
export interface Ward {
  id: string;
  prefectureId: string; // Always points to Tokyo prefecture
  name: string;
  nameJa: string;
  hidden: boolean;
}

export interface District {
  id: string;
  wardId: string;
  name: string;
  nameJa: string;
  hidden: boolean;
}

export interface Poi {
  id: string;
  name: string;
  category: PoiCategory;
  description: string;
  imageUrl: string;
  status: PoiStatus;
  priority: PoiPriority;
  latitude: number;
  longitude: number;
  // Parent references - one of these will be set
  cityId?: string;
  wardId?: string;
  districtId?: string;
  // Denormalized for easy filtering
  prefectureId: string;
  regionId: string;
}

export interface Itinerary {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  regionScope: string[]; // region IDs to scope
  interDayCurveOffsets?: Record<string, number>;
}

export interface ItineraryDay {
  id: string;
  itineraryId: string;
  dayNumber: number;
  title: string;
}

export interface ItineraryItem {
  id: string;
  dayId: string;
  poiId: string; // Reference only - never delete the POI
  order: number;
  notes: string;
}

// Helper types
export interface TreeNodeData {
  id: string;
  name: string;
  nameJa?: string;
  type: 'region' | 'prefecture' | 'city' | 'ward' | 'district' | 'poi';
  children?: TreeNodeData[];
  hidden?: boolean;
  poi?: Poi;
}

export interface ExportData {
  version: number;
  exportedAt: string;
  regions: Region[];
  prefectures: Prefecture[];
  cities: City[];
  wards: Ward[];
  districts: District[];
  pois: Poi[];
  itineraries: Itinerary[];
  itineraryDays: ItineraryDay[];
  itineraryItems: ItineraryItem[];
  hiddenNodeIds?: string[];
}
