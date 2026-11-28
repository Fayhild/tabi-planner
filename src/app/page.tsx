"use client";

import React, { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import {
  Navigation,
  NavTab,
  NAV_TAB_ORDER,
} from "@/components/layout/Navigation";
import { TreeView, TreeLocateTarget } from "@/components/tree/TreeView";
import MapView from "@/components/map/MapView";
import ItineraryView from "@/components/itinerary/ItineraryView";
import { LandingSwitcher } from "@/components/landing/LandingSwitcher";
import { useGeoStore } from "@/store/useGeoStore";
import { useItineraryStore } from "@/store/useItineraryStore";
import { seedDatabase } from "@/lib/seed";
import { Loader2 } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export default function Home() {
  const [activeTab, setActiveTab] = useState<NavTab>("tree");
  const [showLanding, setShowLanding] = useState<boolean>(true);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const { t } = useTranslation();

  const [mapLocateTarget, setMapLocateTarget] = useState<
    (TreeLocateTarget & { ts: number }) | null
  >(null);

  const loadGeo = useGeoStore((state) => state.loadAll);
  const loadItineraries = useItineraryStore((state) => state.loadAll);

  useEffect(() => {
    let isMounted = true;

    async function initApp() {
      try {
        await seedDatabase();
        await Promise.all([loadGeo(), loadItineraries()]);
      } catch (err) {
        console.error("Initialization error:", err);
      } finally {
        if (isMounted) {
          setShowLanding(true);
          setIsInitializing(false);
        }
      }
    }

    initApp();

    return () => {
      isMounted = false;
    };
  }, [loadGeo, loadItineraries]);

  useEffect(() => {
    if (isInitializing || showLanding) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Uniquement flèche gauche ou droite, sans touche modificatrice
      if (
        (e.key !== "ArrowLeft" && e.key !== "ArrowRight") ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.shiftKey
      ) {
        return;
      }

      const activeEl = document.activeElement as HTMLElement | null;

      // 1. Laisser les flèches déplacer le curseur dans les champs de texte
      if (
        activeEl &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(activeEl.tagName) ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      // 2. Laisser les flèches déplacer la carte Leaflet si le focus est dessus
      if (activeEl?.closest(".leaflet-container")) {
        return;
      }

      // 3. Ne pas changer d'onglet si un Dialog ou un Drawer est ouvert
      if (document.body.style.overflow === "hidden") {
        return;
      }

      e.preventDefault();

      const currentIndex = NAV_TAB_ORDER.indexOf(activeTab);
      const total = NAV_TAB_ORDER.length;
      const nextIndex =
        e.key === "ArrowLeft"
          ? (currentIndex - 1 + total) % total
          : (currentIndex + 1) % total;

      const nextTab = NAV_TAB_ORDER[nextIndex];
      setActiveTab(nextTab);

      // Si le focus clavier était déjà sur un onglet, déplacer aussi le focus sur le nouvel onglet
      if (activeEl?.getAttribute("role") === "tab") {
        requestAnimationFrame(() => {
          document.getElementById(`tab-${nextTab}`)?.focus();
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isInitializing, showLanding, activeTab]);

  const handleEnterMainApp = (targetTab: NavTab = "tree") => {
    setActiveTab(targetTab);
    setShowLanding(false);
  };

  const handleReturnToLanding = () => {
    setShowLanding(true);
  };

  if (isInitializing) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FBF7F0] dark:bg-[#121721]">
        <div className="flex flex-col items-center gap-4 p-8 text-center animate-in fade-in">
          <div className="relative flex items-center justify-center">
            <Loader2 className="h-12 w-12 text-[#C53D43] dark:text-[#F07A7F] animate-spin" />
            <span className="absolute text-sm font-bold text-[#C53D43] dark:text-[#F07A7F]">
              日本
            </span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-[#F3EFE6] tracking-tight">
              旅プランナー
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t("common.loading")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (showLanding) {
    return <LandingSwitcher onEnterApp={handleEnterMainApp} />;
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#FBF7F0] dark:bg-[#121721] transition-colors duration-300">
      {/* Top Header (clic sur le logo -> retour vers la landing page) */}
      <Header onLogoClick={handleReturnToLanding} />

      {/* Navigation Tabs */}
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Active Tab View Area */}
      <main className="flex-1 overflow-hidden relative">
        {activeTab === "tree" && (
          <div className="h-full w-full p-3 sm:p-6 max-w-7xl mx-auto overflow-hidden">
            <TreeView
              onLocateNode={(target) => {
                setMapLocateTarget({ ...target, ts: Date.now() });
                setActiveTab("map");
              }}
            />
          </div>
        )}

        {activeTab === "map" && (
          <div className="h-full w-full">
            <MapView
              locateTarget={mapLocateTarget}
              onLocateTargetHandled={() => setMapLocateTarget(null)}
            />
          </div>
        )}

        {activeTab === "itinerary" && (
          <div className="h-full w-full">
            <ItineraryView />
          </div>
        )}
      </main>
    </div>
  );
}