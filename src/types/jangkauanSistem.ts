export type JangkauanModuleKey =
  | "platform"
  | "tka"
  | "remedial"
  | "diagnostik";

export type JangkauanTestModuleKey = Exclude<JangkauanModuleKey, "platform">;

export type JangkauanPeriodKey =
  | "today"
  | "last7"
  | "last30"
  | "thisMonth"
  | "custom";

export type JangkauanStatus =
  | "loading"
  | "ready"
  | "empty"
  | "error"
  | "validation";

export interface JangkauanModuleMeta {
  key: JangkauanModuleKey;
  tabLabel: string;
  title: string;
  breadcrumb: string;
  completionLabel: string;
}

export interface JangkauanPeriodPreset {
  key: JangkauanPeriodKey;
  label: string;
}

export interface JangkauanDateRange {
  start: string;
  end: string;
}

export interface JangkauanFilterSelection {
  period: JangkauanPeriodKey;
  customRange?: JangkauanDateRange;
}

export interface JangkauanCustomRangeErrors {
  start?: string;
  end?: string;
  order?: string;
  range?: string;
}

// ── Kontrak API System Reach (GS-008) ────────────────────────────────────────

export type SystemReachPreset =
  | "TODAY"
  | "LAST_7_DAYS"
  | "LAST_30_DAYS"
  | "THIS_MONTH"
  | "CUSTOM";

export interface SystemReachQueryParams {
  preset?: SystemReachPreset;
  startDate?: string;
  endDate?: string;
}

export interface SystemReachPeriodMeta {
  preset: SystemReachPreset;
  startDate: string;
  endDate: string;
  timezone: "Asia/Jakarta";
  label: string;
}

export interface SystemReachRealtimeStats {
  activeUsers: number;
  windowMinutes: number;
  updatedAt: string;
}

export interface SystemReachRetentionStats {
  totalUsers: number;
  newUsers: number;
  returningUsers: number;
  newUsersPercentage: number;
  returningUsersPercentage: number;
  engagementRate: number;
  averageEngagementTimeSeconds: number;
}

export interface SystemReachDemographicItem {
  label: string;
  count: number;
  percentage: number;
}

export interface SystemReachDemographicsStats {
  cities: SystemReachDemographicItem[];
  genders: SystemReachDemographicItem[];
  ageBrackets: SystemReachDemographicItem[];
  languages: SystemReachDemographicItem[];
}

export interface SystemReachPlatformResponse {
  source: "GA4";
  period: SystemReachPeriodMeta;
  realtime: SystemReachRealtimeStats;
  retention: SystemReachRetentionStats;
  demographics: SystemReachDemographicsStats;
  isAnonymousAggregate: boolean;
}

export type SystemReachMenu = "tka" | "remedial" | "diagnostic";

export interface SystemReachDailyPoint {
  date: string;
  count: number;
}

export interface SystemReachMenuResponse {
  menu: SystemReachMenu;
  menuLabel: "TKA" | "Tes Remedial" | "Tes Diagnostik";
  period: SystemReachPeriodMeta;
  totalStudents: number;
  isEmpty: boolean;
  dailyBreakdown: SystemReachDailyPoint[];
  isAnonymousAggregate: boolean;
}

export type SystemReachEventType =
  | "PLATFORM_VISIT"
  | "MENU_ACCESS_TKA"
  | "MENU_ACCESS_DIAGNOSTIC"
  | "MENU_ACCESS_REMEDIAL";

export interface TrackSystemReachEventResponse {
  accepted: boolean;
  eventType: SystemReachEventType;
}

// ── View model dashboard ─────────────────────────────────────────────────────

export interface JangkauanBreakdownItem {
  label: string;
  count: number;
  percentage: number;
}

export interface JangkauanDemographics {
  city: JangkauanBreakdownItem[];
  gender: JangkauanBreakdownItem[];
  age: JangkauanBreakdownItem[];
  language: JangkauanBreakdownItem[];
}

export interface JangkauanRetention {
  totalVisitors: number;
  newVisitors: number;
  returningVisitors: number;
  newSharePercentage: number;
  returningSharePercentage: number;
  engagementRate: number;
  averageEngagementLabel: string;
}

export interface JangkauanPlatformSnapshot {
  kind: "platform";
  periodLabel: string;
  rangeLabel: string;
  realtimeActiveUsers: number;
  realtimeUpdatedAtLabel: string;
  retention: JangkauanRetention;
  demographics: JangkauanDemographics;
}

export interface JangkauanDailyPoint {
  date: string;
  count: number;
}

export interface JangkauanTestSnapshot {
  kind: "test";
  module: JangkauanTestModuleKey;
  periodLabel: string;
  rangeLabel: string;
  totalStudents: number;
  daily: JangkauanDailyPoint[];
}

export type JangkauanSnapshot =
  | JangkauanPlatformSnapshot
  | JangkauanTestSnapshot;
