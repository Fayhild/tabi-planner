"use client";

import React from "react";
import { useItineraryStore } from "@/store/useItineraryStore";
import { ItineraryList } from "@/components/itinerary/ItineraryList";
import { ItineraryEditor } from "@/components/itinerary/ItineraryEditor";

export default function ItineraryView() {
  const selectedItineraryId = useItineraryStore((state) => state.selectedItineraryId);

  if (selectedItineraryId) {
    return <ItineraryEditor />;
  }

  return <ItineraryList />;
}
