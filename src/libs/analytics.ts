export const ANALYTICS_VISIT_STORAGE_KEY = "gs_ga4_visit_sent";

type AnalyticsStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * Klaim event PLATFORM_VISIT sekali per sesi browser.
 * Mengembalikan true jika event perlu dikirim.
 */
export function claimAnalyticsVisitOnce(storage: AnalyticsStorage): boolean {
  try {
    if (storage.getItem(ANALYTICS_VISIT_STORAGE_KEY)) return false;
    storage.setItem(ANALYTICS_VISIT_STORAGE_KEY, "1");
    return true;
  } catch {
    return true;
  }
}

/**
 * Tandai sesi sudah tercatat agar tracker tidak mengirim PLATFORM_VISIT duplikat
 * setelah login (backend sudah mengirim event yang sama).
 */
export function suppressAnalyticsVisit(storage: AnalyticsStorage): void {
  try {
    storage.setItem(ANALYTICS_VISIT_STORAGE_KEY, "1");
  } catch {
    // Storage tidak tersedia: tidak ada yang perlu dilakukan.
  }
}
