import type {
  JangkauanModuleMeta,
  JangkauanPeriodKey,
  JangkauanPeriodPreset,
} from "@/types/jangkauanSistem";

export const JANGKAUAN_SISTEM_PATH = "/admin/dashboard/jangkauan-sistem";
export const JANGKAUAN_MOCK_TODAY = "2026-11-09";
export const JANGKAUAN_DEFAULT_PERIOD: JangkauanPeriodKey = "last7";
export const JANGKAUAN_ADMIN_NOTE = "FR-002 · Admin hanya baca";

export const JANGKAUAN_MODULES: JangkauanModuleMeta[] = [
  {
    key: "platform",
    tabLabel: "Platform Umum",
    title: "Analitik Platform",
    breadcrumb: "Platform Umum",
    completionLabel: "TKA",
  },
  {
    key: "tka",
    tabLabel: "TKA",
    title: "Jangkauan TKA",
    breadcrumb: "TKA",
    completionLabel: "TKA",
  },
  {
    key: "remedial",
    tabLabel: "Tes Remedial",
    title: "Jangkauan Tes Remedial",
    breadcrumb: "Tes Remedial",
    completionLabel: "Tes Remedial",
  },
  {
    key: "diagnostik",
    tabLabel: "Tes Diagnostik",
    title: "Jangkauan Tes Diagnostik",
    breadcrumb: "Tes Diagnostik",
    completionLabel: "Tes Diagnostik",
  },
];

export const JANGKAUAN_PERIOD_PRESETS: JangkauanPeriodPreset[] = [
  { key: "today", label: "Hari ini" },
  { key: "last7", label: "7 Hari Terakhir" },
  { key: "last30", label: "30 Hari Terakhir" },
  { key: "thisMonth", label: "Bulan Ini" },
  { key: "custom", label: "Custom Date Range" },
];

export const JANGKAUAN_PERIOD_CAPTION: Record<JangkauanPeriodKey, string> = {
  today: "hari ini",
  last7: "7 hari terakhir",
  last30: "30 hari terakhir",
  thisMonth: "bulan ini",
  custom: "rentang terpilih",
};

export const JANGKAUAN_SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
