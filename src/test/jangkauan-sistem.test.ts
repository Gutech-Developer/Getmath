import { describe, expect, it } from "vitest";

import {
  getDashboardSidebarRoutesByRole,
  resolveDashboardSidebarRouteKey,
} from "@/constant/dashboardSidebarRoutes";
import { resolveTopbarTitle } from "@/constant/topbarTitle";
import {
  buildJangkauanSnapshot,
  formatJangkauanRangeLabel,
  resolveJangkauanPresetRange,
  validateJangkauanCustomRange,
} from "@/mocks/jangkauanSistem";
import { JANGKAUAN_SISTEM_PATH } from "@/constant/jangkauanSistem";

describe("jangkauan sistem mock data", () => {
  it("resolves preset ranges from the mock reference date", () => {
    expect(resolveJangkauanPresetRange("last7")).toEqual({
      start: "2026-11-03",
      end: "2026-11-09",
    });
    expect(formatJangkauanRangeLabel("2026-11-03", "2026-11-09")).toBe(
      "03-09 Nov 2026",
    );
    expect(formatJangkauanRangeLabel("2026-11-09", "2026-11-09")).toBe(
      "09 Nov 2026",
    );
  });

  it("builds the completion series for each test module", () => {
    const tka = buildJangkauanSnapshot("tka", { period: "last7" });
    expect(tka.status).toBe("ready");
    if (tka.snapshot?.kind === "test") {
      expect(tka.snapshot.totalStudents).toBe(200);
      expect(tka.snapshot.daily).toHaveLength(7);
      expect(
        tka.snapshot.daily.reduce((total, point) => total + point.count, 0),
      ).toBe(200);
    }

    const remedial = buildJangkauanSnapshot("remedial", { period: "last7" });
    const diagnostic = buildJangkauanSnapshot("diagnostik", {
      period: "last7",
    });
    expect(
      remedial.snapshot?.kind === "test"
        ? remedial.snapshot.totalStudents
        : null,
    ).toBe(100);
    expect(
      diagnostic.snapshot?.kind === "test"
        ? diagnostic.snapshot.totalStudents
        : null,
    ).toBe(280);
  });

  it("returns empty when a custom range has no completion data", () => {
    const result = buildJangkauanSnapshot("remedial", {
      period: "custom",
      customRange: { start: "2026-10-10", end: "2026-10-12" },
    });
    expect(result.status).toBe("empty");
    expect(result.snapshot).toBeUndefined();
  });

  it("counts a custom range inside the mock window", () => {
    const result = buildJangkauanSnapshot("tka", {
      period: "custom",
      customRange: { start: "2026-11-06", end: "2026-11-06" },
    });
    expect(result.status).toBe("ready");
    expect(
      result.snapshot?.kind === "test"
        ? result.snapshot.totalStudents
        : null,
    ).toBe(32);
  });

  it("builds the platform retention snapshot", () => {
    const result = buildJangkauanSnapshot("platform", { period: "last7" });
    expect(result.snapshot?.kind).toBe("platform");
    if (result.snapshot?.kind === "platform") {
      expect(result.snapshot.retention.totalVisitors).toBe(1000);
      expect(result.snapshot.retention.newVisitors).toBe(720);
      expect(result.snapshot.retention.returningVisitors).toBe(280);
      expect(result.snapshot.retention.engagementRate).toBe(62);
    }
  });
});

describe("jangkauan sistem custom range validation", () => {
  it("requires both dates", () => {
    const result = validateJangkauanCustomRange({ start: "", end: "" });
    expect(result.isValid).toBe(false);
    expect(result.errors.start).toBe("Tanggal Mulai wajib diisi.");
    expect(result.errors.end).toBe("Tanggal Selesai wajib diisi.");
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
