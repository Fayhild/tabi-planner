import { create } from 'zustand';
import { db } from "@/lib/db";
import { useLocaleStore, Locale } from "@/store/useLocaleStore";
import { resolveSeedField } from "@/hooks/useTranslation";
import { Itinerary, ItineraryDay, ItineraryItem } from '@/types';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'itin-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 9);
}

function getCopySuffix(locale: Locale): string {
  if (locale === "en") return "(copy)";
  if (locale === "ja") return "(コピー)";
  return "(copie)";
}

export interface ItineraryState {
  itineraries: Itinerary[];
  days: ItineraryDay[];
  items: ItineraryItem[];
  selectedItineraryId: string | null;
  isLoaded: boolean;
  // Actions
  loadAll: () => Promise<void>;
  selectItinerary: (id: string | null) => void;
  createItinerary: (data: Omit<Itinerary, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  duplicateItinerary: (id: string) => Promise<string>;
  updateItinerary: (id: string, data: Partial<Itinerary>) => Promise<void>;
  setInterDayCurveOffset: (
    itineraryId: string,
    edgeKey: string,
    offset: number | null
  ) => Promise<void>;
  deleteItinerary: (id: string) => Promise<void>;
  addDay: (itineraryId: string, title?: string) => Promise<string>;
  updateDay: (id: string, data: Partial<ItineraryDay>) => Promise<void>;
  deleteDay: (id: string) => Promise<void>;
  reorderDays: (itineraryId: string, dayIds: string[]) => Promise<void>;
  addItemToDay: (dayId: string, poiId: string, notes?: string) => Promise<string>;
  removeItem: (id: string) => Promise<void>;
  reorderItems: (dayId: string, itemIds: string[]) => Promise<void>;
  moveItemToDay: (itemId: string, targetDayId: string) => Promise<void>;
  getSelectedItinerary: () => Itinerary | undefined;
  getDaysForItinerary: (itineraryId: string) => ItineraryDay[];
  getItemsForDay: (dayId: string) => ItineraryItem[];
}

export const useItineraryStore = create<ItineraryState>((set, get) => ({
  itineraries: [],
  days: [],
  items: [],
  selectedItineraryId: null,
  isLoaded: false,

  loadAll: async () => {
    const [itineraries, days, items] = await Promise.all([
      db.itineraries.toArray(),
      db.itineraryDays.toArray(),
      db.itineraryItems.toArray(),
    ]);

    const currentSelected = get().selectedItineraryId;
    const selectedItineraryId =
      currentSelected && itineraries.some((it) => it.id === currentSelected)
        ? currentSelected
        : itineraries.length > 0
        ? itineraries[0].id
        : null;

    set({
      itineraries,
      days,
      items,
      selectedItineraryId,
      isLoaded: true,
    });
  },

  selectItinerary: (id: string | null) => {
    set({ selectedItineraryId: id });
  },

  createItinerary: async (data: Omit<Itinerary, 'id' | 'createdAt' | 'updatedAt'>) => {
    const id = generateUUID();
    const now = new Date().toISOString();
    const newItinerary: Itinerary = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };

    const firstDayId = generateUUID();
    const firstDay: ItineraryDay = {
      id: firstDayId,
      itineraryId: id,
      dayNumber: 1,
      title: 'Jour 1',
    };

    await db.transaction('rw', [db.itineraries, db.itineraryDays], async () => {
      await db.itineraries.add(newItinerary);
      await db.itineraryDays.add(firstDay);
    });

    set((state) => ({
      itineraries: [...state.itineraries, newItinerary],
      days: [...state.days, firstDay],
      selectedItineraryId: id,
    }));

    return id;
  },

  duplicateItinerary: async (id: string) => {
    const { itineraries, days, items } = get();
    const source = itineraries.find((it) => it.id === id);
    if (!source) {
      throw new Error(`Itinerary not found: ${id}`);
    }
    const locale = useLocaleStore.getState().locale;
    const now = new Date().toISOString();
    const newItineraryId = `itin-${crypto.randomUUID()}`;

    const resolvedName = resolveSeedField(
      locale,
      `seed.itineraries.${source.id}.name`,
      source.name
    ).trim();

    const resolvedDescription = resolveSeedField(
      locale,
      `seed.itineraries.${source.id}.description`,
      source.description
    );

    const suffix = getCopySuffix(locale);

    const sourceDays = days
      .filter((d) => d.itineraryId === id)
      .sort((a, b) => a.dayNumber - b.dayNumber);

    const dayIdMap = new Map<string, string>();
    const newDays = sourceDays.map((day) => {
      const newDayId = `day-${crypto.randomUUID()}`;
      dayIdMap.set(day.id, newDayId);

      return {
        ...day,
        id: newDayId,
        itineraryId: newItineraryId,
        title: resolveSeedField(locale, `seed.days.${day.id}`, day.title),
      };
    });

    const remappedCurves: Record<string, number> = {};
    if (source.interDayCurveOffsets) {
      for (const [edgeKey, ratio] of Object.entries(source.interDayCurveOffsets)) {
        const [fromDayId, toDayId] = edgeKey.split("->");
        const mappedFrom = fromDayId ? dayIdMap.get(fromDayId) : undefined;
        const mappedTo = toDayId ? dayIdMap.get(toDayId) : undefined;
        if (mappedFrom && mappedTo) {
          remappedCurves[`${mappedFrom}->${mappedTo}`] = ratio;
        }
      }
    }

    const newItinerary: Itinerary = {
      ...source,
      id: newItineraryId,
      name: resolvedName ? `${resolvedName} ${suffix}` : suffix,
      description: resolvedDescription,
      regionScope: [...(source.regionScope ?? [])],
      interDayCurveOffsets: Object.keys(remappedCurves).length > 0 ? remappedCurves : undefined,
      createdAt: now,
      updatedAt: now,
    };

    const sourceDayIds = new Set(sourceDays.map((d) => d.id));
    const sourceItems = items
      .filter((item) => sourceDayIds.has(item.dayId))
      .sort((a, b) => a.order - b.order);

    const newItems = sourceItems.map((item) => ({
      ...item,
      id: `item-${crypto.randomUUID()}`,
      dayId: dayIdMap.get(item.dayId)!,
      notes: resolveSeedField(
        locale,
        `seed.itineraryItems.${item.id}.notes`,
        item.notes
      ),
    }));

    await db.transaction(
      "rw",
      db.itineraries,
      db.itineraryDays,
      db.itineraryItems,
      async () => {
        await db.itineraries.add(newItinerary);
        if (newDays.length > 0) await db.itineraryDays.bulkAdd(newDays);
        if (newItems.length > 0) await db.itineraryItems.bulkAdd(newItems);
      }
    );

    set((state) => ({
      itineraries: [...state.itineraries, newItinerary],
      days: [...state.days, ...newDays],
      items: [...state.items, ...newItems],
    }));

    return newItineraryId;
  },

  updateItinerary: async (id: string, data: Partial<Itinerary>) => {
    const updatedAt = new Date().toISOString();
    const updatePayload = { ...data, updatedAt };

    await db.itineraries.update(id, updatePayload);

    set((state) => ({
      itineraries: state.itineraries.map((it) =>
        it.id === id ? { ...it, ...updatePayload } : it
      ),
    }));
  },

  setInterDayCurveOffset: async (
    itineraryId: string,
    edgeKey: string,
    offset: number | null
  ) => {
    const current = get().itineraries.find((it) => it.id === itineraryId);
    if (!current) return;

    const nextOffsets: Record<string, number> = {
      ...(current.interDayCurveOffsets ?? {}),
    };

    if (offset === null) {
      delete nextOffsets[edgeKey];
    } else {
      nextOffsets[edgeKey] = offset;
    }

    await get().updateItinerary(itineraryId, {
      interDayCurveOffsets: nextOffsets,
    });
  },

  deleteItinerary: async (id: string) => {
    const { days, items, itineraries, selectedItineraryId } = get();

    const daysToDelete = days.filter((d) => d.itineraryId === id);
    const dayIdsToDelete = new Set(daysToDelete.map((d) => d.id));

    await db.transaction('rw', [db.itineraries, db.itineraryDays, db.itineraryItems], async () => {
      for (const dayId of dayIdsToDelete) {
        await db.itineraryItems.where('dayId').equals(dayId).delete();
      }
      await db.itineraryDays.where('itineraryId').equals(id).delete();
      await db.itineraries.delete(id);
    });

    const remainingItineraries = itineraries.filter((it) => it.id !== id);
    const newSelectedId =
      selectedItineraryId === id
        ? remainingItineraries.length > 0
          ? remainingItineraries[0].id
          : null
        : selectedItineraryId;

    set({
      itineraries: remainingItineraries,
      days: days.filter((d) => d.itineraryId !== id),
      items: items.filter((item) => !dayIdsToDelete.has(item.dayId)),
      selectedItineraryId: newSelectedId,
    });
  },

  addDay: async (itineraryId: string, title?: string) => {
    const { days } = get();
    const existingDays = days.filter((d) => d.itineraryId === itineraryId);
    const dayNumber =
      existingDays.length > 0
        ? Math.max(...existingDays.map((d) => d.dayNumber)) + 1
        : 1;

    const dayTitle = title && title.trim() ? title.trim() : `Jour ${dayNumber}`;
    const id = generateUUID();

    const newDay: ItineraryDay = {
      id,
      itineraryId,
      dayNumber,
      title: dayTitle,
    };

    await db.itineraryDays.add(newDay);

    const updatedAt = new Date().toISOString();
    await db.itineraries.update(itineraryId, { updatedAt });

    set((state) => ({
      days: [...state.days, newDay],
      itineraries: state.itineraries.map((it) =>
        it.id === itineraryId ? { ...it, updatedAt } : it
      ),
    }));

    return id;
  },

  updateDay: async (id: string, data: Partial<ItineraryDay>) => {
    await db.itineraryDays.update(id, data);

    const day = get().days.find((d) => d.id === id);
    if (day) {
      const updatedAt = new Date().toISOString();
      await db.itineraries.update(day.itineraryId, { updatedAt });

      set((state) => ({
        days: state.days.map((d) => (d.id === id ? { ...d, ...data } : d)),
        itineraries: state.itineraries.map((it) =>
          it.id === day.itineraryId ? { ...it, updatedAt } : it
        ),
      }));
    } else {
      set((state) => ({
        days: state.days.map((d) => (d.id === id ? { ...d, ...data } : d)),
      }));
    }
  },

  deleteDay: async (id: string) => {
    const { days } = get();
    const targetDay = days.find((d) => d.id === id);
    if (!targetDay) return;

    const itineraryId = targetDay.itineraryId;

    const remainingDaysInItinerary = days
      .filter((d) => d.itineraryId === itineraryId && d.id !== id)
      .sort((a, b) => a.dayNumber - b.dayNumber)
      .map((d, index) => ({ ...d, dayNumber: index + 1 }));

    await db.transaction('rw', [db.itineraryDays, db.itineraryItems, db.itineraries], async () => {
      await db.itineraryItems.where('dayId').equals(id).delete();
      await db.itineraryDays.delete(id);
      for (const d of remainingDaysInItinerary) {
        await db.itineraryDays.update(d.id, { dayNumber: d.dayNumber });
      }
      await db.itineraries.update(itineraryId, { updatedAt: new Date().toISOString() });
    });

    const renumberedMap = new Map(remainingDaysInItinerary.map((d) => [d.id, d]));

    set((state) => ({
      days: state.days
        .filter((d) => d.id !== id)
        .map((d) => renumberedMap.get(d.id) || d),
      items: state.items.filter((item) => item.dayId !== id),
      itineraries: state.itineraries.map((it) =>
        it.id === itineraryId ? { ...it, updatedAt: new Date().toISOString() } : it
      ),
    }));
  },

  reorderDays: async (itineraryId: string, dayIds: string[]) => {
    const { days } = get();
    const itineraryDays = days
      .filter((d) => d.itineraryId === itineraryId)
      .sort((a, b) => a.dayNumber - b.dayNumber);

    const dayMap = new Map(itineraryDays.map((d) => [d.id, d]));
    const orderedIds = [
      ...dayIds.filter((id) => dayMap.has(id)),
      ...itineraryDays.filter((d) => !dayIds.includes(d.id)).map((d) => d.id),
    ];

    const updatedDays = orderedIds.map((id, index) => ({
      ...dayMap.get(id)!,
      dayNumber: index + 1,
    }));

    const updatedAt = new Date().toISOString();

    await db.transaction('rw', [db.itineraryDays, db.itineraries], async () => {
      for (const d of updatedDays) {
        await db.itineraryDays.update(d.id, { dayNumber: d.dayNumber });
      }
      await db.itineraries.update(itineraryId, { updatedAt });
    });

    const updatedDayMap = new Map(updatedDays.map((d) => [d.id, d]));

    set((state) => ({
      days: state.days.map((d) => updatedDayMap.get(d.id) || d),
      itineraries: state.itineraries.map((it) =>
        it.id === itineraryId ? { ...it, updatedAt } : it
      ),
    }));
  },

  addItemToDay: async (dayId: string, poiId: string, notes = '') => {
    const { items, days } = get();
    const dayItems = items.filter((item) => item.dayId === dayId);
    const order =
      dayItems.length > 0
        ? Math.max(...dayItems.map((i) => i.order)) + 1
        : 0;

    const id = generateUUID();
    const newItem: ItineraryItem = {
      id,
      dayId,
      poiId,
      order,
      notes,
    };

    const targetDay = days.find((d) => d.id === dayId);

    await db.transaction('rw', [db.itineraryItems, db.itineraries], async () => {
      await db.itineraryItems.add(newItem);
      if (targetDay) {
        await db.itineraries.update(targetDay.itineraryId, {
          updatedAt: new Date().toISOString(),
        });
      }
    });

    set((state) => ({
      items: [...state.items, newItem],
      itineraries: targetDay
        ? state.itineraries.map((it) =>
            it.id === targetDay.itineraryId
              ? { ...it, updatedAt: new Date().toISOString() }
              : it
          )
        : state.itineraries,
    }));

    return id;
  },

  removeItem: async (id: string) => {
    const { items, days } = get();
    const itemToRemove = items.filter((i) => i.id === id)[0];
    if (!itemToRemove) return;

    const targetDay = days.find((d) => d.id === itemToRemove.dayId);

    const remainingDayItems = items
      .filter((i) => i.dayId === itemToRemove.dayId && i.id !== id)
      .sort((a, b) => a.order - b.order)
      .map((item, index) => ({ ...item, order: index }));

    await db.transaction('rw', [db.itineraryItems, db.itineraries], async () => {
      await db.itineraryItems.delete(id);
      for (const item of remainingDayItems) {
        await db.itineraryItems.update(item.id, { order: item.order });
      }
      if (targetDay) {
        await db.itineraries.update(targetDay.itineraryId, {
          updatedAt: new Date().toISOString(),
        });
      }
    });

    const reorderedMap = new Map(remainingDayItems.map((i) => [i.id, i]));

    set((state) => ({
      items: state.items
        .filter((i) => i.id !== id)
        .map((i) => reorderedMap.get(i.id) || i),
      itineraries: targetDay
        ? state.itineraries.map((it) =>
            it.id === targetDay.itineraryId
              ? { ...it, updatedAt: new Date().toISOString() }
              : it
          )
        : state.itineraries,
    }));
  },

  reorderItems: async (dayId: string, itemIds: string[]) => {
    const { items, days } = get();
    const targetDay = days.find((d) => d.id === dayId);

    const updatedItems = itemIds.map((id, index) => {
      const existing = items.find((i) => i.id === id);
      return {
        ...(existing || { id, dayId, poiId: '', notes: '' }),
        dayId,
        order: index,
      };
    });

    await db.transaction('rw', [db.itineraryItems, db.itineraries], async () => {
      for (const item of updatedItems) {
        await db.itineraryItems.update(item.id, { order: item.order, dayId });
      }
      if (targetDay) {
        await db.itineraries.update(targetDay.itineraryId, {
          updatedAt: new Date().toISOString(),
        });
      }
    });

    const updateMap = new Map(updatedItems.map((i) => [i.id, i.order]));

    set((state) => ({
      items: state.items.map((item) => {
        if (updateMap.has(item.id)) {
          return { ...item, order: updateMap.get(item.id)!, dayId };
        }
        return item;
      }),
      itineraries: targetDay
        ? state.itineraries.map((it) =>
            it.id === targetDay.itineraryId
              ? { ...it, updatedAt: new Date().toISOString() }
              : it
          )
        : state.itineraries,
    }));
  },

  moveItemToDay: async (itemId: string, targetDayId: string) => {
    const { items, days } = get();
    const item = items.find((i) => i.id === itemId);
    if (!item || item.dayId === targetDayId) return;

    const sourceDayId = item.dayId;
    const targetDayItems = items.filter((i) => i.dayId === targetDayId);
    const newOrder = targetDayItems.length;

    const remainingSourceItems = items
      .filter((i) => i.dayId === sourceDayId && i.id !== itemId)
      .sort((a, b) => a.order - b.order)
      .map((i, idx) => ({ ...i, order: idx }));

    const targetDay = days.find((d) => d.id === targetDayId);

    await db.transaction('rw', [db.itineraryItems, db.itineraries], async () => {
      await db.itineraryItems.update(itemId, { dayId: targetDayId, order: newOrder });
      for (const si of remainingSourceItems) {
        await db.itineraryItems.update(si.id, { order: si.order });
      }
      if (targetDay) {
        await db.itineraries.update(targetDay.itineraryId, {
          updatedAt: new Date().toISOString(),
        });
      }
    });

    const sourceReorderMap = new Map(remainingSourceItems.map((i) => [i.id, i.order]));

    set((state) => ({
      items: state.items.map((i) => {
        if (i.id === itemId) {
          return { ...i, dayId: targetDayId, order: newOrder };
        }
        if (sourceReorderMap.has(i.id)) {
          return { ...i, order: sourceReorderMap.get(i.id)! };
        }
        return i;
      }),
      itineraries: targetDay
        ? state.itineraries.map((it) =>
            it.id === targetDay.itineraryId
              ? { ...it, updatedAt: new Date().toISOString() }
              : it
          )
        : state.itineraries,
    }));
  },

  getSelectedItinerary: () => {
    const { itineraries, selectedItineraryId } = get();
    return itineraries.find((it) => it.id === selectedItineraryId);
  },

  getDaysForItinerary: (itineraryId: string) => {
    const { days } = get();
    return days
      .filter((d) => d.itineraryId === itineraryId)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  },

  getItemsForDay: (dayId: string) => {
    const { items } = get();
    return items
      .filter((item) => item.dayId === dayId)
      .sort((a, b) => a.order - b.order);
  },
}));