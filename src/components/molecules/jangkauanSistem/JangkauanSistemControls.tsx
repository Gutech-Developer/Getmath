"use client";

import { cn } from "@/libs/utils";
import type {
  JangkauanCustomRangeErrors,
  JangkauanDateRange,
  JangkauanModuleKey,
  JangkauanModuleMeta,
  JangkauanPeriodKey,
  JangkauanPeriodPreset,
  JangkauanStatus,
} from "@/types/jangkauanSistem";

interface IJangkauanModuleTabsProps {
  modules: JangkauanModuleMeta[];
  activeModule: JangkauanModuleKey;
  onSelect: (module: JangkauanModuleKey) => void;
  className?: string;
}

export function JangkauanModuleTabs({
  modules,
  activeModule,
  onSelect,
  className,
}: IJangkauanModuleTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Modul jangkauan sistem"
      className={cn(
        "flex gap-1 overflow-x-auto border-b border-[#E5E7EB]",
        className,
      )}
    >
      {modules.map((module) => {
        const isActive = module.key === activeModule;
        return (
          <button
            key={module.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(module.key)}
            className={cn(
              "shrink-0 border-b-2 px-4 py-3 text-sm transition",
              isActive
                ? "border-lottie-teal font-semibold text-lottie-teal"
                : "border-transparent font-medium text-[#6B7280] hover:text-lottie-teal",
            )}
          >
            {module.tabLabel}
          </button>
        );
      })}
    </div>
  );
}

interface IJangkauanStatusBadgeProps {
  status: JangkauanStatus;
  label: string;
  onRetry?: () => void;
}

export function JangkauanStatusBadge({
  status,
  label,
  onRetry,
}: IJangkauanStatusBadgeProps) {
  const tone = {
    loading: "border-[#E5E7EB] bg-white text-[#6B7280]",
    ready: "border-lottie-teal/20 bg-lottie-teal/5 text-lottie-teal",
    empty: "border-grey-stroke bg-white text-[#6B7280]",
    validation: "border-amber-200 bg-amber-50 text-amber-700",
    error: "border-rose-200 bg-rose-50 text-rose-600",
  }[status];
  const dot = {
    loading: "bg-[#9CA3AF] animate-pulse",
    ready: "bg-lottie-teal",
    empty: "bg-[#9CA3AF]",
    validation: "bg-amber-500",
    error: "bg-rose-500",
  }[status];
  const className = cn(
    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium",
    tone,
  );

  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className={cn(className, "transition hover:bg-rose-100")}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
        {label}
      </button>
    );
  }

  return (
    <span className={className} aria-live="polite">
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}

interface IJangkauanPeriodFilterProps {
  periods: JangkauanPeriodPreset[];
  draftPeriod: JangkauanPeriodKey;
  draftCustomRange: JangkauanDateRange;
  errors: JangkauanCustomRangeErrors;
  validationAttempted: boolean;
  contextLabel: string;
  onSelectPeriod: (period: JangkauanPeriodKey) => void;
  onChangeCustomRange: (range: JangkauanDateRange) => void;
  onApply: () => void;
  onReset: () => void;
}

export function JangkauanPeriodFilter({
  periods,
  draftPeriod,
  draftCustomRange,
  errors,
  validationAttempted,
  contextLabel,
  onSelectPeriod,
  onChangeCustomRange,
  onApply,
  onReset,
}: IJangkauanPeriodFilterProps) {
  const isCustom = draftPeriod === "custom";

  return (
    <div className="getmath-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-grey">Periode</span>
        {periods.map((period) => {
          const isActive = period.key === draftPeriod;
          return (
            <button
              key={period.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectPeriod(period.key)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                isActive
                  ? "border-lottie-teal/30 bg-lottie-mint-wash font-semibold text-lottie-teal"
                  : "border-grey-stroke bg-white text-[#6B7280] hover:bg-lottie-teal/5 hover:text-lottie-teal",
              )}
            >
              {period.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          {isCustom ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
              <JangkauanDateField
                id="jangkauan-start"
                label="Tanggal Mulai"
                value={draftCustomRange.start}
                error={validationAttempted ? errors.start : undefined}
                onChange={(value) =>
                  onChangeCustomRange({ ...draftCustomRange, start: value })
                }
              />
              <JangkauanDateField
                id="jangkauan-end"
                label="Tanggal Selesai"
                value={draftCustomRange.end}
                error={validationAttempted ? errors.end : undefined}
                onChange={(value) =>
                  onChangeCustomRange({ ...draftCustomRange, end: value })
                }
              />
              {validationAttempted && errors.order && (
                <p className="text-xs text-rose-600 sm:col-span-2" role="alert">
                  {errors.order}
                </p>
              )}
              {validationAttempted && errors.range && (
                <p className="text-xs text-rose-600 sm:col-span-2" role="alert">
                  {errors.range}
                </p>
              )}
              <p className="text-[11px] text-[#9CA3AF] sm:col-span-2">
                * Wajib diisi · WIB
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#9CA3AF]">{contextLabel}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onApply}
            className="rounded-lg bg-lottie-teal px-4 py-2 text-xs font-semibold text-white transition hover:bg-lottie-teal/90"
          >
            Terapkan
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-lottie-teal/20 bg-white px-4 py-2 text-xs font-semibold text-lottie-teal transition hover:bg-lottie-teal/5"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

interface IJangkauanDateFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

function JangkauanDateField({
  id,
  label,
  value,
  error,
  onChange,
}: IJangkauanDateFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#374151]"
      >
        {label} <span className="text-rose-600">*</span>
      </label>
      <input
        id={id}
        type="date"
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "mt-1.5 h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#111827] outline-none transition",
          error
            ? "border-rose-400 ring-1 ring-rose-300"
            : "border-lottie-teal/20 focus:border-lottie-teal focus:ring-2 focus:ring-lottie-teal/15",
        )}
      />
      {error && (
        <p id={errorId} className="mt-1 text-xs text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
