import { describe, expect, it } from "vitest";
import { GsApiError } from "@/libs/api/getsmart.types";
import type { TKAEditLockSummary } from "@/types/tka";
import {
  isTkaEditLockConflictError,
  parseTkaEditLockSummary,
  resolveTkaEditLockConflictKind,
} from "@/utils/tkaEditLock";

const lockSummary: TKAEditLockSummary = {
  lockedByUserId: "user-1",
  lockedByName: "Ibu Siti Rahma",
  lockedAt: "2026-11-25T07:00:00Z",
  expiresAt: "2026-11-25T07:02:00Z",
  remainingSeconds: 95,
  isMine: false,
};

describe("TKA edit lock helpers", () => {
  it("parses a valid lock summary and rejects malformed data", () => {
    expect(parseTkaEditLockSummary(lockSummary)).toEqual(lockSummary);
    expect(parseTkaEditLockSummary(null)).toBeUndefined();
    expect(parseTkaEditLockSummary({ isMine: false })).toBeUndefined();
    expect(parseTkaEditLockSummary("not-an-object")).toBeUndefined();
  });

  it("detects edit-lock 409 errors but not attempt-lock conflicts", () => {
    expect(
      isTkaEditLockConflictError(
        new GsApiError(
          "TKA sedang diedit oleh Ibu Siti Rahma.",
          409,
          undefined,
          lockSummary,
        ),
      ),
    ).toBe(true);
    expect(
      isTkaEditLockConflictError(
        new GsApiError(
          "Soal dan durasi TKA tidak dapat diubah karena sudah ada siswa yang mengerjakan",
          409,
        ),
      ),
    ).toBe(false);
    expect(
      isTkaEditLockConflictError(
        new GsApiError("Kode akses TKA sudah digunakan oleh tes lain", 409),
      ),
    ).toBe(false);
    expect(
      isTkaEditLockConflictError(
        new GsApiError("TKA sedang diedit oleh rekan guru.", 400),
      ),
    ).toBe(false);
  });

  it("classifies locked, own-session, and stale conflicts", () => {
    expect(
      resolveTkaEditLockConflictKind(
        "TKA sedang diedit oleh Ibu Siti Rahma.",
        lockSummary,
      ),
    ).toBe("locked");
    expect(
      resolveTkaEditLockConflictKind(
        "TKA sedang Anda edit di tab atau perangkat lain.",
        { ...lockSummary, isMine: true },
      ),
    ).toBe("mine");
    expect(
      resolveTkaEditLockConflictKind(
        "Sesi edit pada tab ini sudah digantikan oleh tab lain. Muat ulang halaman sebelum menyimpan.",
      ),
    ).toBe("stale");
    expect(
      resolveTkaEditLockConflictKind(
        "TKA telah diperbarui oleh pengguna lain. Muat ulang halaman untuk melihat perubahan terbaru sebelum menyimpan.",
      ),
    ).toBe("stale");
  });
});
