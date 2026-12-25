import { create } from 'zustand';
import { db } from '@/lib/db';
import { seedDatabase } from '@/lib/seed';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedPoiName, getLocalizedPoiDescription } from '@/hooks/useTranslation';
import {
  Region,
  Prefecture,
  City,
  Ward,
  District,
  Poi,
  PoiCategory,
  PoiStatus,
  PoiPriority,
  ExportData,
} from '@/types';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 9);
}

const STORAGE_KEY_HIDDEN_NODES = 'tabi_hidden_node_ids';

const loadSavedHiddenNodes = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HIDDEN_NODES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to load hidden nodes from localStorage', e);
  }
  return [];
};

const saveHiddenNodesToStorage = (ids: string[]) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_HIDDEN_NODES, JSON.stringify(ids));
  } catch (e) {
    console.error('Failed to save hidden nodes to localStorage', e);
  }
};

export interface EffectiveHiddenSets {
  hiddenRegionIds: Set<string>;
  hiddenPrefectureIds: Set<string>;
  hiddenCityIds: Set<string>;
  hiddenWardIds: Set<string>;
  hiddenDistrictIds: Set<string>;
  hiddenPoiIds: Set<string>;
}

export interface GeoState {
  regions: Region[];
  prefectures: Prefecture[];
  cities: City[];
  wards: Ward[];
  districts: District[];
  pois: Poi[];
  hiddenNodeIds: string[];
  searchQuery: string;
  mapSearchQuery: string;
  categoryFilter: PoiCategory | 'all';
  statusFilter: PoiStatus | 'all';
  priorityFilter: PoiPriority | 'all';
  isLoaded: boolean;

  // Actions
  loadAll: () => Promise<void>;
  setSearchQuery: (q: string) => void;
  setMapSearchQuery: (q: string) => void;
  setCategoryFilter: (c: PoiCategory | 'all') => void;
  setStatusFilter: (s: PoiStatus | 'all') => void;
  setPriorityFilter: (p: PoiPriority | 'all') => void;

  // Visibility Actions
  toggleHideNode: (id: string) => void;
  setHiddenNodeIds: (ids: string[]) => void;
  hideAll: () => void;
  unhideAll: () => void;
  toggleAllRegions: () => void;
  toggleAllPrefectures: () => void;
  getEffectiveHiddenSets: () => EffectiveHiddenSets;

  // Backward compatibility
  toggleHidden: (type: string, id: string) => Promise<void>;

  // CRUD Actions
  addPoi: (poi: Omit<Poi, 'id'>) => Promise<string>;
  updatePoi: (id: string, data: Partial<Poi>) => Promise<void>;
  deletePoi: (id: string) => Promise<void>;
  addCity: (city: Omit<City, 'id'> & { id?: string }) => Promise<string>;
  updateCity: (id: string, data: Partial<City>) => Promise<void>;
  deleteCity: (id: string) => Promise<void>;
  addWard: (ward: Omit<Ward, 'id'>) => Promise<string>;
  addDistrict: (district: Omit<District, 'id'>) => Promise<string>;

  // Data Actions
  exportData: () => Promise<string>;
  importData: (json: string) => Promise<void>;
  getFilteredPois: () => Poi[];
}

