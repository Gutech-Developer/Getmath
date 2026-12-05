import { describe, expect, it } from "vitest";

import {
  resolveDashboardSidebarRouteKey,
  getDashboardSidebarRoutesByRole,
} from "../constant/dashboardSidebarRoutes";
import {
  resolveSidebarContent,
  sidebarContentType,
} from "../constant/sidebarContentResolver";
import { resolveTopbarTitle } from "../constant/topbarTitle";

describe("TKA navigation", () => {
  it("shows TKA for students and Kelola TKA for teacher/admin", () => {
    expect(getDashboardSidebarRoutesByRole("student")).toContainEqual(
      expect.objectContaining({
        key: "tka",
        label: "TKA",
        href: "/student/dashboard/tka",
      }),
    );
    expect(getDashboardSidebarRoutesByRole("teacher")).toContainEqual(
      expect.objectContaining({
        key: "manage-tka",
        label: "Kelola TKA",
        href: "/teacher/dashboard/manage-tka",
      }),
    );
    expect(getDashboardSidebarRoutesByRole("admin")).toContainEqual(
      expect.objectContaining({
        key: "manage-tka",
        label: "Kelola TKA",
        href: "/admin/dashboard/manage-tka",
      }),
    );
  });

  it("marks TKA routes as active and titles them consistently", () => {
    expect(resolveDashboardSidebarRouteKey("/student/dashboard/tka")).toBe(
      "tka",
    );
    expect(
      resolveDashboardSidebarRouteKey("/teacher/dashboard/manage-tka"),
    ).toBe("manage-tka");
    expect(
      resolveDashboardSidebarRouteKey("/admin/dashboard/manage-tka"),
    ).toBe("manage-tka");

    expect(resolveTopbarTitle({ pathname: "/student/dashboard/tka" })).toBe(
      "TKA",
    );
    expect(
      resolveTopbarTitle({ pathname: "/teacher/dashboard/manage-tka" }),
    ).toBe("Kelola TKA");
    expect(
      resolveTopbarTitle({ pathname: "/admin/dashboard/manage-tka" }),
    ).toBe("Kelola TKA");
  });

  it("keeps TKA active and titles nested management routes", () => {
    expect(
      resolveDashboardSidebarRouteKey("/teacher/dashboard/manage-tka/create"),
    ).toBe("manage-tka");
    expect(
      resolveDashboardSidebarRouteKey(
        "/admin/dashboard/manage-tka/abc/analytics",
      ),
    ).toBe("manage-tka");
    expect(
      resolveDashboardSidebarRouteKey(
        "/teacher/dashboard/manage-tka/abc/analytics/attempt-1",
      ),
    ).toBe("manage-tka");

    expect(
      resolveTopbarTitle({
        pathname: "/teacher/dashboard/manage-tka/create",
      }),
    ).toBe("Buat TKA");
    expect(
      resolveTopbarTitle({
        pathname: "/admin/dashboard/manage-tka/abc/edit",
      }),
    ).toBe("Edit TKA");
    expect(
      resolveTopbarTitle({
        pathname: "/admin/dashboard/manage-tka/abc/analytics",
      }),
    ).toBe("Analitik TKA");
    expect(
      resolveTopbarTitle({
        pathname: "/admin/dashboard/manage-tka/abc/analytics/attempt-1",
      }),
    ).toBe("Detail Jawaban TKA");
    expect(
      resolveTopbarTitle({
        pathname:
          "/teacher/dashboard/manage-tka/abc/analytics/attempt-1/analysis",
      }),
    ).toBe("Detail Analisis Siswa");
  });

  it("keeps student exam and result pages under the TKA sidebar menu", () => {
    expect(
      resolveDashboardSidebarRouteKey("/student/tka/test-1/exam"),
    ).toBe("tka");
    expect(
      resolveDashboardSidebarRouteKey("/student/tka/test-1/result"),
    ).toBe("tka");
    expect(
      resolveTopbarTitle({ pathname: "/student/tka/test-1/exam" }),
    ).toBe("Pengerjaan TKA");
    expect(
      resolveTopbarTitle({ pathname: "/student/tka/test-1/result" }),
    ).toBe("Hasil TKA");
    expect(
      resolveSidebarContent("/student/tka/test-1/exam").contentType,
    ).toBe(sidebarContentType.dashboardInit);
    expect(
      resolveSidebarContent("/student/tka/test-1/result").contentType,
    ).toBe(sidebarContentType.dashboardInit);
  });
});
