import {
  CLASS_SIDEBAR_ROUTE_BASE,
  type ClassSidebarRouteKey,
} from "./classSidebarRoutes";
import { resolveSidebarVariant, sidebarVariant } from "./sidebarVariant";

const explicitTopbarTitleMap: Record<string, string> = {
  "/admin/dashboard": "Dashboard Admin",
  "/admin/dashboard/class-list": "Daftar Kelas",
  "/admin/dashboard/manage-material": "Kelola Materi",
  "/admin/dashboard/manage-diagnostics": "Kelola Tes Diagnostik",
  "/admin/dashboard/manage-diagnostics/create": "Buat Tes Diagnostik",
  "/admin/dashboard/manage-remedial": "Kelola Tes Remedial",
  "/admin/dashboard/manage-remedial/create": "Buat Tes Remedial",
  "/admin/dashboard/manage-tka": "Kelola TKA",
  "/admin/dashboard/jangkauan-sistem": "Jangkauan Sistem",
  "/admin/dashboard/notifikasi": "Notifikasi",
  "/admin/dashboard/profil": "Profil Admin",
  "/parent/dashboard": "Dashboard Orang Tua",
  "/parent/dashboard/lad": "LAD Orang Tua",
  "/parent/dashboard/notifikasi": "Notifikasi",
  "/parent/dashboard/profil": "Profil Orang Tua",
  "/profile": "Profil",
  "/student/dashboard": "Dashboard Siswa",
  "/student/dashboard/tka": "TKA",
  "/student/dashboard/lad": "LAD Siswa",
  "/student/dashboard/notifikasi": "Notifikasi",
  "/student/dashboard/profil": "Profil Siswa",
  "/teacher/dashboard": "Teacher Dashboard",
  "/teacher/dashboard/manage-diagnostics": "Kelola Tes Diagnostik",
  "/teacher/dashboard/manage-diagnostics/create": "Buat Tes Diagnostik",
  "/teacher/dashboard/manage-remedial": "Kelola Tes Remedial",
  "/teacher/dashboard/manage-remedial/create": "Buat Tes Remedial",
  "/teacher/dashboard/manage-tka": "Kelola TKA",
  "/teacher/dashboard/manage-material": "Manage Material",
  "/teacher/dashboard/lad": "Teacher LAD",
  "/teacher/dashboard/notifikasi": "Notifikasi",
  "/teacher/dashboard/profil": "Teacher Profile",
};

const ignoredPathSegments = new Set([
  "admin",
  "class",
  "dashboard",
  "parent",
  "student",
  "teacher",
]);

const classRouteTitleMap = Object.fromEntries(
  CLASS_SIDEBAR_ROUTE_BASE.map((route) => [route.key, route.label]),
) as Record<ClassSidebarRouteKey, string>;

function normalizePathname(pathname: string): string {
  const cleanPath = pathname.split("?")[0].split("#")[0];
  if (cleanPath === "/") {
    return cleanPath;
  }

  return cleanPath.replace(/\/+$/, "");
}

