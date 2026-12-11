"use client";

import { useEffect, useRef } from "react";
import { claimAnalyticsVisitOnce } from "@/libs/analytics";
import { trackAnalyticsEvent } from "@/services/hooks/useGsSystemReach";
import type { SystemReachEventType } from "@/types/jangkauanSistem";

export function AnalyticsEventTracker({
  eventType,
}: {
  eventType: SystemReachEventType;
}) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (sentRef.current) return;
    sentRef.current = true;
    trackAnalyticsEvent(eventType);
  }, [eventType]);

  return null;
}

/**
 * Mengirim PLATFORM_VISIT sekali per sesi browser untuk pengguna yang membuka
 * aplikasi dalam kondisi sudah login (refresh/returning session).
 */
export function PlatformVisitTracker() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!claimAnalyticsVisitOnce(window.sessionStorage)) return;
    trackAnalyticsEvent("PLATFORM_VISIT");
  }, []);

  return null;
}
