"use client";

import * as React from "react";
import { Region, Prefecture, City, Ward, District } from "@/types";
import { Select } from "@/components/ui/select";
import { useTranslation } from "@/hooks/useTranslation";

const TOKYO_PREF_ID = "pref-tokyo";

export interface CascadingLocationValue {
  regionId: string;
  prefectureId: string;
  cityId?: string;
  wardId?: string;
  districtId?: string;
}

export interface CascadingSelectProps {
  value: Partial<CascadingLocationValue>;
  onChange: (value: Partial<CascadingLocationValue>) => void;
  regions: Region[];
  prefectures: Prefecture[];
  cities: City[];
  wards: Ward[];
  districts: District[];
}

export function CascadingSelect({
  value,
  onChange,
  regions,
  prefectures,
  cities,
  wards,
  districts,
}: CascadingSelectProps) {
  const { t, locale } = useTranslation();

  const formatGeoOption = React.useCallback(
    (item: { name: string; nameJa?: string }) => {
      if (!item.nameJa) return item.name;
      return locale === "ja"
        ? `${item.nameJa} (${item.name})`
        : `${item.name} (${item.nameJa})`;
    },
    [locale]
  );

  const prefectureMap = React.useMemo(() => {
    return new Map(prefectures.map((p) => [p.id, p]));
  }, [prefectures]);

  const wardMap = React.useMemo(() => {
    return new Map(wards.map((w) => [w.id, w]));
  }, [wards]);

  // Préfectures filtrées uniquement si une région est sélectionnée
  const filteredPrefectures = React.useMemo(() => {
    if (!value.regionId) return prefectures;
    return prefectures.filter((p) => p.regionId === value.regionId);
  }, [prefectures, value.regionId]);

  // Villes filtrées par préfecture (ou par région si seule la région est choisie, sinon toutes)
  const filteredCities = React.useMemo(() => {
    if (value.prefectureId) {
      return cities.filter((c) => c.prefectureId === value.prefectureId);
    }
    if (value.regionId) {
      const allowedPrefIds = new Set(
        prefectures
          .filter((p) => p.regionId === value.regionId)
          .map((p) => p.id)
      );
      return cities.filter((c) => allowedPrefIds.has(c.prefectureId));
    }
    return cities;
  }, [cities, prefectures, value.prefectureId, value.regionId]);

  // Quartiers de Tokyo filtrés uniquement si un arrondissement est sélectionné
  const filteredDistricts = React.useMemo(() => {
    if (!value.wardId) return districts;
    return districts.filter((d) => d.wardId === value.wardId);
  }, [districts, value.wardId]);

  const isTokyo = value.prefectureId === TOKYO_PREF_ID;

  const handleRegionChange = (newRegionId: string) => {
    if (!newRegionId) {
      onChange({
        ...value,
        regionId: "",
      });
      return;
    }

    const currentPref = value.prefectureId
      ? prefectureMap.get(value.prefectureId)
      : undefined;

    if (currentPref && currentPref.regionId !== newRegionId) {
      onChange({
        regionId: newRegionId,
        prefectureId: "",
        cityId: "",
        wardId: "",
        districtId: "",
      });
    } else {
      onChange({
        ...value,
        regionId: newRegionId,
      });
    }
  };

  const handlePrefectureChange = (newPrefId: string) => {
    if (!newPrefId) {
      onChange({
        regionId: value.regionId || "",
        prefectureId: "",
        cityId: "",
        wardId: "",
        districtId: "",
      });
      return;
    }

    const prefObj = prefectureMap.get(newPrefId);
    const resolvedRegionId = prefObj?.regionId || value.regionId || "";

    if (newPrefId === TOKYO_PREF_ID) {
      onChange({
        regionId: resolvedRegionId,
        prefectureId: newPrefId,
        cityId: "",
        wardId: value.wardId || "",
        districtId: value.districtId || "",
      });
      return;
    }

    const currentCity = value.cityId
      ? cities.find((c) => c.id === value.cityId)
      : undefined;
    const keepCityId =
      currentCity && currentCity.prefectureId === newPrefId ? currentCity.id : "";

    onChange({
      regionId: resolvedRegionId,
      prefectureId: newPrefId,
      cityId: keepCityId,
      wardId: "",
      districtId: "",
    });
  };

  const handleCityChange = (newCityId: string) => {
    if (!newCityId) {
      onChange({
        ...value,
        cityId: "",
      });
      return;
    }

    const cityObj = cities.find((c) => c.id === newCityId);
    const prefObj = cityObj
      ? prefectureMap.get(cityObj.prefectureId)
      : undefined;

    onChange({
      regionId: prefObj?.regionId || value.regionId || "",
      prefectureId: cityObj?.prefectureId || value.prefectureId || "",
      cityId: newCityId,
      wardId: "",
      districtId: "",
    });
  };

  const handleWardChange = (newWardId: string) => {
    if (!newWardId) {
      onChange({
        ...value,
        wardId: "",
        districtId: "",
      });
      return;
    }

    const wardObj = wardMap.get(newWardId);
    const tokyoPref = prefectureMap.get(wardObj?.prefectureId || TOKYO_PREF_ID);

    const currentDistrict = value.districtId
      ? districts.find((d) => d.id === value.districtId)
      : undefined;
    const keepDistrictId =
      currentDistrict && currentDistrict.wardId === newWardId
        ? currentDistrict.id
        : "";

    onChange({
      regionId: tokyoPref?.regionId || value.regionId || "region-kanto",
      prefectureId: tokyoPref?.id || TOKYO_PREF_ID,
      cityId: "",
      wardId: newWardId,
      districtId: keepDistrictId,
    });
  };

  const handleDistrictChange = (newDistrictId: string) => {
    if (!newDistrictId) {
      onChange({
        ...value,
        districtId: "",
      });
      return;
    }

    const distObj = districts.find((d) => d.id === newDistrictId);
    const wardObj = distObj ? wardMap.get(distObj.wardId) : undefined;
    const tokyoPref = prefectureMap.get(wardObj?.prefectureId || TOKYO_PREF_ID);

    onChange({
      regionId: tokyoPref?.regionId || value.regionId || "region-kanto",
      prefectureId: tokyoPref?.id || TOKYO_PREF_ID,
      cityId: "",
      wardId: distObj?.wardId || value.wardId || "",
      districtId: newDistrictId,
    });
  };

  return (
    <div className="space-y-3">
      {/* Région */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {t("geoSelect.region")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
        </label>
        <Select
          value={value.regionId || ""}
          onChange={(e) => handleRegionChange(e.target.value)}
        >
          <option value="">{t("geoSelect.selectRegion")}</option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {formatGeoOption(region)}
            </option>
          ))}
        </Select>
      </div>

      {/* Préfecture */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {t("geoSelect.prefecture")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
        </label>
        <Select
          value={value.prefectureId || ""}
          onChange={(e) => handlePrefectureChange(e.target.value)}
        >
          <option value="">{t("geoSelect.selectPrefecture")}</option>
          {filteredPrefectures.map((pref) => (
            <option key={pref.id} value={pref.id}>
              {formatGeoOption(pref)}
            </option>
          ))}
        </Select>
      </div>

      {/* Cas Tokyo : Arrondissement & Quartier */}
      {isTokyo ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("geoSelect.ward")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
            </label>
            <Select
              value={value.wardId || ""}
              onChange={(e) => handleWardChange(e.target.value)}
            >
              <option value="">{t("geoSelect.selectWard")}</option>
              {wards.map((ward) => (
                <option key={ward.id} value={ward.id}>
                  {formatGeoOption(ward)}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("geoSelect.district")}{" "}
              <span className="text-slate-400 dark:text-slate-500 font-normal">
                ({t("common.optional")})
              </span>
            </label>
            <Select
              value={value.districtId || ""}
              onChange={(e) => handleDistrictChange(e.target.value)}
            >
              <option value="">{t("geoSelect.selectDistrict")}</option>
              {filteredDistricts.map((district) => {
                const parentWard = !value.wardId
                  ? wardMap.get(district.wardId)
                  : undefined;
                return (
                  <option key={district.id} value={district.id}>
                    {formatGeoOption(district)}
                    {parentWard ? ` — ${parentWard.name}` : ""}
                  </option>
                );
              })}
            </Select>
          </div>
        </div>
      ) : (
        /* Cas général : Ville */
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t("geoSelect.city")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
          </label>
          <Select
            value={value.cityId || ""}
            onChange={(e) => handleCityChange(e.target.value)}
          >
            <option value="">{t("geoSelect.selectCity")}</option>
            {filteredCities.map((city) => {
              const parentPref = !value.prefectureId
                ? prefectureMap.get(city.prefectureId)
                : undefined;
              return (
                <option key={city.id} value={city.id}>
                  {formatGeoOption(city)}
                  {parentPref ? ` — ${parentPref.name}` : ""}
                </option>
              );
            })}
          </Select>
        </div>
      )}
    </div>
  );
}