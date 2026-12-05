"use client";

import { useMemo, useState } from "react";
import {
  JANGKAUAN_DEFAULT_PERIOD,
  JANGKAUAN_PERIOD_PRESETS,
} from "@/constant/jangkauanSistem";
import {
  buildJangkauanSnapshot,
  formatJangkauanRangeLabel,
  resolveJangkauanSelectionRange,
  validateJangkauanCustomRange,
} from "@/mocks/jangkauanSistem";
import type {
  JangkauanCustomRangeErrors,
  JangkauanDateRange,
  JangkauanFilterSelection,
  JangkauanMockScenario,
  JangkauanModuleKey,
  JangkauanPeriodKey,
  JangkauanSnapshot,
  JangkauanStatus,
} from "@/types/jangkauanSistem";

const EMPTY_CUSTOM_RANGE: JangkauanDateRange = { start: "", end: "" };

export interface IUseJangkauanSistemResult {
  activeModule: JangkauanModuleKey;
  selectModule: (module: JangkauanModuleKey) => void;
  periods: typeof JANGKAUAN_PERIOD_PRESETS;
  draftPeriod: JangkauanPeriodKey;
  selectPeriod: (period: JangkauanPeriodKey) => void;
  draftCustomRange: JangkauanDateRange;
  updateCustomRange: (range: JangkauanDateRange) => void;
  applyFilters: () => void;
  resetFilters: () => void;
  errors: JangkauanCustomRangeErrors;
  validationAttempted: boolean;
  status: JangkauanStatus;
  snapshot?: JangkauanSnapshot;
  appliedRange: JangkauanDateRange | null;
  appliedRangeLabel: string;
  appliedPeriod: JangkauanPeriodKey;
  scenario: JangkauanMockScenario;
  setScenario: (scenario: JangkauanMockScenario) => void;
  retry: () => void;
}

export function useJangkauanSistem(): IUseJangkauanSistemResult {
  const [activeModule, setActiveModule] =
    useState<JangkauanModuleKey>("platform");
  const [draftPeriod, setDraftPeriod] =
    useState<JangkauanPeriodKey>(JANGKAUAN_DEFAULT_PERIOD);
  const [draftCustomRange, setDraftCustomRange] =
    useState<JangkauanDateRange>(EMPTY_CUSTOM_RANGE);
  const [appliedSelection, setAppliedSelection] =
    useState<JangkauanFilterSelection>({
      period: JANGKAUAN_DEFAULT_PERIOD,
    });
  const [errors, setErrors] = useState<JangkauanCustomRangeErrors>({});
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [scenario, setScenario] =
    useState<JangkauanMockScenario>("default");
  const [retryToken, setRetryToken] = useState(0);

  const appliedRange = useMemo(
    () => resolveJangkauanSelectionRange(appliedSelection),
    [appliedSelection],
  );

  const hasValidationErrors = Object.keys(errors).length > 0;
  const isValidationState =
    validationAttempted &&
    draftPeriod === "custom" &&
    (hasValidationErrors || appliedSelection.period !== "custom");

  const snapshotResult = useMemo(() => {
    if (scenario === "error" || isValidationState) {
      return { snapshot: undefined, status: "empty" as const };
    }
    if (scenario === "empty") {
      return { snapshot: undefined, status: "empty" as const };
    }
    return buildJangkauanSnapshot(activeModule, appliedSelection);
  }, [
    activeModule,
    appliedSelection,
    isValidationState,
    retryToken,
    scenario,
  ]);

  const status: JangkauanStatus =
    scenario === "error"
      ? "error"
      : isValidationState
        ? "validation"
        : snapshotResult.status;

  const appliedRangeLabel = appliedRange
    ? `${formatJangkauanRangeLabel(appliedRange.start, appliedRange.end)} · WIB`
    : "-";

  const selectModule = (module: JangkauanModuleKey) => {
    setActiveModule(module);
  };

  const selectPeriod = (period: JangkauanPeriodKey) => {
    setDraftPeriod(period);
    setErrors({});
    setValidationAttempted(false);

    if (period !== "custom") {
      setAppliedSelection({ period });
    }
  };

  const updateCustomRange = (range: JangkauanDateRange) => {
    setDraftCustomRange(range);
    if (validationAttempted) {
      setErrors(validateJangkauanCustomRange(range).errors);
    }
  };

  const applyFilters = () => {
    if (draftPeriod !== "custom") {
      setAppliedSelection({ period: draftPeriod });
      setErrors({});
      setValidationAttempted(false);
      return;
    }

    const validation = validateJangkauanCustomRange(draftCustomRange);
    setValidationAttempted(true);
    setErrors(validation.errors);

    if (validation.isValid) {
      setAppliedSelection({
        period: "custom",
        customRange: draftCustomRange,
      });
      setValidationAttempted(false);
    }
  };

  const resetFilters = () => {
    setDraftPeriod(JANGKAUAN_DEFAULT_PERIOD);
    setDraftCustomRange(EMPTY_CUSTOM_RANGE);
    setAppliedSelection({ period: JANGKAUAN_DEFAULT_PERIOD });
    setErrors({});
    setValidationAttempted(false);
    setScenario("default");
  };

  const retry = () => {
    setScenario("default");
    setRetryToken((current) => current + 1);
  };

  return {
    activeModule,
    selectModule,
    periods: JANGKAUAN_PERIOD_PRESETS,
    draftPeriod,
    selectPeriod,
    draftCustomRange,
    updateCustomRange,
    applyFilters,
    resetFilters,
    errors,
    validationAttempted,
    status,
    snapshot: snapshotResult.snapshot,
    appliedRange,
    appliedRangeLabel,
    appliedPeriod: appliedSelection.period,
    scenario,
    setScenario,
    retry,
  };
}
