"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/molecules/Modal";
import type { TkaEditLockConflictState } from "@/utils/tkaEditLock";

function formatRemaining(seconds: number) {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return minutes > 0 ? `${minutes} menit ${rest} detik` : `${rest} detik`;
}

export default function TkaLockConflictModal({
  isOpen,
  conflict,
  isAdmin,
  isWorking,
  onClose,
  onRetry,
  onTakeover,
  onForceUnlock,
  onReload,
}: {
  isOpen: boolean;
  conflict: TkaEditLockConflictState | null;
  isAdmin: boolean;
  isWorking: boolean;
  onClose: () => void;
  onRetry: () => void;
  onTakeover: () => void;
  onForceUnlock: () => void;
  onReload: () => void;
}) {
  const [remainingSeconds, setRemainingSeconds] = useState(
    conflict?.summary?.remainingSeconds ?? 0,
  );

  useEffect(() => {
    setRemainingSeconds(conflict?.summary?.remainingSeconds ?? 0);
    if (!isOpen || !conflict?.summary) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((current) => Math.max(0, current - 1));
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [conflict, isOpen]);

  if (!conflict) return null;

  const title =
    conflict.kind === "mine"
      ? "Sesi Edit Lain Aktif"
      : conflict.kind === "stale"
        ? "Sesi Edit Tidak Valid"
        : "TKA Sedang Diedit";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="space-y-3 text-sm text-[#4B5563]">
        <p>{conflict.message}</p>
        {conflict.summary && (
          <div className="rounded-2xl bg-[#F8FAFC] px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-[#94A3B8]">
              Pengedit aktif
            </p>
            <p className="mt-1 font-semibold text-[#111827]">
              {conflict.summary.lockedByName}
            </p>
            {conflict.kind !== "stale" && remainingSeconds > 0 && (
              <p className="mt-1 text-xs text-[#64748B]">
                Perkiraan sisa sesi: {formatRemaining(remainingSeconds)}
              </p>
            )}
          </div>
        )}
        {isAdmin && conflict.kind === "locked" && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Sebagai Admin, Anda dapat memaksa pelepasan kunci edit ini.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#6B7280]"
        >
          Kembali ke Daftar TKA
        </button>

        {conflict.kind === "locked" && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isWorking}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isWorking ? "Memeriksa..." : "Coba Lagi"}
          </button>
        )}

        {conflict.kind === "mine" && (
          <button
            type="button"
            onClick={onTakeover}
            disabled={isWorking}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isWorking ? "Mengambil alih..." : "Ambil Alih Sesi Edit"}
          </button>
        )}

        {conflict.kind === "stale" && (
          <button
            type="button"
            onClick={onReload}
            disabled={isWorking}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Muat Ulang Data Terbaru
          </button>
        )}

        {isAdmin && conflict.kind === "locked" && (
          <button
            type="button"
            onClick={onForceUnlock}
            disabled={isWorking}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isWorking ? "Memproses..." : "Paksa Buka Kunci"}
          </button>
        )}
      </div>
    </Modal>
  );
}