function capitalizeWords(value: string): string {
  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function humanizeSegment(segment: string): string {
  const decodedSegment = decodeURIComponent(segment);
  const normalizedSegment = decodedSegment.replace(/[-_]+/g, " ").trim();
  return capitalizeWords(normalizedSegment);
}

function stripTrailingClassCode(value: string): string {
  const normalizedValue = value.trim();
  const classCodeMatch = normalizedValue.match(
    /^(.*?)(?:\s+([0-9a-f]{6,}|[0-9a-f]{4,8}-[0-9a-f]{4,8}))$/i,
  );

  if (!classCodeMatch?.[1]) {
    return normalizedValue;
  }

  const className = classCodeMatch[1].trim();
  return className || normalizedValue;
}

function pickSlug(slugParam?: string | string[]): string | undefined {
  if (Array.isArray(slugParam)) {
    return slugParam[0];
  }

  return slugParam;
}

export interface IResolveTopbarTitleOptions {
  pathname: string;
  slugParam?: string | string[];
  searchParams?: { get: (key: string) => string | null } | null;
}

export function resolveTopbarTitle({
  pathname,
  slugParam,
  searchParams,
}: IResolveTopbarTitleOptions): string {
  const normalizedPathname = normalizePathname(pathname);

  const explicitTitle = explicitTopbarTitleMap[normalizedPathname];
  if (explicitTitle) {
    return explicitTitle;
  }

  if (/^\/student\/tka\/[^/]+\/exam$/i.test(normalizedPathname)) {
    return "Pengerjaan TKA";
  }
  if (/^\/student\/tka\/[^/]+\/result$/i.test(normalizedPathname)) {
    return "Hasil TKA";
  }

  if (/^\/(?:teacher|admin)\/dashboard\/manage-tka\/create$/i.test(normalizedPathname)) {
    return "Buat TKA";
  }
  if (
    /^\/(?:teacher|admin)\/dashboard\/manage-tka\/[^/]+\/analytics\/[^/]+\/analysis$/i.test(
      normalizedPathname,
    )
  ) {
    return "Detail Analisis Siswa";
  }
  if (
    /^\/(?:teacher|admin)\/dashboard\/manage-tka\/[^/]+\/analytics\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    return "Detail Jawaban TKA";
  }
  if (
    /^\/(?:teacher|admin)\/dashboard\/manage-tka\/[^/]+\/analytics$/i.test(
      normalizedPathname,
    )
  ) {
    return "Analitik TKA";
  }
  if (
    /^\/(?:teacher|admin)\/dashboard\/manage-tka\/[^/]+\/edit$/i.test(
      normalizedPathname,
    )
  ) {
    return "Edit TKA";
  }
  if (
    /^\/(?:teacher|admin)\/dashboard\/manage-tka\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    return "Detail TKA";
  }

  // Dynamic Remedial/Diagnostic paths
  if (
    /\/(?:teacher|admin)\/dashboard\/manage-remedial\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    return "Detail Tes Remedial";
  }
  if (
    /\/(?:teacher|admin)\/dashboard\/manage-remedial\/[^/]+\/edit$/i.test(
      normalizedPathname,
    )
  ) {
    return "Edit Tes Remedial";
  }
  if (
    /\/(?:teacher|admin)\/dashboard\/manage-diagnostics\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    return "Detail Tes Diagnostik";
  }
  if (
    /\/(?:teacher|admin)\/dashboard\/manage-diagnostics\/[^/]+\/edit$/i.test(
      normalizedPathname,
    )
  ) {
    return "Edit Tes Diagnostik";
  }

  // Forum pages
  if (
    /\/(?:teacher|admin)\/dashboard\/.*\/discussion\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    return "Detail Diskusi";
  }
  if (/\/(?:teacher|admin)\/dashboard\/.*\/forum$/i.test(normalizedPathname)) {
    return "Forum Diskusi";
  }

  // ELKPD Score pages
  if (/\/elkpd\/[^/]+$/i.test(normalizedPathname)) {
    const slug = pickSlug(slugParam);
    if (slug) {
      const classTitle = stripTrailingClassCode(humanizeSegment(slug));
      return `${classTitle} - Penilaian E-LKPD`;
    }
    return "Penilaian E-LKPD";
  }

  // Learning Analytics / Class List Student Detail pages
  if (
    /\/(?:teacher|admin)\/dashboard\/(?:learning-analytics|class-list)\/([^/]+)\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    const match = normalizedPathname.match(
      /\/(?:teacher|admin)\/dashboard\/(?:learning-analytics|class-list)\/([^/]+)\/[^/]+$/i,
    );
    const rawSlug = pickSlug(slugParam) ?? match?.[1];
    const studentName = searchParams?.get("studentName");
    if (rawSlug) {
      const classTitle = stripTrailingClassCode(humanizeSegment(rawSlug));
      return studentName
        ? `${classTitle} - ${studentName}`
        : `${classTitle} - Detail Siswa`;
    }
    return studentName ?? "Detail Siswa";
  }

  // Admin / Teacher Manage Users detail pages
  if (
    /\/(?:teacher|admin)\/dashboard\/manage-users\/(student|teacher)\/[^/]+$/i.test(
      normalizedPathname,
    )
  ) {
    const match = normalizedPathname.match(
      /\/(?:teacher|admin)\/dashboard\/manage-users\/(student|teacher)\/[^/]+$/i,
    );
    const roleSegment = match?.[1]?.toLowerCase();
    const fullName =
      searchParams?.get("fullName") ||
      searchParams?.get("userName") ||
      searchParams?.get("studentName");
    if (fullName) {
      return fullName;
    }
    return roleSegment === "student" ? "Detail Siswa" : "Detail Guru";
  }

  const resolvedSidebar = resolveSidebarVariant(normalizedPathname);
  const slug = pickSlug(slugParam) ?? resolvedSidebar.classSlug;

  if (resolvedSidebar.variant === sidebarVariant.class && slug) {
    const classTitle = stripTrailingClassCode(humanizeSegment(slug));
    const activeRouteKey = resolvedSidebar.activeClassRouteKey ?? "overview";

    if (activeRouteKey === "overview") {
      return classTitle;
    }

    return `${classTitle} - ${classRouteTitleMap[activeRouteKey]}`;
  }

  const fallbackSegment = normalizedPathname
    .split("/")
    .filter(Boolean)
    .filter((segment) => !ignoredPathSegments.has(segment))
    .at(-1);

  if (!fallbackSegment) {
    return "GetSmart";
  }

  return stripTrailingClassCode(humanizeSegment(fallbackSegment));
}
