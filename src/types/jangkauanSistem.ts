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

export type JangkauanPresetPeriodKey = Exclude<JangkauanPeriodKey, "custom">;

export type JangkauanStatus = "ready" | "empty" | "error" | "validation";

export type JangkauanMockScenario = "default" | "empty" | "error";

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
}

export interface JangkauanBreakdownItem {
  label: string;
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

export interface JangkauanSnapshotResult {
  status: "ready" | "empty";
  snapshot?: JangkauanSnapshot;
}
