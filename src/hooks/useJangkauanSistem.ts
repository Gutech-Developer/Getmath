"use client";

import { useMemo, useState } from "react";
import {
  JANGKAUAN_DEFAULT_PERIOD,
  JANGKAUAN_PERIOD_PRESETS,
} from "@/constant/jangkauanSistem";
import { GsApiError } from "@/libs/api/getsmart.types";
import {
  mapSystemReachMenuResponseToSnapshot,
  mapSystemReachPlatformResponseToSnapshot,
  toSystemReachQueryParams,
  validateJangkauanCustomRange,
} from "@/libs/jangkauanSistem";
import {
  useGsSystemReachMenu,
  useGsSystemReachPlatform,
} from "@/services/hooks/useGsSystemReach";
import type {
  JangkauanCustomRangeErrors,
  JangkauanDateRange,
  JangkauanFilterSelection,
  JangkauanModuleKey,
  JangkauanPeriodKey,
  JangkauanSnapshot,
  JangkauanStatus,
  JangkauanTestModuleKey,
  SystemReachMenu,
} from "@/types/jangkauanSistem";

const EMPTY_CUSTOM_RANGE: JangkauanDateRange = { start: "", end: "" };

const MENU_BY_MODULE: Record<JangkauanTestModuleKey, SystemReachMenu> = {
  tka: "tka",
  remedial: "remedial",
  diagnostik: "diagnostic",
};

function resolveErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Gagal memuat data jangkauan sistem.";
}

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
  isLoading: boolean;
  snapshot?: JangkauanSnapshot;
  appliedRangeLabel: string;
  errorMessage?: string;
  validationMessage?: string;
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

  const appliedParams = useMemo(
    () => toSystemReachQueryParams(appliedSelection),
    [appliedSelection],
  );

  const platformQuery = useGsSystemReachPlatform(
    appliedParams,
    activeModule === "platform",
  );
  const activeMenu =
    activeModule === "platform" ? null : MENU_BY_MODULE[activeModule];
  const menuQuery = useGsSystemReachMenu(
    activeMenu ?? "tka",
    appliedParams,
    activeMenu !== null,
  );

  const activeError =
    activeModule === "platform" ? platformQuery.error : menuQuery.error;
  const isFetching =
    activeModule === "platform"
      ? platformQuery.isFetching
      : menuQuery.isFetching;
  const isError =
    activeModule === "platform" ? platformQuery.isError : menuQuery.isError;

  const hasValidationErrors = Object.keys(errors).length > 0;
  const isValidationState =
    validationAttempted &&
    draftPeriod === "custom" &&
    (hasValidationErrors || appliedSelection.period !== "custom");
  const isServerValidationError =
    activeError instanceof GsApiError && activeError.status === 400;

  let status: JangkauanStatus;
  if (isValidationState || isServerValidationError) {
    status = "validation";
  } else if (isFetching) {
    status = "loading";
  } else if (isError) {
    status = "error";
  } else if (
    (activeModule === "platform" && !platformQuery.data) ||
    (activeModule !== "platform" && !menuQuery.data)
  ) {
    status = "loading";
  } else if (activeModule !== "platform" && menuQuery.data?.isEmpty) {
    status = "empty";
  } else {
    status = "ready";
  }

  const isLoading = status === "loading";

  const snapshot = useMemo<JangkauanSnapshot | undefined>(() => {
    if (activeModule === "platform") {
      return platformQuery.data
        ? mapSystemReachPlatformResponseToSnapshot(platformQuery.data)
        : undefined;
    }
    return menuQuery.data && !menuQuery.data.isEmpty
      ? mapSystemReachMenuResponseToSnapshot(menuQuery.data)
      : undefined;
  }, [activeModule, menuQuery.data, platformQuery.data]);

  const serverPeriodLabel =
    activeModule === "platform"
      ? platformQuery.data?.period.label
      : menuQuery.data?.period.label;
  const appliedRangeLabel =
    serverPeriodLabel ?? (isLoading ? "Memuat periode..." : "-");

  const errorMessage =
    status === "error" ? resolveErrorMessage(activeError) : undefined;
  const validationMessage = isServerValidationError
    ? resolveErrorMessage(activeError)
    : undefined;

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
  };

  const retry = () => {
    if (activeModule === "platform") {
      void platformQuery.refetch();
      return;
    }
    void menuQuery.refetch();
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
    isLoading,
    snapshot,
    appliedRangeLabel,
    errorMessage,
    validationMessage,
    retry,
  };
}
