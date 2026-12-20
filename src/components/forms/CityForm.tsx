"use client";

import * as React from "react";
import { useGeoStore } from "@/store/useGeoStore";
import { City } from "@/types";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle, Trash2, AlertTriangle } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export type EntityType = "city" | "district";

export interface CityFormProps {
  open: boolean;
  onClose: () => void;
  city?: City | null;
  defaultType?: EntityType;
  defaultPrefectureId?: string;
  defaultWardId?: string;
}

const TOKYO_PREF_ID = "pref-tokyo";

function normalizeRomaji(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function CityFormContent({
  city,
  onClose,
  defaultType = "city",
  defaultPrefectureId,
  defaultWardId,
}: {
  city?: City | null;
  onClose: () => void;
  defaultType?: EntityType;
  defaultPrefectureId?: string;
  defaultWardId?: string;
}) {
  const {
    regions,
    prefectures,
    cities,
    wards,
    districts,
    pois,
    hiddenNodeIds,
    addCity,
    updateCity,
    deleteCity,
    addDistrict,
    getEffectiveHiddenSets,
  } = useGeoStore();
  const { t, locale } = useTranslation();

  const formatGeoOption = (item: { name: string; nameJa?: string }) => {
    if (!item.nameJa) return item.name;
    return locale === "ja"
      ? `${item.nameJa} (${item.name})`
      : `${item.name} (${item.nameJa})`;
  };

  const isEditMode = Boolean(city);

  const hiddenSets = React.useMemo(() => {
    return getEffectiveHiddenSets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getEffectiveHiddenSets, hiddenNodeIds, regions, prefectures, cities, wards, districts, pois]);

  const { hiddenRegionIds, hiddenPrefectureIds, hiddenWardIds } = hiddenSets;

  const initialPrefId = city?.prefectureId || defaultPrefectureId || "";
  const initialRegionId = React.useMemo(() => {
    if (!initialPrefId) return "";
    return prefectures.find((p) => p.id === initialPrefId)?.regionId || "";
  }, [initialPrefId, prefectures]);

  const [entityType, setEntityType] = React.useState<EntityType>(
    isEditMode ? "city" : defaultType === "district" ? "district" : "city"
  );
  const [regionId, setRegionId] = React.useState<string>(initialRegionId);
  const [prefectureId, setPrefectureId] = React.useState<string>(initialPrefId);
  const [wardId, setWardId] = React.useState<string>(defaultWardId || "");
  const [name, setName] = React.useState(city?.name || "");
  const [nameJa, setNameJa] = React.useState(city?.nameJa || "");
  const [latitude, setLatitude] = React.useState<string>(
    city?.latitude !== undefined ? city.latitude.toString() : ""
  );
  const [longitude, setLongitude] = React.useState<string>(
    city?.longitude !== undefined ? city.longitude.toString() : ""
  );
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const visibleRegions = React.useMemo(() => {
    return regions.filter(
      (r) => !hiddenRegionIds.has(r.id) || r.id === initialRegionId
    );
  }, [regions, hiddenRegionIds, initialRegionId]);

  const cityPrefectures = React.useMemo(() => {
    return prefectures.filter(
      (p) =>
        p.id !== TOKYO_PREF_ID &&
        (!hiddenPrefectureIds.has(p.id) || (city && city.prefectureId === p.id)) &&
        (!regionId || p.regionId === regionId)
    );
  }, [prefectures, hiddenPrefectureIds, city, regionId]);

  const visibleWards = React.useMemo(() => {
    return wards.filter((w) => !hiddenWardIds.has(w.id));
  }, [wards, hiddenWardIds]);

  const cityPoiCount = React.useMemo(() => {
    if (!city) return 0;
    return pois.filter((p) => p.cityId === city.id).length;
  }, [city, pois]);

  const handleRegionChange = (newRegionId: string) => {
    setRegionId(newRegionId);
    if (newRegionId && prefectureId) {
      const currentPref = prefectures.find((p) => p.id === prefectureId);
      if (currentPref && currentPref.regionId !== newRegionId) {
        setPrefectureId("");
      }
    }
  };

  const handlePrefectureChange = (newPrefId: string) => {
    setPrefectureId(newPrefId);
    if (newPrefId) {
      const prefObj = prefectures.find((p) => p.id === newPrefId);
      if (prefObj && prefObj.regionId !== regionId) {
        setRegionId(prefObj.regionId);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedNameJa = nameJa.trim();

    if (!trimmedName) {
      setError(t("cityForm.errorNameRequired"));
      return;
    }

    let parsedCoords: { latitude?: number; longitude?: number } = {};
    if (entityType === "city") {
      const rawLat = latitude.trim();
      const rawLng = longitude.trim();
      const hasLat = rawLat !== "";
      const hasLng = rawLng !== "";

      if (hasLat !== hasLng) {
        setError(
          "Renseignez les deux coordonnées (latitude et longitude) ou laissez-les vides."
        );
        return;
      }

      if (hasLat && hasLng) {
        const latNum = Number(rawLat);
        const lngNum = Number(rawLng);
        if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
          setError(t("poiForm.errorCoordsInvalid"));
          return;
        }
        if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
          setError(t("poiForm.errorCoordsOutOfBounds"));
          return;
        }
        parsedCoords = { latitude: latNum, longitude: lngNum };
      } else if (isEditMode) {
        parsedCoords = { latitude: undefined, longitude: undefined };
      }
    }

    try {
      setIsSubmitting(true);

      if (isEditMode && city) {
        if (!prefectureId) {
          setError(t("cityForm.errorPrefectureRequired"));
          setIsSubmitting(false);
          return;
        }

        const normalizedTarget = normalizeRomaji(trimmedName);
        const isDuplicateCity = cities.some(
          (c) =>
            c.id !== city.id &&
            c.prefectureId === prefectureId &&
            normalizeRomaji(c.name) === normalizedTarget
        );

        if (isDuplicateCity) {
          setError("Cette ville existe déjà dans cette préfecture.");
          setIsSubmitting(false);
          return;
        }

        await updateCity(city.id, {
          name: trimmedName,
          nameJa: trimmedNameJa,
          prefectureId,
          ...parsedCoords,
        });
      } else if (entityType === "city") {
        if (!prefectureId) {
          setError(t("cityForm.errorPrefectureRequired"));
          setIsSubmitting(false);
          return;
        }

        const normalizedTarget = normalizeRomaji(trimmedName);
        const isDuplicateCity = cities.some(
          (c) =>
            c.prefectureId === prefectureId &&
            normalizeRomaji(c.name) === normalizedTarget
        );

        if (isDuplicateCity) {
          setError("Cette ville existe déjà dans cette préfecture.");
          setIsSubmitting(false);
          return;
        }

        await addCity({
          name: trimmedName,
          nameJa: trimmedNameJa,
          prefectureId,
          hidden: false,
          ...parsedCoords,
        });
      } else if (entityType === "district") {
        if (!wardId) {
          setError(t("cityForm.errorWardRequired"));
          setIsSubmitting(false);
          return;
        }

        const normalizedTarget = normalizeRomaji(trimmedName);
        const isDuplicateDistrict = districts.some(
          (d) =>
            d.wardId === wardId &&
            normalizeRomaji(d.name) === normalizedTarget
        );

        if (isDuplicateDistrict) {
          setError("Ce quartier existe déjà dans cet arrondissement.");
          setIsSubmitting(false);
          return;
        }

        await addDistrict({
          name: trimmedName,
          nameJa: trimmedNameJa,
          wardId,
          hidden: false,
        });
      }

      onClose();
    } catch (err: unknown) {
      console.error("Failed to save location entity:", err);
      const msg = err instanceof Error ? err.message : t("cityForm.errorSave");
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!city) return;
    try {
      setError(null);
      setIsDeleting(true);
      await deleteCity(city.id);
      onClose();
    } catch (err: unknown) {
      console.error("Failed to delete city:", err);
      const msg = err instanceof Error ? err.message : t("cityForm.errorDelete");
      setError(msg);
      setIsDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-6">
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800/70">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Type select (création uniquement : Ville ou Quartier de Tokyo) */}
      {!isEditMode ? (
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t("cityForm.entityTypeLabel")}{" "}
            <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
          </label>
          <Select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value as EntityType)}
          >
            <option value="city">{t("cityForm.typeCityOption")}</option>
            <option value="district">{t("cityForm.typeDistrictOption")}</option>
          </Select>
        </div>
      ) : (
        <div className="rounded-md bg-blue-50 border border-blue-200 p-2.5 text-xs text-blue-800 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-200">
          <p className="font-semibold">{t("cityForm.editBannerTitle")}</p>
          <p className="text-[11px] text-blue-700 dark:text-blue-300 mt-0.5">
            {t("cityForm.editBannerDesc")}
          </p>
        </div>
      )}

      {/* Sélecteurs Région & Préfecture homogènes avec PoiForm */}
      {entityType === "city" && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("geoSelect.region")}
            </label>
            <Select
              value={regionId}
              onChange={(e) => handleRegionChange(e.target.value)}
            >
              <option value="">{t("geoSelect.selectRegion")}</option>
              {visibleRegions.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {formatGeoOption(reg)}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("cityForm.prefectureLabel")}{" "}
              <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
            </label>
            <Select
              value={prefectureId}
              onChange={(e) => handlePrefectureChange(e.target.value)}
            >
              <option value="">{t("geoSelect.selectPrefecture")}</option>
              {cityPrefectures.map((pref) => (
                <option key={pref.id} value={pref.id}>
                  {formatGeoOption(pref)}
                </option>
              ))}
            </Select>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {t("cityForm.tokyoPrefNote")}
            </p>
          </div>

          {/* Coordonnées GPS optionnelles de la ville */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.latitudeLabel")}{" "}
                <span className="text-slate-400 dark:text-slate-500 font-normal whitespace-nowrap">
                  ({t("common.optional")})
                </span>
              </label>
              <Input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="35.0116"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.longitudeLabel")}{" "}
                <span className="text-slate-400 dark:text-slate-500 font-normal whitespace-nowrap">
                  ({t("common.optional")})
                </span>
              </label>
              <Input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="135.7681"
              />
            </div>
          </div>
        </div>
      )}

      {entityType === "district" && (
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            {t("cityForm.wardLabel")}{" "}
            <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
          </label>
          <Select value={wardId} onChange={(e) => setWardId(e.target.value)}>
            <option value="">{t("geoSelect.selectWard")}</option>
            {visibleWards.map((ward) => (
              <option key={ward.id} value={ward.id}>
                {formatGeoOption(ward)}
              </option>
            ))}
          </Select>
        </div>
      )}

      {/* Name (Romaji) */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {t("cityForm.nameLabel")}{" "}
          <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
        </label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={
            entityType === "city"
              ? t("cityForm.namePlaceholderCity")
              : t("cityForm.namePlaceholderDistrict")
          }
          autoFocus
          required
        />
      </div>

      {/* Japanese Name */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
          {t("cityForm.nameJaLabel")}{" "}
          <span className="text-slate-400 dark:text-slate-500 font-normal">
            ({t("common.optional")})
          </span>
        </label>
        <Input
          value={nameJa}
          onChange={(e) => setNameJa(e.target.value)}
          placeholder={t("cityForm.nameJaPlaceholder")}
        />
      </div>

      {/* Confirmation de suppression (mode édition uniquement) */}
      {isEditMode && city && isConfirmingDelete && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 dark:bg-red-950/60 dark:border-red-800/70 dark:text-red-200 space-y-2.5 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-red-900 dark:text-red-100">
                {t("cityForm.deleteConfirmTitle", { name: city.name })}
              </p>
              <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">
                {cityPoiCount === 0
                  ? t("cityForm.deleteWarningEmpty")
                  : cityPoiCount === 1
                  ? t("cityForm.deleteWarningPoisOne")
                  : t("cityForm.deleteWarningPoisMany", { count: cityPoiCount })}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsConfirmingDelete(false)}
              disabled={isDeleting}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                t("common.confirmDelete")
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Buttons */}
      <div
        className={`flex items-center gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 ${
          isEditMode ? "justify-between" : "justify-end"
        }`}
      >
        {isEditMode && city && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsConfirmingDelete(true)}
            disabled={isSubmitting || isDeleting || isConfirmingDelete}
            className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300 dark:text-red-400 dark:border-red-800/70 dark:hover:bg-red-950/50 dark:hover:text-red-300 dark:hover:border-red-700 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t("common.delete")}</span>
          </Button>
        )}

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting || isDeleting}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || isDeleting}
            className="min-w-[120px]"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isEditMode ? (
              t("common.save")
            ) : (
              t("common.add")
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function CityForm({
  open,
  onClose,
  city,
  defaultType = "city",
  defaultPrefectureId,
  defaultWardId,
}: CityFormProps) {
  const { t } = useTranslation();

  const getDrawerTitle = () => {
    if (city) return t("cityForm.drawerTitleEdit");
    switch (defaultType) {
      case "city":
        return t("cityForm.drawerTitleCreateCity");
      case "district":
        return t("cityForm.drawerTitleCreateDistrict");
      default:
        return t("cityForm.drawerTitleCreateDefault");
    }
  };

  return (
    <Drawer open={open} onClose={onClose} title={getDrawerTitle()} width={520}>
      {open && (
        <CityFormContent
          key={`city-form-${city ? city.id : defaultType}-${defaultPrefectureId || ""}-${defaultWardId || ""}`}
          city={city}
          onClose={onClose}
          defaultType={defaultType}
          defaultPrefectureId={defaultPrefectureId}
          defaultWardId={defaultWardId}
        />
      )}
    </Drawer>
  );
}