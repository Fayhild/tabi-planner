"use client";

import * as React from "react";
import { Poi, PoiCategory, PoiStatus, PoiPriority } from "@/types";
import { useGeoStore } from "@/store/useGeoStore";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CascadingSelect, CascadingLocationValue } from "@/components/shared/CascadingSelect";
import { CATEGORIES } from "@/components/shared/CategoryIcon";
import { STATUSES } from "@/components/shared/StatusBadge";
import { PRIORITIES } from "@/components/shared/PriorityBadge";
import {
  Loader2,
  MapPin,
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
import {
  buildAiPrompt,
  extractJsonObjects,
  VALID_CATEGORIES,
  VALID_PRIORITIES,
  VALID_STATUSES,
} from "@/lib/jsonFormHelper";

export interface PoiFormProps {
  open: boolean;
  onClose: () => void;
  poi?: Poi | null;
  onSave?: (poiData: Omit<Poi, "id"> | Poi) => Promise<void> | void;
}

type InputMode = "form" | "json";

function normalizeName(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function buildPoiJsonTemplate(params: {
  isEditMode: boolean;
  poi?: Poi | null;
  name: string;
  category: PoiCategory;
  description: string;
  imageUrl: string;
  status: PoiStatus;
  priority: PoiPriority;
  latitude: string;
  longitude: string;
  location: Partial<CascadingLocationValue>;
}): string {
  const {
    isEditMode,
    poi,
    name,
    category,
    description,
    imageUrl,
    status,
    priority,
    latitude,
    longitude,
    location,
  } = params;

  if (!isEditMode) {
    return JSON.stringify(
      {
        name: "",
        category: "temple",
        description: "",
        imageUrl: "",
        status: "to_visit",
        priority: "medium",
        latitude: 35.6762,
        longitude: 139.6503,
        regionId: "",
        prefectureId: "",
        cityId: "",
        wardId: "",
        districtId: "",
      },
      null,
      2
    );
  }

  return JSON.stringify(
    {
      name,
      category,
      description,
      imageUrl,
      status,
      priority,
      latitude: Number(latitude) || poi?.latitude || 35.6762,
      longitude: Number(longitude) || poi?.longitude || 139.6503,
      regionId: location.regionId || "",
      prefectureId: location.prefectureId || "",
      cityId: location.cityId || "",
      wardId: location.wardId || "",
      districtId: location.districtId || "",
    },
    null,
    2
  );
}

function PoiFormContent({
  poi,
  onClose,
  onSave,
}: {
  poi?: Poi | null;
  onClose: () => void;
  onSave?: (poiData: Omit<Poi, "id"> | Poi) => Promise<void> | void;
}) {
  const {
    regions,
    prefectures,
    cities,
    wards,
    districts,
    pois,
    hiddenNodeIds,
    addPoi,
    updatePoi,
    deletePoi,
    addCity,
    getEffectiveHiddenSets,
  } = useGeoStore();
  const { t, getPoiName, getPoiDescription } = useTranslation();

  const isEditMode = Boolean(poi);

  const [mode, setMode] = React.useState<InputMode>("form");
  const [copiedPrompt, setCopiedPrompt] = React.useState(false);

  const [name, setName] = React.useState(poi ? getPoiName(poi) : "");
  const [category, setCategory] = React.useState<PoiCategory>(poi?.category || "temple");
  const [description, setDescription] = React.useState(poi ? getPoiDescription(poi) : "");
  const [imageUrl, setImageUrl] = React.useState(poi?.imageUrl || "");
  const [status, setStatus] = React.useState<PoiStatus>(poi?.status || "to_visit");
  const [priority, setPriority] = React.useState<PoiPriority>(poi?.priority || "medium");
  const [latitude, setLatitude] = React.useState<string>(
    poi?.latitude !== undefined ? poi.latitude.toString() : "35.6762"
  );
  const [longitude, setLongitude] = React.useState<string>(
    poi?.longitude !== undefined ? poi.longitude.toString() : "139.6503"
  );

  const hiddenSets = React.useMemo(() => {
    return getEffectiveHiddenSets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getEffectiveHiddenSets, hiddenNodeIds, regions, prefectures, cities, wards, districts, pois]);

  const {
    hiddenRegionIds,
    hiddenPrefectureIds,
    hiddenCityIds,
    hiddenWardIds,
    hiddenDistrictIds,
  } = hiddenSets;

  const visibleRegions = React.useMemo(() => {
    return regions.filter(
      (r) => !hiddenRegionIds.has(r.id) || (isEditMode && poi?.regionId === r.id)
    );
  }, [regions, hiddenRegionIds, isEditMode, poi?.regionId]);

  const visiblePrefectures = React.useMemo(() => {
    return prefectures.filter(
      (p) => !hiddenPrefectureIds.has(p.id) || (isEditMode && poi?.prefectureId === p.id)
    );
  }, [prefectures, hiddenPrefectureIds, isEditMode, poi?.prefectureId]);

  const visibleCities = React.useMemo(() => {
    return cities.filter(
      (c) => !hiddenCityIds.has(c.id) || (isEditMode && poi?.cityId === c.id)
    );
  }, [cities, hiddenCityIds, isEditMode, poi?.cityId]);

  const visibleWards = React.useMemo(() => {
    return wards.filter(
      (w) => !hiddenWardIds.has(w.id) || (isEditMode && poi?.wardId === w.id)
    );
  }, [wards, hiddenWardIds, isEditMode, poi?.wardId]);

  const visibleDistricts = React.useMemo(() => {
    return districts.filter(
      (d) => !hiddenDistrictIds.has(d.id) || (isEditMode && poi?.districtId === d.id)
    );
  }, [districts, hiddenDistrictIds, isEditMode, poi?.districtId]);

  const [location, setLocation] = React.useState<Partial<CascadingLocationValue>>({
    regionId: poi?.regionId || "",
    prefectureId: poi?.prefectureId || "",
    cityId: poi?.cityId || "",
    wardId: poi?.wardId || "",
    districtId: poi?.districtId || "",
  });

  const [jsonText, setJsonText] = React.useState<string>(() =>
    buildPoiJsonTemplate({
      isEditMode,
      poi,
      name: poi ? getPoiName(poi) : "",
      category: poi?.category || "temple",
      description: poi ? getPoiDescription(poi) : "",
      imageUrl: poi?.imageUrl || "",
      status: poi?.status || "to_visit",
      priority: poi?.priority || "medium",
      latitude: poi?.latitude !== undefined ? poi.latitude.toString() : "35.6762",
      longitude: poi?.longitude !== undefined ? poi.longitude.toString() : "139.6503",
      location: {
        regionId: poi?.regionId || "",
        prefectureId: poi?.prefectureId || "",
        cityId: poi?.cityId || "",
        wardId: poi?.wardId || "",
        districtId: poi?.districtId || "",
      },
    })
  );

  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const switchToFormMode = () => {
    setError(null);
    try {
      const [obj] = extractJsonObjects(jsonText);
      if (typeof obj.name === "string") setName(obj.name);
      if (typeof obj.category === "string" && VALID_CATEGORIES.includes(obj.category as PoiCategory)) {
        setCategory(obj.category as PoiCategory);
      }
      if (typeof obj.description === "string") setDescription(obj.description);
      if (typeof obj.imageUrl === "string") setImageUrl(obj.imageUrl);
      if (typeof obj.status === "string" && VALID_STATUSES.includes(obj.status as PoiStatus)) {
        setStatus(obj.status as PoiStatus);
      }
      if (typeof obj.priority === "string" && VALID_PRIORITIES.includes(obj.priority as PoiPriority)) {
        setPriority(obj.priority as PoiPriority);
      }
      if (obj.latitude !== undefined && obj.latitude !== null && obj.latitude !== "") {
        setLatitude(String(obj.latitude));
      }
      if (obj.longitude !== undefined && obj.longitude !== null && obj.longitude !== "") {
        setLongitude(String(obj.longitude));
      }

      const nextPrefId = typeof obj.prefectureId === "string" ? obj.prefectureId : "";
      const prefObj = prefectures.find((p) => p.id === nextPrefId);
      const nextRegionId =
        typeof obj.regionId === "string" && obj.regionId
          ? obj.regionId
          : prefObj?.regionId || "";

      setLocation({
        regionId: nextRegionId,
        prefectureId: nextPrefId,
        cityId: typeof obj.cityId === "string" ? obj.cityId : "",
        wardId: typeof obj.wardId === "string" ? obj.wardId : "",
        districtId: typeof obj.districtId === "string" ? obj.districtId : "",
      });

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
      buildPoiJsonTemplate({
        isEditMode,
        poi,
        name,
        category,
        description,
        imageUrl,
        status,
        priority,
        latitude,
        longitude,
        location,
      })
    );
    setMode("json");
  };

  const handleResetJsonTemplate = () => {
    setError(null);
    setJsonText(
      buildPoiJsonTemplate({
        isEditMode: false,
        poi,
        name: "",
        category: "temple",
        description: "",
        imageUrl: "",
        status: "to_visit",
        priority: "medium",
        latitude: "35.6762",
        longitude: "139.6503",
        location: {},
      })
    );
  };

  const handleCopyAiPrompt = async () => {
    const prompt = buildAiPrompt({
      target: "poi",
      placeNameOrHint: name.trim() || undefined,
      geo: { regions, prefectures, cities, wards, districts },
    });
    await navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const validateAndPersistPoi = async (payload: Omit<Poi, "id">) => {
    const normalizedInputName = normalizeName(payload.name);
    const isDuplicatePoi = pois.some((existingPoi) => {
      if (isEditMode && poi && existingPoi.id === poi.id) return false;
      if (existingPoi.prefectureId !== payload.prefectureId) return false;

      const existingCanonical = normalizeName(existingPoi.name);
      const existingLocalized = normalizeName(getPoiName(existingPoi));
      return (
        existingCanonical === normalizedInputName ||
        existingLocalized === normalizedInputName
      );
    });

    if (isDuplicatePoi) {
      throw new Error("Un point d'intérêt portant ce nom existe déjà dans cette préfecture.");
    }

    const isTokyo = payload.prefectureId === "pref-tokyo";
    if (isTokyo && !payload.wardId) {
      throw new Error(t("poiForm.errorWardRequired"));
    }
    if (!isTokyo && !payload.cityId) {
      throw new Error(t("poiForm.errorCityRequired"));
    }

    if (
      !Number.isFinite(payload.latitude) ||
      !Number.isFinite(payload.longitude)
    ) {
      throw new Error(t("poiForm.errorCoordsInvalid"));
    }

    if (
      payload.latitude < -90 ||
      payload.latitude > 90 ||
      payload.longitude < -180 ||
      payload.longitude > 180
    ) {
      throw new Error(t("poiForm.errorCoordsOutOfBounds"));
    }

    if (onSave) {
      if (isEditMode && poi) {
        await onSave({ ...payload, id: poi.id });
      } else {
        await onSave(payload);
      }
    } else {
      if (isEditMode && poi) {
        await updatePoi(poi.id, payload);
      } else {
        await addPoi(payload);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setIsSubmitting(true);

      if (mode === "json") {
        const objects = extractJsonObjects(jsonText);
        const obj = objects[0];
        const extraCityObj = objects.find(
          (item) =>
            item !== obj &&
            typeof item.prefectureId === "string" &&
            !("category" in item)
        );

        const trimmedName = typeof obj.name === "string" ? obj.name.trim() : "";
        if (!trimmedName) throw new Error(t("poiForm.errorNameRequired"));

        const prefectureId = typeof obj.prefectureId === "string" ? obj.prefectureId.trim() : "";
        if (!prefectureId) throw new Error(t("poiForm.errorPrefectureRequired"));

        const prefObj = prefectures.find((p) => p.id === prefectureId);
        const regionId =
          typeof obj.regionId === "string" && obj.regionId.trim()
            ? obj.regionId.trim()
            : prefObj?.regionId || "";
        if (!regionId) throw new Error(t("poiForm.errorRegionRequired"));

        const catVal: PoiCategory =
          typeof obj.category === "string" && VALID_CATEGORIES.includes(obj.category as PoiCategory)
            ? (obj.category as PoiCategory)
            : "temple";
        const statusVal: PoiStatus =
          typeof obj.status === "string" && VALID_STATUSES.includes(obj.status as PoiStatus)
            ? (obj.status as PoiStatus)
            : "to_visit";
        const priorityVal: PoiPriority =
          typeof obj.priority === "string" && VALID_PRIORITIES.includes(obj.priority as PoiPriority)
            ? (obj.priority as PoiPriority)
            : "medium";

        const isTokyo = prefectureId === "pref-tokyo";
        let cityId = typeof obj.cityId === "string" ? obj.cityId.trim() : "";
        const wardId = typeof obj.wardId === "string" ? obj.wardId.trim() : "";
        const districtId = typeof obj.districtId === "string" ? obj.districtId.trim() : "";

        if (!isTokyo && extraCityObj) {
          const cityName = typeof extraCityObj.name === "string" ? extraCityObj.name.trim() : "";
          const cityPrefId =
            typeof extraCityObj.prefectureId === "string"
              ? extraCityObj.prefectureId.trim()
              : prefectureId;
          const extraCityId =
            typeof extraCityObj.id === "string" ? extraCityObj.id.trim() : undefined;

          if (cityName && cityPrefId) {
            const existingCityById = extraCityId
              ? cities.find((c) => c.id === extraCityId)
              : undefined;
            const existingCityByName = cities.find(
              (c) =>
                c.prefectureId === cityPrefId &&
                normalizeName(c.name) === normalizeName(cityName)
            );
            const existingCity = existingCityById || existingCityByName;

            if (existingCity) {
              cityId = existingCity.id;
            } else {
              const cityLat =
                typeof extraCityObj.latitude === "number" && Number.isFinite(extraCityObj.latitude)
                  ? extraCityObj.latitude
                  : undefined;
              const cityLng =
                typeof extraCityObj.longitude === "number" && Number.isFinite(extraCityObj.longitude)
                  ? extraCityObj.longitude
                  : undefined;

              const createdCityId = await addCity({
                ...(extraCityId ? { id: extraCityId } : {}),
                name: cityName,
                nameJa: typeof extraCityObj.nameJa === "string" ? extraCityObj.nameJa.trim() : "",
                prefectureId: cityPrefId,
                hidden: false,
                ...(cityLat !== undefined && cityLng !== undefined
                  ? { latitude: cityLat, longitude: cityLng }
                  : {}),
              });
              cityId = createdCityId;
            }
          }
        }

        await validateAndPersistPoi({
          name: trimmedName,
          category: catVal,
          description: typeof obj.description === "string" ? obj.description.trim() : "",
          imageUrl: typeof obj.imageUrl === "string" ? obj.imageUrl.trim() : "",
          status: statusVal,
          priority: priorityVal,
          latitude: Number(obj.latitude),
          longitude: Number(obj.longitude),
          regionId,
          prefectureId,
          cityId: isTokyo ? undefined : cityId || undefined,
          wardId: isTokyo ? wardId || undefined : undefined,
          districtId: isTokyo ? districtId || undefined : undefined,
        });

        onClose();
        return;
      }

      const trimmedName = name.trim();
      if (!trimmedName) throw new Error(t("poiForm.errorNameRequired"));
      if (!location.regionId) throw new Error(t("poiForm.errorRegionRequired"));
      if (!location.prefectureId) throw new Error(t("poiForm.errorPrefectureRequired"));

      const isTokyo = location.prefectureId === "pref-tokyo";
      const latNum = parseFloat(latitude);
      const lngNum = parseFloat(longitude);

      await validateAndPersistPoi({
        name: trimmedName,
        category,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        status,
        priority,
        latitude: latNum,
        longitude: lngNum,
        regionId: location.regionId,
        prefectureId: location.prefectureId,
        cityId: isTokyo ? undefined : location.cityId || undefined,
        wardId: isTokyo ? location.wardId || undefined : undefined,
        districtId: isTokyo ? location.districtId || undefined : undefined,
      });

      onClose();
    } catch (err: unknown) {
      console.error("Save POI error:", err);
      const msg = err instanceof Error ? err.message : t("poiForm.errorSave");
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!poi) return;
    try {
      setError(null);
      setIsDeleting(true);
      await deletePoi(poi.id);
      onClose();
    } catch (err: unknown) {
      console.error("Delete POI error:", err);
      const msg = err instanceof Error ? err.message : t("poiForm.errorDelete");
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
            aria-label="JSON"
            title="JSON"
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
          rows={18}
          spellCheck={false}
          className="font-mono text-xs leading-relaxed"
        />
      ) : (
        <>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("poiForm.nameLabel")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("poiForm.namePlaceholder")}
              autoFocus
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.categoryLabel")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
              </label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as PoiCategory)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.statusLabel")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
              </label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as PoiStatus)}
              >
                {STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {t(`statuses.${st.value}`)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.priorityLabel")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
              </label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PoiPriority)}
              >
                {PRIORITIES.map((pr) => (
                  <option key={pr.value} value={pr.value}>
                    {t(`priorities.${pr.value}`)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 dark:border-slate-700/80 dark:bg-[#141A25]/80 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F]" />
              {t("poiForm.locationHeading")}
            </h3>
            <CascadingSelect
              value={location}
              onChange={setLocation}
              regions={visibleRegions}
              prefectures={visiblePrefectures}
              cities={visibleCities}
              wards={visibleWards}
              districts={visibleDistricts}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.latitudeLabel")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
              </label>
              <Input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="35.6762"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t("poiForm.longitudeLabel")} <span className="text-[#C53D43] dark:text-[#F07A7F]">*</span>
              </label>
              <Input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="139.6503"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("poiForm.descriptionLabel")}
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder={t("poiForm.descriptionPlaceholder")}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("poiForm.imageUrlLabel")}
            </label>
            <Input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
            />
            {imageUrl && (
              <div className="mt-2 relative h-32 w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={t("poiForm.imagePreviewAlt")}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                  }}
                />
                <div className="absolute bottom-1 right-2 bg-black/60 text-[10px] text-white px-1.5 py-0.5 rounded">
                  {t("poiForm.imagePreviewBadge")}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {isEditMode && poi && isConfirmingDelete && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 dark:bg-red-950/60 dark:border-red-800/70 dark:text-red-200 space-y-2.5 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-red-900 dark:text-red-100">
                {t("poiForm.deleteConfirmTitle", { name: getPoiName(poi) })}
              </p>
              <p className="text-[11px] text-red-700 dark:text-red-300 leading-relaxed">
                {t("poiForm.deleteConfirmDesc")}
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
        {isEditMode && poi && (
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
              t("poiForm.createButton")
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function PoiForm({ open, onClose, poi, onSave }: PoiFormProps) {
  const { t } = useTranslation();
  const isEditMode = Boolean(poi);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={isEditMode ? t("poiForm.drawerTitleEdit") : t("poiForm.drawerTitleCreate")}
      width={520}
    >
      {open && (
        <PoiFormContent
          key={poi ? poi.id : "new-poi"}
          poi={poi}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Drawer>
  );
}