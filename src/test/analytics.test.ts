import { describe, expect, it } from "vitest";

import {
  ANALYTICS_VISIT_STORAGE_KEY,
  claimAnalyticsVisitOnce,
  suppressAnalyticsVisit,
} from "@/libs/analytics";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

describe("analytics session guard", () => {
  it("claims PLATFORM_VISIT only once per browser session", () => {
    const storage = createMemoryStorage();

    expect(claimAnalyticsVisitOnce(storage)).toBe(true);
    expect(claimAnalyticsVisitOnce(storage)).toBe(false);
    expect(storage.getItem(ANALYTICS_VISIT_STORAGE_KEY)).toBe("1");
  });

  it("suppresses PLATFORM_VISIT after a fresh login", () => {
    const storage = createMemoryStorage();

    suppressAnalyticsVisit(storage);

    expect(claimAnalyticsVisitOnce(storage)).toBe(false);
  });
});
