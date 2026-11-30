import type { GsApiError } from "@/libs/api/getsmart.types";
import type { TKAEditLockSummary } from "@/types/tka";

export type TkaEditLockConflictKind = "locked" | "mine" | "stale";

export interface TkaEditLockConflictState {
  kind: TkaEditLockConflictKind;
  message: string;
  summary?: TKAEditLockSummary;
}

export function parseTkaEditLockSummary(
  data: unknown,
): TKAEditLockSummary | undefined {
  if (!data || typeof data !== "object") return undefined;
  const candidate = data as Partial<TKAEditLockSummary>;
  if (
    typeof candidate.lockedByUserId !== "string" ||
    typeof candidate.lockedByName !== "string" ||
    typeof candidate.remainingSeconds !== "number" ||
    typeof candidate.isMine !== "boolean"
  ) {
    return undefined;
  }
  return candidate as TKAEditLockSummary;
}

export function resolveTkaEditLockConflictKind(
  message: string,
  summary?: TKAEditLockSummary,
): TkaEditLockConflictKind {
  const lower = message.toLowerCase();
  if (
    lower.includes("digantikan") ||
    lower.includes("diperbarui oleh pengguna lain") ||
    lower.includes("muat ulang")
  ) {
    return "stale";
  }
  return summary?.isMine ? "mine" : "locked";
}

export function isTkaEditLockConflictError(error: GsApiError): boolean {
  if (error.status !== 409) return false;
  if (parseTkaEditLockSummary(error.data)) return true;
  const lower = error.message.toLowerCase();
  return (
    lower.includes("diedit") ||
    lower.includes("kunci edit") ||
    lower.includes("sesi edit") ||
    lower.includes("digantikan") ||
    lower.includes("diperbarui oleh pengguna lain")
  );
}
