import { describe, expect, it } from "vitest";

import {
  buildTkaAnalyticsExportQuery,
  formatTkaDurationMs,
  getTkaSubmissionTypeLabel,
} from "@/utils/tka";

describe("TKA analytics helpers", () => {
  it("builds export query only from active filters", () => {
    expect(buildTkaAnalyticsExportQuery()).toBe("");
    expect(buildTkaAnalyticsExportQuery({ status: "ALL" })).toBe("");
    expect(buildTkaAnalyticsExportQuery({ search: "  Budi  " })).toBe(
      "?search=Budi",
    );
    expect(
      buildTkaAnalyticsExportQuery({
        status: "COMPLETED",
        search: "Andi",
      }),
    ).toBe("?status=COMPLETED&search=Andi");
  });

  it("formats attempt duration from milliseconds", () => {
    expect(formatTkaDurationMs(undefined)).toBe("-");
    expect(formatTkaDurationMs(5_000)).toBe("00:05");
    expect(formatTkaDurationMs(65_000)).toBe("01:05");
    expect(formatTkaDurationMs(-1_000)).toBe("00:00");
  });

  it("maps submission type labels", () => {
    expect(getTkaSubmissionTypeLabel("MANUAL")).toBe("Manual");
    expect(getTkaSubmissionTypeLabel("AUTO_TIMEOUT")).toBe(
      "Otomatis (Waktu Habis)",
    );
    expect(getTkaSubmissionTypeLabel(undefined)).toBe("-");
  });
});