export const useGeoStore = create<GeoState>((set, get) => ({
  regions: [],
  prefectures: [],
  cities: [],
  wards: [],
  districts: [],
  pois: [],
  hiddenNodeIds: [],
  searchQuery: '',
  mapSearchQuery: '',
  categoryFilter: 'all',
  statusFilter: 'all',
  priorityFilter: 'all',
  isLoaded: false,

  loadAll: async () => {
    await seedDatabase();

    const [regions, prefectures, cities, wards, districts, rawPois] = await Promise.all([
      db.regions.toArray(),
      db.prefectures.toArray(),
      db.cities.toArray(),
      db.wards.toArray(),
      db.districts.toArray(),
      db.pois.toArray(),
    ]);

    // Ensure retrocompatibility: default priority 'medium'
    let needsPoiDbUpdate = false;
    const pois: Poi[] = rawPois.map((p) => {
      const priority: PoiPriority =
        p.priority && ['low', 'medium', 'high'].includes(p.priority) ? p.priority : 'medium';
      if (!p.priority) needsPoiDbUpdate = true;
      return { ...p, priority };
    });

    if (needsPoiDbUpdate) {
      await db.transaction('rw', db.pois, async () => {
        for (const poi of pois) {
          await db.pois.update(poi.id, { priority: poi.priority });
        }
      });
    }

    const savedHidden = loadSavedHiddenNodes();

    set({
      regions,
      prefectures,
      cities,
      wards,
      districts,
      pois,
      hiddenNodeIds: savedHidden,
      isLoaded: true,
    });
  },

  setSearchQuery: (searchQuery: string) => {
    set({ searchQuery });
  },

  setMapSearchQuery: (mapSearchQuery: string) => {
    set({ mapSearchQuery });
  },

  setCategoryFilter: (categoryFilter: PoiCategory | 'all') => {
    set({ categoryFilter });
  },

  setStatusFilter: (statusFilter: PoiStatus | 'all') => {
    set({ statusFilter });
  },

  setPriorityFilter: (priorityFilter: PoiPriority | 'all') => {
    set({ priorityFilter });
  },

  toggleHideNode: (id: string) => {
    const current = get().hiddenNodeIds;
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [...current, id];
    saveHiddenNodesToStorage(next);
    set({ hiddenNodeIds: next });
  },

  setHiddenNodeIds: (ids: string[]) => {
    saveHiddenNodesToStorage(ids);
    set({ hiddenNodeIds: ids });
  },

  hideAll: () => {
    const { regions, prefectures, cities, wards, districts, pois } = get();
    const allIds = [
      ...regions.map((r) => r.id),
      ...prefectures.map((p) => p.id),
      ...cities.map((c) => c.id),
      ...wards.map((w) => w.id),
      ...districts.map((d) => d.id),
      ...pois.map((p) => p.id),
    ];
    saveHiddenNodesToStorage(allIds);
    set({ hiddenNodeIds: allIds });
  },

  unhideAll: () => {
    saveHiddenNodesToStorage([]);
    set({ hiddenNodeIds: [] });
  },

  toggleAllRegions: () => {
    const { regions, hiddenNodeIds } = get();
    const allRegionIds = regions.map((r) => r.id);
    const allRegionsHidden = allRegionIds.length > 0 && allRegionIds.every((rId) => hiddenNodeIds.includes(rId));
    let next: string[];
    if (allRegionsHidden) {
      next = hiddenNodeIds.filter((id) => !allRegionIds.includes(id));
    } else {
      const setIds = new Set(hiddenNodeIds);
      for (const rId of allRegionIds) setIds.add(rId);
      next = Array.from(setIds);
    }
    saveHiddenNodesToStorage(next);
    set({ hiddenNodeIds: next });
  },

  toggleAllPrefectures: () => {
    const { prefectures, hiddenNodeIds } = get();
    const allPrefIds = prefectures.map((p) => p.id);
    const allPrefsHidden = allPrefIds.length > 0 && allPrefIds.every((pId) => hiddenNodeIds.includes(pId));
    let next: string[];
    if (allPrefsHidden) {
      next = hiddenNodeIds.filter((id) => !allPrefIds.includes(id));
    } else {
      const setIds = new Set(hiddenNodeIds);
      for (const pId of allPrefIds) setIds.add(pId);
      next = Array.from(setIds);
    }
    saveHiddenNodesToStorage(next);
    set({ hiddenNodeIds: next });
  },

  getEffectiveHiddenSets: (): EffectiveHiddenSets => {
    const { regions, prefectures, cities, wards, districts, pois, hiddenNodeIds } = get();
    const hiddenSet = new Set(hiddenNodeIds);

    const hiddenRegionIds = new Set<string>();
    for (const r of regions) {
      if (hiddenSet.has(r.id)) hiddenRegionIds.add(r.id);
    }

    const hiddenPrefectureIds = new Set<string>();
    for (const p of prefectures) {
      if (hiddenSet.has(p.id) || hiddenRegionIds.has(p.regionId)) {
        hiddenPrefectureIds.add(p.id);
      }
    }

    const hiddenCityIds = new Set<string>();
    for (const c of cities) {
      if (hiddenSet.has(c.id) || hiddenPrefectureIds.has(c.prefectureId)) {
        hiddenCityIds.add(c.id);
      }
    }

    const hiddenWardIds = new Set<string>();
    for (const w of wards) {
      if (hiddenSet.has(w.id) || hiddenPrefectureIds.has(w.prefectureId)) {
        hiddenWardIds.add(w.id);
      }
    }

    const hiddenDistrictIds = new Set<string>();
    for (const d of districts) {
      if (hiddenSet.has(d.id) || hiddenWardIds.has(d.wardId)) {
        hiddenDistrictIds.add(d.id);
      }
    }

    const hiddenPoiIds = new Set<string>();
    for (const poi of pois) {
      if (
        hiddenSet.has(poi.id) ||
        hiddenRegionIds.has(poi.regionId) ||
        hiddenPrefectureIds.has(poi.prefectureId) ||
        (poi.cityId && hiddenCityIds.has(poi.cityId)) ||
        (poi.wardId && hiddenWardIds.has(poi.wardId)) ||
        (poi.districtId && hiddenDistrictIds.has(poi.districtId))
      ) {
        hiddenPoiIds.add(poi.id);
      }
    }

    return {
      hiddenRegionIds,
      hiddenPrefectureIds,
      hiddenCityIds,
      hiddenWardIds,
      hiddenDistrictIds,
      hiddenPoiIds,
    };
  },

  // Backward compatibility wrapper
  toggleHidden: async (_type: string, id: string) => {
    get().toggleHideNode(id);
  },

  addPoi: async (poiData: Omit<Poi, 'id'>) => {
    const id = generateUUID();
    const priority: PoiPriority =
      poiData.priority && ['low', 'medium', 'high'].includes(poiData.priority)
        ? poiData.priority
        : 'medium';
    const newPoi: Poi = { ...poiData, priority, id };
    await db.pois.add(newPoi);
    set((state) => ({ pois: [...state.pois, newPoi] }));
    return id;
  },

  updatePoi: async (id: string, data: Partial<Poi>) => {
    const sanitizedData: Partial<Poi> = { ...data };
    if ('priority' in sanitizedData) {
      sanitizedData.priority =
        sanitizedData.priority && ['low', 'medium', 'high'].includes(sanitizedData.priority)
          ? sanitizedData.priority
          : 'medium';
    }
    await db.pois.update(id, sanitizedData);
    set((state) => ({
      pois: state.pois.map((poi) => (poi.id === id ? { ...poi, ...sanitizedData } : poi)),
    }));
  },

  deletePoi: async (id: string) => {
    await db.transaction('rw', [db.pois, db.itineraryItems], async () => {
      await db.itineraryItems.where('poiId').equals(id).delete();
      await db.pois.delete(id);
    });

    const currentHidden = get().hiddenNodeIds;
    const nextHidden = currentHidden.filter((hId) => hId !== id);
    saveHiddenNodesToStorage(nextHidden);

    try {
      const { useItineraryStore } = await import('@/store/useItineraryStore');
      useItineraryStore.setState((state) => ({
        items: state.items.filter((item) => item.poiId !== id),
      }));
    } catch {
      // ignore
    }

    set((state) => ({
      pois: state.pois.filter((poi) => poi.id !== id),
      hiddenNodeIds: nextHidden,
    }));
  },

  addCity: async (cityData: Omit<City, 'id'> & { id?: string }) => {
    const candidateId = cityData.id?.trim();
    const isValidCandidate = Boolean(candidateId && UUID_V4_REGEX.test(candidateId));
    const existsInStore = isValidCandidate && get().cities.some((c) => c.id === candidateId);
    const existsInDb = isValidCandidate && Boolean(await db.cities.get(candidateId!));

    const id =
      isValidCandidate && !existsInStore && !existsInDb
        ? candidateId!
        : generateUUID();

    const { id: _ignored, ...rest } = cityData;
    const newCity: City = { ...rest, id };
    await db.cities.add(newCity);
    set((state) => ({ cities: [...state.cities, newCity] }));
    return id;
  },

  updateCity: async (id: string, data: Partial<City>) => {
    await db.cities.update(id, data);
    set((state) => ({
      cities: state.cities.map((city) => (city.id === id ? { ...city, ...data } : city)),
    }));
  },

  deleteCity: async (id: string) => {
    const { pois } = get();
    const cityPois = pois.filter((poi) => poi.cityId === id);
    const cityPoiIds = new Set(cityPois.map((p) => p.id));

    await db.transaction('rw', [db.cities, db.pois, db.itineraryItems], async () => {
      for (const poiId of cityPoiIds) {
        await db.itineraryItems.where('poiId').equals(poiId).delete();
        await db.pois.delete(poiId);
      }
      await db.cities.delete(id);
    });

    const currentHidden = get().hiddenNodeIds;
    const nextHidden = currentHidden.filter((hId) => hId !== id && !cityPoiIds.has(hId));
    saveHiddenNodesToStorage(nextHidden);

    try {
      const { useItineraryStore } = await import('@/store/useItineraryStore');
      useItineraryStore.setState((state) => ({
        items: state.items.filter((item) => !cityPoiIds.has(item.poiId)),
      }));
    } catch {
      // ignore
    }

    set((state) => ({
      cities: state.cities.filter((city) => city.id !== id),
      pois: state.pois.filter((poi) => !cityPoiIds.has(poi.id)),
      hiddenNodeIds: nextHidden,
    }));
  },

  addWard: async (wardData: Omit<Ward, 'id'>) => {
    const id = generateUUID();
    const newWard: Ward = { ...wardData, id };
    await db.wards.add(newWard);
    set((state) => ({ wards: [...state.wards, newWard] }));
    return id;
  },

  addDistrict: async (districtData: Omit<District, 'id'>) => {
    const id = generateUUID();
    const newDistrict: District = { ...districtData, id };
    await db.districts.add(newDistrict);
    set((state) => ({ districts: [...state.districts, newDistrict] }));
    return id;
  },

  exportData: async () => {
    const [regions, prefectures, cities, wards, districts, pois, itineraries, itineraryDays, itineraryItems] =
      await Promise.all([
        db.regions.toArray(),
        db.prefectures.toArray(),
        db.cities.toArray(),
        db.wards.toArray(),
        db.districts.toArray(),
        db.pois.toArray(),
        db.itineraries.toArray(),
        db.itineraryDays.toArray(),
        db.itineraryItems.toArray(),
      ]);

    const normalizedPois = pois.map((p) => ({
      ...p,
      priority: p.priority || 'medium',
    }));

    const data: ExportData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      regions,
      prefectures,
      cities,
      wards,
      districts,
      pois: normalizedPois,
      itineraries,
      itineraryDays,
      itineraryItems,
      hiddenNodeIds: get().hiddenNodeIds,
    };

    return JSON.stringify(data, null, 2);
  },

  importData: async (json: string) => {
    const data = JSON.parse(json) as ExportData;

    if (!data || !Array.isArray(data.regions) || !Array.isArray(data.prefectures)) {
      throw new Error('Données JSON invalides : format non reconnu');
    }

    const importedPois: Poi[] = (data.pois || []).map((p) => ({
      ...p,
      priority: p.priority && ['low', 'medium', 'high'].includes(p.priority) ? p.priority : 'medium',
    }));

    await db.transaction(
      'rw',
      [
        db.regions,
        db.prefectures,
        db.cities,
        db.wards,
        db.districts,
        db.pois,
        db.itineraries,
        db.itineraryDays,
        db.itineraryItems,
      ],
      async () => {
        await Promise.all([
          db.regions.clear(),
          db.prefectures.clear(),
          db.cities.clear(),
          db.wards.clear(),
          db.districts.clear(),
          db.pois.clear(),
          db.itineraries.clear(),
          db.itineraryDays.clear(),
          db.itineraryItems.clear(),
        ]);

        if (data.regions?.length) await db.regions.bulkAdd(data.regions);
        if (data.prefectures?.length) await db.prefectures.bulkAdd(data.prefectures);
        if (data.cities?.length) await db.cities.bulkAdd(data.cities);
        if (data.wards?.length) await db.wards.bulkAdd(data.wards);
        if (data.districts?.length) await db.districts.bulkAdd(data.districts);
        if (importedPois.length) await db.pois.bulkAdd(importedPois);
        if (data.itineraries?.length) await db.itineraries.bulkAdd(data.itineraries);
        if (data.itineraryDays?.length) await db.itineraryDays.bulkAdd(data.itineraryDays);
        if (data.itineraryItems?.length) await db.itineraryItems.bulkAdd(data.itineraryItems);
      }
    );

    const importedHidden = Array.isArray(data.hiddenNodeIds) ? data.hiddenNodeIds : [];
    saveHiddenNodesToStorage(importedHidden);
    set({ hiddenNodeIds: importedHidden });

    await get().loadAll();

    const { useItineraryStore } = await import('@/store/useItineraryStore');
    await useItineraryStore.getState().loadAll();
  },

  getFilteredPois: () => {
    const { pois, searchQuery, categoryFilter, statusFilter, priorityFilter, getEffectiveHiddenSets } = get();
    const { hiddenPoiIds } = getEffectiveHiddenSets();

    const query = searchQuery.trim().toLowerCase();

    return pois.filter((poi) => {
      if (hiddenPoiIds.has(poi.id)) return false;
      if (categoryFilter !== 'all' && poi.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && poi.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && (poi.priority || 'medium') !== priorityFilter) return false;

      if (query) {
        const locale = useLocaleStore.getState().locale;
        const localizedName = getLocalizedPoiName(poi, locale).toLowerCase();
        const localizedDesc = getLocalizedPoiDescription(poi, locale).toLowerCase();
        const matchesName = localizedName.includes(query);
        const matchesDesc = localizedDesc.includes(query);
        const matchesCategory = poi.category?.toLowerCase().includes(query);

        if (!matchesName && !matchesDesc && !matchesCategory) {
          return false;
        }
      }

      return true;
    });
  },
}));