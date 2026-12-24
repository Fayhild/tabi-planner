import Dexie, { type Table } from 'dexie';
import {
  Region,
  Prefecture,
  City,
  Ward,
  District,
  Poi,
  Itinerary,
  ItineraryDay,
  ItineraryItem,
} from '@/types';

export class JapTripDB extends Dexie {
  regions!: Table<Region>;
  prefectures!: Table<Prefecture>;
  cities!: Table<City>;
  wards!: Table<Ward>;
  districts!: Table<District>;
  pois!: Table<Poi>;
  itineraries!: Table<Itinerary>;
  itineraryDays!: Table<ItineraryDay>;
  itineraryItems!: Table<ItineraryItem>;

  constructor() {
    super('japtrip');
    this.version(1).stores({
      regions: 'id, name',
      prefectures: 'id, regionId, name',
      cities: 'id, prefectureId, name',
      wards: 'id, prefectureId, name',
      districts: 'id, wardId, name',
      pois: 'id, cityId, wardId, districtId, prefectureId, regionId, category, status, name',
      itineraries: 'id, name',
      itineraryDays: 'id, itineraryId, dayNumber',
      itineraryItems: 'id, dayId, poiId, order',
    });

    // v2: add priority field (non-indexed, retro-compat via upgrade)
    this.version(2).stores({
      regions: 'id, name',
      prefectures: 'id, regionId, name',
      cities: 'id, prefectureId, name',
      wards: 'id, prefectureId, name',
      districts: 'id, wardId, name',
      pois: 'id, cityId, wardId, districtId, prefectureId, regionId, category, status, name, priority',
      itineraries: 'id, name',
      itineraryDays: 'id, itineraryId, dayNumber',
      itineraryItems: 'id, dayId, poiId, order',
    }).upgrade(tx => {
      return tx.table('pois').toCollection().modify(poi => {
        if (!poi.priority) {
          poi.priority = 'medium';
        }
      });
    });

    // v3: optional GPS coordinates on cities (non-indexed)
    this.version(3).stores({
      regions: 'id, name',
      prefectures: 'id, regionId, name',
      cities: 'id, prefectureId, name',
      wards: 'id, prefectureId, name',
      districts: 'id, wardId, name',
      pois: 'id, cityId, wardId, districtId, prefectureId, regionId, category, status, name, priority',
      itineraries: 'id, name',
      itineraryDays: 'id, itineraryId, dayNumber',
      itineraryItems: 'id, dayId, poiId, order',
    });

    this.version(4).stores({
      regions: 'id, name',
      prefectures: 'id, regionId, name',
      cities: 'id, prefectureId, name',
      wards: 'id, prefectureId, name',
      districts: 'id, wardId, name',
      pois: 'id, cityId, wardId, districtId, prefectureId, regionId, category, status, name, priority',
      itineraries: 'id, name',
      itineraryDays: 'id, itineraryId, dayNumber',
      itineraryItems: 'id, dayId, poiId, order',
});
  }

  async isSeeded(): Promise<boolean> {
    const count = await this.regions.count();
    return count > 0;
  }
}

export const db = new JapTripDB();
