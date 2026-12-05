import {
  JANGKAUAN_MOCK_TODAY,
  JANGKAUAN_PERIOD_CAPTION,
  JANGKAUAN_SHORT_MONTHS,
} from "@/constant/jangkauanSistem";
import type {
  JangkauanCustomRangeErrors,
  JangkauanDailyPoint,
  JangkauanDateRange,
  JangkauanDemographics,
  JangkauanFilterSelection,
  JangkauanModuleKey,
  JangkauanPeriodKey,
  JangkauanPlatformSnapshot,
  JangkauanPresetPeriodKey,
  JangkauanSnapshotResult,
  JangkauanTestModuleKey,
  JangkauanTestSnapshot,
} from "@/types/jangkauanSistem";

const CORE_START = "2026-11-03";
const CORE_END = "2026-11-09";

const BASE_DAILY: Record<JangkauanTestModuleKey, number[]> = {
  tka: [18, 24, 20, 32, 28, 36, 42],
  remedial: [8, 12, 10, 16, 14, 18, 22],
  diagnostik: [30, 36, 34, 42, 38, 46, 54],
};

const DEMOGRAPHICS: JangkauanDemographics = {
  city: [
    { label: "Jakarta", percentage: 40 },
    { label: "Bandung", percentage: 25 },
    { label: "Surabaya", percentage: 20 },
    { label: "Lainnya", percentage: 15 },
  ],
  gender: [
    { label: "Perempuan", percentage: 52 },
    { label: "Laki-laki", percentage: 43 },
    { label: "Tidak diketahui", percentage: 5 },
  ],
  age: [
    { label: "18-24 tahun", percentage: 60 },
    { label: "25-34 tahun", percentage: 25 },
    { label: "35+ tahun", percentage: 10 },
    { label: "Tidak diketahui", percentage: 5 },
  ],
  language: [
    { label: "Indonesia", percentage: 90 },
    { label: "Inggris", percentage: 8 },
    { label: "Lainnya", percentage: 2 },
  ],
};

export interface JangkauanValidationResult {
  errors: JangkauanCustomRangeErrors;
  isValid: boolean;
}

export function parseJangkauanDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function toJangkauanIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addJangkauanDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function eachJangkauanDate(start: string, end: string): string[] {
  const startDate = parseJangkauanDate(start);
  const endDate = parseJangkauanDate(end);
  if (!startDate || !endDate || startDate > endDate) return [];

  const dates: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate) {
    dates.push(toJangkauanIsoDate(cursor));
    cursor = addJangkauanDays(cursor, 1);
  }
  return dates;
}

export function formatJangkauanShortDate(value: string): string {
  const date = parseJangkauanDate(value);
  if (!date) return value;
  return `${String(date.getDate()).padStart(2, "0")} ${
    JANGKAUAN_SHORT_MONTHS[date.getMonth()]
  }`;
}

export function formatJangkauanFullDate(value: string): string {
  const date = parseJangkauanDate(value);
  if (!date) return value;
  return `${formatJangkauanShortDate(value)} ${date.getFullYear()}`;
}

export function formatJangkauanRangeLabel(
  start: string,
  end: string,
): string {
  const startDate = parseJangkauanDate(start);
  const endDate = parseJangkauanDate(end);
  if (!startDate || !endDate) return "-";
  if (start === end) return formatJangkauanFullDate(start);

  if (
    startDate.getFullYear() === endDate.getFullYear() &&
    startDate.getMonth() === endDate.getMonth()
  ) {
    return `${String(startDate.getDate()).padStart(2, "0")}-${String(
      endDate.getDate(),
    ).padStart(2, "0")} ${JANGKAUAN_SHORT_MONTHS[startDate.getMonth()]} ${
      startDate.getFullYear()
    }`;
  }

  return `${formatJangkauanFullDate(start)} - ${formatJangkauanFullDate(end)}`;
}

export function resolveJangkauanPresetRange(
  period: JangkauanPresetPeriodKey,
): JangkauanDateRange {
  const today = parseJangkauanDate(JANGKAUAN_MOCK_TODAY);
  if (!today) {
    return { start: JANGKAUAN_MOCK_TODAY, end: JANGKAUAN_MOCK_TODAY };
  }

  if (period === "today") {
    return { start: JANGKAUAN_MOCK_TODAY, end: JANGKAUAN_MOCK_TODAY };
  }

  if (period === "last7") {
    return {
      start: toJangkauanIsoDate(addJangkauanDays(today, -6)),
      end: JANGKAUAN_MOCK_TODAY,
    };
  }

  if (period === "last30") {
    return {
      start: toJangkauanIsoDate(addJangkauanDays(today, -29)),
      end: JANGKAUAN_MOCK_TODAY,
    };
  }

  return {
    start: toJangkauanIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)),
    end: JANGKAUAN_MOCK_TODAY,
  };
}

export function resolveJangkauanSelectionRange(
  selection: JangkauanFilterSelection,
): JangkauanDateRange | null {
  if (selection.period === "custom") {
    return selection.customRange ?? null;
  }
  return resolveJangkauanPresetRange(selection.period);
}

