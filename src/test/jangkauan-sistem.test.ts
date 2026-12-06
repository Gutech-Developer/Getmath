import { describe, expect, it } from "vitest";

import {
  getDashboardSidebarRoutesByRole,
  resolveDashboardSidebarRouteKey,
} from "@/constant/dashboardSidebarRoutes";
import { resolveTopbarTitle } from "@/constant/topbarTitle";
import { JANGKAUAN_SISTEM_PATH } from "@/constant/jangkauanSistem";
import {
  buildSystemReachQueryString,
  formatJangkauanDuration,
  formatJangkauanFullDate,
  formatJangkauanUpdatedAt,
  mapSystemReachMenuResponseToSnapshot,
  mapSystemReachPlatformResponseToSnapshot,
  toSystemReachQueryParams,
  validateJangkauanCustomRange,
} from "@/libs/jangkauanSistem";
import type {
  SystemReachMenuResponse,
  SystemReachPeriodMeta,
  SystemReachPlatformResponse,
} from "@/types/jangkauanSistem";

const PERIOD: SystemReachPeriodMeta = {
  preset: "LAST_7_DAYS",
  startDate: "2026-11-03",
  endDate: "2026-11-09",
  timezone: "Asia/Jakarta",
  label: "03–09 Nov 2026 · WIB",
};

const PLATFORM_RESPONSE: SystemReachPlatformResponse = {
  source: "GA4",
  period: PERIOD,
  realtime: {
    activeUsers: 48,
    windowMinutes: 30,
    updatedAt: "2026-11-09T10:30:00+07:00",
  },
  retention: {
    totalUsers: 1000,
    newUsers: 720,
    returningUsers: 280,
    newUsersPercentage: 72,
    returningUsersPercentage: 28,
    engagementRate: 62,
    averageEngagementTimeSeconds: 252,
  },
  demographics: {
    cities: [
      { label: "Jakarta", count: 400, percentage: 40 },
      { label: "Bandung", count: 250, percentage: 25 },
      { label: "Surabaya", count: 200, percentage: 20 },
      { label: "Lainnya", count: 150, percentage: 15 },
    ],
    genders: [{ label: "Perempuan", count: 520, percentage: 52 }],
    ageBrackets: [{ label: "18-24 tahun", count: 600, percentage: 60 }],
    languages: [{ label: "Indonesia", count: 900, percentage: 90 }],
  },
  isAnonymousAggregate: true,
};

function buildMenuResponse(
  overrides: Partial<SystemReachMenuResponse> = {},
): SystemReachMenuResponse {
  return {
    menu: "tka",
    menuLabel: "TKA",
    period: PERIOD,
    totalStudents: 200,
    isEmpty: false,
    dailyBreakdown: [
      { date: "2026-11-03", count: 18 },
      { date: "2026-11-04", count: 24 },
      { date: "2026-11-05", count: 20 },
      { date: "2026-11-06", count: 32 },
      { date: "2026-11-07", count: 28 },
      { date: "2026-11-08", count: 36 },
      { date: "2026-11-09", count: 42 },
    ],
    isAnonymousAggregate: true,
    ...overrides,
  };
}

describe("jangkauan sistem API mapping", () => {
  it("maps platform response without multiplying percentages again", () => {
    const snapshot = mapSystemReachPlatformResponseToSnapshot(PLATFORM_RESPONSE);

    expect(snapshot.rangeLabel).toBe("03–09 Nov 2026 · WIB");
    expect(snapshot.realtimeActiveUsers).toBe(48);
    expect(snapshot.realtimeUpdatedAtLabel).toBe(
      "Diperbarui 09 Nov, 10.30 WIB",
    );
    expect(snapshot.retention.newSharePercentage).toBe(72);
    expect(snapshot.retention.returningSharePercentage).toBe(28);
    expect(snapshot.retention.engagementRate).toBe(62);
    expect(snapshot.retention.averageEngagementLabel).toBe("4m 12d");
    expect(snapshot.demographics.city[0]).toEqual({
      label: "Jakarta",
      count: 400,
      percentage: 40,
    });
  });

  it("maps menu response and keeps the daily total equal to totalStudents", () => {
    const snapshot = mapSystemReachMenuResponseToSnapshot(buildMenuResponse());

    expect(snapshot.kind).toBe("test");
    expect(snapshot.module).toBe("tka");
    expect(snapshot.totalStudents).toBe(200);
    expect(snapshot.daily.reduce((total, point) => total + point.count, 0)).toBe(
      200,
    );
  });

  it("maps the diagnostic endpoint to the UI module key", () => {
    const snapshot = mapSystemReachMenuResponseToSnapshot(
      buildMenuResponse({
        menu: "diagnostic",
        menuLabel: "Tes Diagnostik",
      }),
    );

    expect(snapshot.module).toBe("diagnostik");
  });

  it("formats engagement duration and server timestamp in WIB", () => {
    expect(formatJangkauanDuration(252)).toBe("4m 12d");
    expect(formatJangkauanDuration(0)).toBe("0d");
    expect(formatJangkauanUpdatedAt("2026-11-09T10:30:00+07:00")).toBe(
      "Diperbarui 09 Nov, 10.30 WIB",
    );
    expect(formatJangkauanFullDate("2026-11-09")).toBe("09 Nov 2026");
  });
});

