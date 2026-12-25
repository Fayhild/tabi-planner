"use client";

import * as React from "react";
import { useGeoStore } from "@/store/useGeoStore";
import { City } from "@/types";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  AlertCircle,
  Trash2,
  AlertTriangle,
  LayoutList,
  Braces,
  Sparkles,
  Check,
  RotateCcw,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { buildAiPrompt, extractJsonObjects } from "@/lib/jsonFormHelper";

export type EntityType = "city" | "district";
type InputMode = "form" | "json";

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

function buildCityJsonTemplate(params: {
  entityType: EntityType;
  isEditMode: boolean;
  city?: City | null;
  prefectureId: string;
  wardId: string;
  name: string;
  nameJa: string;
  latitude: string;
  longitude: string;
}): string {
  const { entityType, isEditMode, city, prefectureId, wardId, name, nameJa, latitude, longitude } =
    params;

  if (entityType === "district") {
    return JSON.stringify(
      {
        name: isEditMode ? name : "",
        nameJa: isEditMode ? nameJa : "",
        wardId: isEditMode ? wardId : "",
      },
      null,
      2
    );
  }

  const latVal =
    isEditMode && latitude.trim() !== "" ? Number(latitude) : city?.latitude ?? null;
  const lngVal =
    isEditMode && longitude.trim() !== "" ? Number(longitude) : city?.longitude ?? null;

  return JSON.stringify(
    {
      name: isEditMode ? name : "",
      nameJa: isEditMode ? nameJa : "",
      prefectureId: isEditMode ? prefectureId : "",
      latitude: latVal !== null && Number.isFinite(latVal) ? latVal : null,
      longitude: lngVal !== null && Number.isFinite(lngVal) ? lngVal : null,
    },
    null,
    2
  );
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

  const [mode, setMode] = React.useState<InputMode>("form");
  const [copiedPrompt, setCopiedPrompt] = React.useState(false);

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
  const [jsonText, setJsonText] = React.useState<string>(() =>
    buildCityJsonTemplate({
      entityType: isEditMode ? "city" : defaultType === "district" ? "district" : "city",
      isEditMode,
      city,
      prefectureId: initialPrefId,
      wardId: defaultWardId || "",
      name: city?.name || "",
      nameJa: city?.nameJa || "",
      latitude: city?.latitude !== undefined ? city.latitude.toString() : "",
      longitude: city?.longitude !== undefined ? city.longitude.toString() : "",
    })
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

  const switchToFormMode = () => {
    setError(null);
    try {
      const [obj] = extractJsonObjects(jsonText);
      if (typeof obj.name === "string") setName(obj.name);
      if (typeof obj.nameJa === "string") setNameJa(obj.nameJa);

      if (entityType === "district" && !isEditMode) {
        if (typeof obj.wardId === "string") setWardId(obj.wardId);
      } else {
        if (typeof obj.prefectureId === "string") {
          setPrefectureId(obj.prefectureId);
          const prefObj = prefectures.find((p) => p.id === obj.prefectureId);
          if (prefObj) setRegionId(prefObj.regionId);
        }
        if (obj.latitude !== undefined && obj.latitude !== null && obj.latitude !== "") {
          setLatitude(String(obj.latitude));
        }
        if (obj.longitude !== undefined && obj.longitude !== null && obj.longitude !== "") {
          setLongitude(String(obj.longitude));
        }
      }
      setMode("form");
    } catch (err) {
      setError(
        err instanceof Error
          ? `JSON invalide, impossible de basculer vers le formulaire : ${err.message}`
          : "JSON invalide."
      );
    }
  };

  const switchToJsonMode = () => {
    setError(null);
    setJsonText(
      buildCityJsonTemplate({
        entityType,
        isEditMode,
        city,
        prefectureId,
        wardId,
        name,
        nameJa,
        latitude,
        longitude,
      })
    );
    setMode("json");
  };

  const handleResetJsonTemplate = () => {
    setError(null);
    setJsonText(
      buildCityJsonTemplate({
        entityType,
        isEditMode: false,
        city,
        prefectureId: "",
        wardId: "",
        name: "",
        nameJa: "",
        latitude: "",
        longitude: "",
      })
    );
  };

  const handleCopyAiPrompt = async () => {
    const prompt = buildAiPrompt({
      target: entityType,
      placeNameOrHint: name.trim() || undefined,
      geo: { regions, prefectures, cities, wards, districts },
    });
    await navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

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

  const submitCityOrDistrict = async (payload: {
    id?: string;
    type: EntityType;
    name: string;
    nameJa: string;
    prefectureId?: string;
    wardId?: string;
    latitude?: number;
    longitude?: number;
    clearCoordsOnEdit?: boolean;
  }) => {
    const normalizedTarget = normalizeRomaji(payload.name);

    if (isEditMode && city) {
      const targetPrefId = payload.prefectureId || "";
      if (!targetPrefId) {
        throw new Error(t("cityForm.errorPrefectureRequired"));
      }
      const isDuplicateCity = cities.some(
        (c) =>
          c.id !== city.id &&
          c.prefectureId === targetPrefId &&
          normalizeRomaji(c.name) === normalizedTarget
      );
      if (isDuplicateCity) {
        throw new Error("Cette ville existe déjà dans cette préfecture.");
      }
      await updateCity(city.id, {
        name: payload.name,
        nameJa: payload.nameJa,
        prefectureId: targetPrefId,
        ...(payload.clearCoordsOnEdit
          ? { latitude: undefined, longitude: undefined }
          : payload.latitude !== undefined && payload.longitude !== undefined
          ? { latitude: payload.latitude, longitude: payload.longitude }
          : {}),
      });
      return;
    }

    if (payload.type === "city") {
      const targetPrefId = payload.prefectureId || "";
      if (!targetPrefId) {
        throw new Error(t("cityForm.errorPrefectureRequired"));
      }
      const isDuplicateCity = cities.some(
        (c) =>
          c.prefectureId === targetPrefId &&
          normalizeRomaji(c.name) === normalizedTarget
      );
      if (isDuplicateCity) {
        throw new Error("Cette ville existe déjà dans cette préfecture.");
      }
      await addCity({
        ...(payload.id ? { id: payload.id } : {}),
        name: payload.name,
        nameJa: payload.nameJa,
        prefectureId: targetPrefId,
        hidden: false,
        ...(payload.latitude !== undefined && payload.longitude !== undefined
          ? { latitude: payload.latitude, longitude: payload.longitude }
          : {}),
      });
      return;
    }

    const targetWardId = payload.wardId || "";
    if (!targetWardId) {
      throw new Error(t("cityForm.errorWardRequired"));
    }
    const isDuplicateDistrict = districts.some(
      (d) =>
        d.wardId === targetWardId &&
        normalizeRomaji(d.name) === normalizedTarget
    );
    if (isDuplicateDistrict) {
      throw new Error("Ce quartier existe déjà dans cet arrondissement.");
    }
    await addDistrict({
      name: payload.name,
      nameJa: payload.nameJa,
      wardId: targetWardId,
      hidden: false,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setIsSubmitting(true);

      if (mode === "json") {
        const [obj] = extractJsonObjects(jsonText);
        const rawId = typeof obj.id === "string" ? obj.id.trim() : undefined;
        const rawName = typeof obj.name === "string" ? obj.name.trim() : "";
        if (!rawName) {
          throw new Error(t("cityForm.errorNameRequired"));
        }
        const rawNameJa = typeof obj.nameJa === "string" ? obj.nameJa.trim() : "";

        if (entityType === "district" && !isEditMode) {
          const rawWardId = typeof obj.wardId === "string" ? obj.wardId.trim() : "";
          await submitCityOrDistrict({
            type: "district",
            name: rawName,
            nameJa: rawNameJa,
            wardId: rawWardId,
          });
        } else {
          const rawPrefId =
            typeof obj.prefectureId === "string" ? obj.prefectureId.trim() : "";
          const hasLat =
            obj.latitude !== null && obj.latitude !== undefined && obj.latitude !== "";
          const hasLng =
            obj.longitude !== null && obj.longitude !== undefined && obj.longitude !== "";

          if (hasLat !== hasLng) {
            throw new Error(
              "Renseignez les deux coordonnées (latitude et longitude) ou laissez-les vides/null."
            );
          }

          let latNum: number | undefined;
          let lngNum: number | undefined;
          if (hasLat && hasLng) {
            latNum = Number(obj.latitude);
            lngNum = Number(obj.longitude);
            if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
              throw new Error(t("poiForm.errorCoordsInvalid"));
            }
            if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
              throw new Error(t("poiForm.errorCoordsOutOfBounds"));
            }
          }

          await submitCityOrDistrict({
            id: rawId,
            type: "city",
            name: rawName,
            nameJa: rawNameJa,
            prefectureId: rawPrefId,
            latitude: latNum,
            longitude: lngNum,
            clearCoordsOnEdit: isEditMode && !hasLat && !hasLng,
          });
        }

        onClose();
        return;
      }

      const trimmedName = name.trim();
      const trimmedNameJa = nameJa.trim();
      if (!trimmedName) {
        throw new Error(t("cityForm.errorNameRequired"));
      }

      let parsedCoords: { latitude?: number; longitude?: number; clear?: boolean } = {};
      if (entityType === "city") {
        const rawLat = latitude.trim();
        const rawLng = longitude.trim();
        const hasLat = rawLat !== "";
        const hasLng = rawLng !== "";

        if (hasLat !== hasLng) {
          throw new Error(
            "Renseignez les deux coordonnées (latitude et longitude) ou laissez-les vides."
          );
        }

        if (hasLat && hasLng) {
          const latNum = Number(rawLat);
          const lngNum = Number(rawLng);
          if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
            throw new Error(t("poiForm.errorCoordsInvalid"));
          }
          if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
            throw new Error(t("poiForm.errorCoordsOutOfBounds"));
          }
          parsedCoords = { latitude: latNum, longitude: lngNum };
        } else if (isEditMode) {
          parsedCoords = { clear: true };
        }
      }

      await submitCityOrDistrict({
        type: entityType,
        name: trimmedName,
        nameJa: trimmedNameJa,
        prefectureId,
        wardId,
        latitude: parsedCoords.latitude,
        longitude: parsedCoords.longitude,
        clearCoordsOnEdit: parsedCoords.clear,
      });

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
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100/70 dark:bg-slate-800/60">
          <button
            type="button"
            onClick={switchToFormMode}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              mode === "form"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <LayoutList className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={switchToJsonMode}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              mode === "json"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Braces className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {mode === "json" && (
            <button
              type="button"
              onClick={handleResetJsonTemplate}
              aria-label="Réinitialiser JSON"
              title="Réinitialiser JSON"
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyAiPrompt}
            aria-label="Prompt"
            title="Prompt"
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {copiedPrompt ? (
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800/70">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {mode === "json" ? (
        <Textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={15}
          spellCheck={false}
          className="font-mono text-xs leading-relaxed"
        />
      ) : (
        <>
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
        </>
      )}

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