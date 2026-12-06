"use client";

/**
 * GetSmart API — System Reach Analytics Hooks (FR-002 / GS-007)
 *
 * Admin-only, read-only analytics:
 *  - GET /admin/system-reach/platform      → Tab 1 (GA4)
 *  - GET /admin/system-reach/menus/:menu   → Tab 2–4 (PostgreSQL)
 */

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/libs/api";
import { gsGet, gsPost } from "@/libs/api/gsAction";
import { buildSystemReachQueryString } from "@/libs/jangkauanSistem";
import type {
  SystemReachEventType,
  SystemReachMenu,
  SystemReachMenuResponse,
  SystemReachPlatformResponse,
  SystemReachQueryParams,
  TrackSystemReachEventResponse,
} from "@/types/jangkauanSistem";

export function useGsSystemReachPlatform(
  params: SystemReachQueryParams,
  enabled = true,
) {
  return useQuery<SystemReachPlatformResponse, Error>({
    queryKey: queryKeys.gsSystemReach.platform(params),
    queryFn: () =>
      gsGet<SystemReachPlatformResponse>(
        `/admin/system-reach/platform${buildSystemReachQueryString(params)}`,
      ),
    enabled,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useGsSystemReachMenu(
  menu: SystemReachMenu,
  params: SystemReachQueryParams,
  enabled = true,
) {
  return useQuery<SystemReachMenuResponse, Error>({
    queryKey: queryKeys.gsSystemReach.menu(menu, params),
    queryFn: () =>
      gsGet<SystemReachMenuResponse>(
        `/admin/system-reach/menus/${menu}${buildSystemReachQueryString(params)}`,
      ),
    enabled,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/**
 * Fire-and-forget anonymous GA4 event. Jangan di-await di jalur navigasi
 * kritis dan jangan tampilkan toast error saat gagal.
 */
export function trackAnalyticsEvent(eventType: SystemReachEventType): void {
  void gsPost<TrackSystemReachEventResponse>("/analytics/events", {
    eventType,
  }).catch(() => {
    // Kegagalan analitik tidak boleh mengganggu UX pengguna.
  });
}