describe("jangkauan sistem query params", () => {
  it("maps UI presets to backend preset values", () => {
    expect(toSystemReachQueryParams({ period: "today" })).toEqual({
      preset: "TODAY",
    });
    expect(toSystemReachQueryParams({ period: "last7" })).toEqual({
      preset: "LAST_7_DAYS",
    });
    expect(toSystemReachQueryParams({ period: "last30" })).toEqual({
      preset: "LAST_30_DAYS",
    });
    expect(toSystemReachQueryParams({ period: "thisMonth" })).toEqual({
      preset: "THIS_MONTH",
    });
  });

  it("only sends custom dates for the CUSTOM preset", () => {
    const params = toSystemReachQueryParams({
      period: "custom",
      customRange: { start: "2026-11-03", end: "2026-11-09" },
    });

    expect(params).toEqual({
      preset: "CUSTOM",
      startDate: "2026-11-03",
      endDate: "2026-11-09",
    });
    expect(buildSystemReachQueryString(params)).toBe(
      "?preset=CUSTOM&startDate=2026-11-03&endDate=2026-11-09",
    );
    expect(buildSystemReachQueryString({ preset: "LAST_7_DAYS" })).toBe(
      "?preset=LAST_7_DAYS",
    );
  });
});

describe("jangkauan sistem custom range validation", () => {
  it("requires both dates", () => {
    const result = validateJangkauanCustomRange({ start: "", end: "" });
    expect(result.isValid).toBe(false);
    expect(result.errors.start).toBe("Tanggal Mulai wajib diisi.");
    expect(result.errors.end).toBe("Tanggal Selesai wajib diisi.");
  });

  it("rejects an invalid calendar date", () => {
    const result = validateJangkauanCustomRange({
      start: "2026-02-30",
      end: "2026-03-01",
    });
    expect(result.isValid).toBe(false);
    expect(result.errors.start).toBe("Format Tanggal Mulai tidak valid.");
  });

  it("rejects an inverted range", () => {
    const result = validateJangkauanCustomRange({
      start: "2026-11-09",
      end: "2026-11-03",
    });
    expect(result.isValid).toBe(false);
    expect(result.errors.order).toBe(
      "Tanggal Mulai tidak boleh melewati Tanggal Selesai.",
    );
  });

  it("rejects a range longer than 366 days", () => {
    const result = validateJangkauanCustomRange({
      start: "2025-01-01",
      end: "2026-01-02",
    });
    expect(result.isValid).toBe(false);
    expect(result.errors.range).toBe("Rentang tanggal maksimal 366 hari.");
  });

  it("accepts a single-day range", () => {
    const result = validateJangkauanCustomRange({
      start: "2026-11-09",
      end: "2026-11-09",
    });
    expect(result.isValid).toBe(true);
  });
});

describe("jangkauan sistem navigation", () => {
  it("is admin-only and resolves sidebar + topbar state", () => {
    expect(getDashboardSidebarRoutesByRole("admin")).toContainEqual(
      expect.objectContaining({
        key: "jangkauan-sistem",
        label: "Jangkauan Sistem",
        href: JANGKAUAN_SISTEM_PATH,
      }),
    );
    expect(getDashboardSidebarRoutesByRole("teacher")).not.toContainEqual(
      expect.objectContaining({ key: "jangkauan-sistem" }),
    );
    expect(resolveDashboardSidebarRouteKey(JANGKAUAN_SISTEM_PATH)).toBe(
      "jangkauan-sistem",
    );
    expect(resolveTopbarTitle({ pathname: JANGKAUAN_SISTEM_PATH })).toBe(
      "Jangkauan Sistem",
    );
  });
});