export function validateJangkauanCustomRange(
  range: JangkauanDateRange,
): JangkauanValidationResult {
  const errors: JangkauanCustomRangeErrors = {};
  const startDate = parseJangkauanDate(range.start);
  const endDate = parseJangkauanDate(range.end);

  if (!range.start) {
    errors.start = "Tanggal Mulai wajib diisi.";
  } else if (!startDate) {
    errors.start = "Format Tanggal Mulai tidak valid.";
  }

  if (!range.end) {
    errors.end = "Tanggal Selesai wajib diisi.";
  } else if (!endDate) {
    errors.end = "Format Tanggal Selesai tidak valid.";
  }

  if (startDate && endDate && startDate > endDate) {
    errors.start = "Harus ≥ Tanggal Selesai.";
    errors.end = "Perbaiki urutan tanggal.";
    errors.order = "Tanggal Mulai tidak boleh melewati Tanggal Selesai.";
  }

  return { errors, isValid: Object.keys(errors).length === 0 };
}

function isInsideCoreWindow(date: string): boolean {
  return date >= CORE_START && date <= CORE_END;
}

function buildDenseSeries(
  base: number[],
  dates: string[],
): JangkauanDailyPoint[] {
  return dates.map((date, index) => {
    const baseIndex = index % base.length;
    const week = Math.floor(index / base.length);
    return {
      date,
      count: Math.max(1, Math.round(base[baseIndex] * (0.9 + week * 0.06))),
    };
  });
}

const CORE_START_DATE = parseJangkauanDate(CORE_START);

function getCoreSeriesIndex(date: string): number {
  const parsed = parseJangkauanDate(date);
  if (!parsed || !CORE_START_DATE) return -1;
  return Math.round(
    (parsed.getTime() - CORE_START_DATE.getTime()) / 86_400_000,
  );
}

function buildCustomSeries(
  base: number[],
  dates: string[],
): JangkauanDailyPoint[] {
  return dates.map((date) => {
    if (!isInsideCoreWindow(date)) return { date, count: 0 };
    const index = getCoreSeriesIndex(date);
    return { date, count: base[index] ?? 0 };
  });
}

export function buildJangkauanTestSnapshot(
  module: JangkauanTestModuleKey,
  selection: JangkauanFilterSelection,
): JangkauanSnapshotResult {
  const range = resolveJangkauanSelectionRange(selection);
  if (!range) return { status: "empty" };

  const base = BASE_DAILY[module];
  let daily: JangkauanDailyPoint[];

  if (selection.period === "today") {
    daily = [{ date: range.start, count: base[base.length - 1] }];
  } else if (selection.period === "last7") {
    daily = eachJangkauanDate(range.start, range.end).map((date, index) => ({
      date,
      count: base[index] ?? 0,
    }));
  } else if (selection.period === "custom") {
    daily = buildCustomSeries(base, eachJangkauanDate(range.start, range.end));
  } else {
    daily = buildDenseSeries(base, eachJangkauanDate(range.start, range.end));
  }

  const totalStudents = daily.reduce((total, point) => total + point.count, 0);

  if (totalStudents <= 0) {
    return { status: "empty" };
  }

  const snapshot: JangkauanTestSnapshot = {
    kind: "test",
    module,
    periodLabel: JANGKAUAN_PERIOD_CAPTION[selection.period],
    rangeLabel: `${formatJangkauanRangeLabel(range.start, range.end)} · WIB`,
    totalStudents,
    daily,
  };

  return { status: "ready", snapshot };
}

function resolvePlatformVisitorTotal(
  selection: JangkauanFilterSelection,
  range: JangkauanDateRange,
): number {
  if (selection.period === "today") return 180;
  if (selection.period === "last7") return 1000;
  if (selection.period === "last30") return 4200;
  if (selection.period === "thisMonth") return 1800;

  const days = eachJangkauanDate(range.start, range.end).length;
  return Math.max(0, Math.round((days * 1000) / 7));
}

export function buildJangkauanPlatformSnapshot(
  selection: JangkauanFilterSelection,
): JangkauanSnapshotResult {
  const range = resolveJangkauanSelectionRange(selection);
  if (!range) return { status: "empty" };

  const totalVisitors = resolvePlatformVisitorTotal(selection, range);
  if (totalVisitors <= 0) return { status: "empty" };

  const newVisitors = Math.round(totalVisitors * 0.72);
  const returningVisitors = totalVisitors - newVisitors;
  const rangeLabel = `${formatJangkauanRangeLabel(
    range.start,
    range.end,
  )} · WIB`;

  const snapshot: JangkauanPlatformSnapshot = {
    kind: "platform",
    periodLabel: JANGKAUAN_PERIOD_CAPTION[selection.period],
    rangeLabel,
    realtimeActiveUsers: 48,
    realtimeUpdatedAtLabel: "Diperbarui 09 Nov, 10.30 WIB",
    retention: {
      totalVisitors,
      newVisitors,
      returningVisitors,
      newSharePercentage: 72,
      returningSharePercentage: 28,
      engagementRate: 62,
      averageEngagementLabel: "4m 12d",
    },
    demographics: DEMOGRAPHICS,
  };

  return { status: "ready", snapshot };
}

export function buildJangkauanSnapshot(
  module: JangkauanModuleKey,
  selection: JangkauanFilterSelection,
): JangkauanSnapshotResult {
  if (module === "platform") {
    return buildJangkauanPlatformSnapshot(selection);
  }
  return buildJangkauanTestSnapshot(module, selection);
}

export function getJangkauanPeriodLabel(period: JangkauanPeriodKey): string {
  return JANGKAUAN_PERIOD_CAPTION[period];
}

export function formatJangkauanNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}
