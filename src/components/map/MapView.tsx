"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { MapContainerProps } from "./MapContainer";
import { useTranslation } from "@/hooks/useTranslation";

function MapLoadingFallback() {
  const { t } = useTranslation();

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#FBF7F0] text-slate-600 dark:bg-[#121721] dark:text-slate-300 gap-3">
      <div className="relative flex items-center justify-center">
        <Loader2 className="h-10 w-10 text-[#C53D43] dark:text-[#F07A7F] animate-spin" />
        <span className="absolute text-xs font-bold text-[#C53D43] dark:text-[#F07A7F]">地図</span>
      </div>
      <p className="text-sm font-medium text-slate-700 dark:text-[#F3EFE6]">
        {t("map.loadingMap")}
      </p>
    </div>
  );
}

const MapContainer = dynamic<MapContainerProps>(() => import("./MapContainer"), {
  ssr: false,
  loading: () => <MapLoadingFallback />,
});

export default function MapView(props: MapContainerProps) {
  return <MapContainer {...props} />;
}