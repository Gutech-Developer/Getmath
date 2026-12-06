import { JANGKAUAN_SHORT_MONTHS } from "@/constant/jangkauanSistem";
import type {
  JangkauanBreakdownItem,
  JangkauanCustomRangeErrors,
  JangkauanFilterSelection,
  JangkauanPeriodKey,
  JangkauanPlatformSnapshot,
  JangkauanTestModuleKey,
  JangkauanTestSnapshot,
  SystemReachDemographicItem,
  SystemReachMenu,
  SystemReachMenuResponse,
  SystemReachPlatformResponse,
  SystemReachPreset,
  SystemReachQueryParams,
} from "@/types/jangkauanSistem";

const DAY_MS = 86_400_000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 366;

const SYSTEM_REACH_PRESET_BY_PERIOD: Record<JangkauanPeriodKey, SystemReachPreset> = {
  today: "TODAY",
  last7: "LAST_7_DAYS",
  last30: "LAST_30_DAYS",
  thisMonth: "THIS_MONTH",
  custom: "CUSTOM",
};

const MODULE_BY_SYSTEM_REACH_MENU: Record<
  SystemReachMenu,
  JangkauanTestModuleKey
> = {
  tka: "tka",
  remedial: "remedial",
  diagnostic: "diagnostik",
};

const numberFormatter = new Intl.NumberFormat("id-ID");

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

export function formatJangkauanNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return numberFormatter.format(value);
}

export function formatJangkauanDuration(seconds: number): string {
  const total =
    Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds) : 0;
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return minutes > 0 ? `${minutes}m ${remainder}d` : `${remainder}d`;
}

export function formatJangkauanUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Diperbarui — WIB";

  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  const day = String(wib.getUTCDate()).padStart(2, "0");
  const month = JANGKAUAN_SHORT_MONTHS[wib.getUTCMonth()];
  const hour = String(wib.getUTCHours()).padStart(2, "0");
  const minute = String(wib.getUTCMinutes()).padStart(2, "0");

  return `Diperbarui ${day} ${month}, ${hour}.${minute} WIB`;
}

export function validateJangkauanCustomRange(
  range: { start: string; end: string },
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

  if (startDate && endDate) {
    if (startDate > endDate) {
      errors.start = "Harus ≥ Tanggal Selesai.";
      errors.end = "Perbaiki urutan tanggal.";
      errors.order = "Tanggal Mulai tidak boleh melewati Tanggal Selesai.";
    } else {
      const days = Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS) + 1;
      if (days > MAX_RANGE_DAYS) {
        errors.range = "Rentang tanggal maksimal 366 hari.";
      }
    }
  }

  return { errors, isValid: Object.keys(errors).length === 0 };
}

export function toSystemReachQueryParams(
  selection: JangkauanFilterSelection,
): SystemReachQueryParams {
  const preset = SYSTEM_REACH_PRESET_BY_PERIOD[selection.period];

  if (selection.period === "custom" && selection.customRange) {
    return {
      preset,
      startDate: selection.customRange.start,
      endDate: selection.customRange.end,
    };
  }

  return { preset };
}

export function buildSystemReachQueryString(
  params: SystemReachQueryParams,
): string {
  const query = new URLSearchParams();
  if (params.preset) query.set("preset", params.preset);
  if (params.startDate) query.set("startDate", params.startDate);
  if (params.endDate) query.set("endDate", params.endDate);
  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
}

function mapDemographicItems(
  items: SystemReachDemographicItem[],
): JangkauanBreakdownItem[] {
  return items.map(({ label, count, percentage }) => ({
    label,
    count,
    percentage,
  }));
}

export function mapSystemReachPlatformResponseToSnapshot(
  data: SystemReachPlatformResponse,
): JangkauanPlatformSnapshot {
  return {
    kind: "platform",
    periodLabel: data.period.label,
    rangeLabel: data.period.label,
    realtimeActiveUsers: data.realtime.activeUsers,
    realtimeUpdatedAtLabel: formatJangkauanUpdatedAt(data.realtime.updatedAt),
    retention: {
      totalVisitors: data.retention.totalUsers,
      newVisitors: data.retention.newUsers,
      returningVisitors: data.retention.returningUsers,
      newSharePercentage: data.retention.newUsersPercentage,
      returningSharePercentage: data.retention.returningUsersPercentage,
      engagementRate: data.retention.engagementRate,
      averageEngagementLabel: formatJangkauanDuration(
        data.retention.averageEngagementTimeSeconds,
      ),
    },
    demographics: {
      city: mapDemographicItems(data.demographics.cities),
      gender: mapDemographicItems(data.demographics.genders),
      age: mapDemographicItems(data.demographics.ageBrackets),
      language: mapDemographicItems(data.demographics.languages),
    },
  };
}

export function mapSystemReachMenuResponseToSnapshot(
  data: SystemReachMenuResponse,
): JangkauanTestSnapshot {
  return {
    kind: "test",
    module: MODULE_BY_SYSTEM_REACH_MENU[data.menu],
    periodLabel: data.period.label,
    rangeLabel: data.period.label,
    totalStudents: data.totalStudents,
    daily: data.dailyBreakdown,
  };
}
