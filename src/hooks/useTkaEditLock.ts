"use client";

import { useEffect, useRef, useState } from "react";
import { GsApiError } from "@/libs/api";
import {
  useAcquireTkaEditLock,
  useReleaseTkaEditLock,
} from "@/services";
import {
  isTkaEditLockConflictError,
  parseTkaEditLockSummary,
  resolveTkaEditLockConflictKind,
  type TkaEditLockConflictState,
} from "@/utils/tkaEditLock";

const STORAGE_KEY_PREFIX = "tka:edit-lock:";
const IDLE_WARNING_MS = 90_000;

interface UseTkaEditLockOptions {
  testId: string;
  enabled: boolean;
  onIdleReleased: () => void;
  keepaliveReleaseUrl?: string;
}

export function useTkaEditLock({
  testId,
  enabled,
  onIdleReleased,
  keepaliveReleaseUrl,
}: UseTkaEditLockOptions) {
  const storageKey = `${STORAGE_KEY_PREFIX}${testId}`;
  const acquireMutation = useAcquireTkaEditLock(testId);
  const releaseMutation = useReleaseTkaEditLock(testId);

  const [lockToken, setLockToken] = useState<string | undefined>(undefined);
  const [editVersion, setEditVersion] = useState<number | undefined>(undefined);
  const [conflict, setConflict] = useState<TkaEditLockConflictState | null>(
    null,
  );
  const [acquisitionError, setAcquisitionError] = useState<string | null>(null);
  const [isAcquiring, setIsAcquiring] = useState(false);
  const [idleWarningSecondsLeft, setIdleWarningSecondsLeft] = useState<
    number | null
  >(null);
  const [leaseConfig, setLeaseConfig] = useState({
    heartbeatMs: 30_000,
    idleTimeoutMs: 120_000,
  });

  const lockTokenRef = useRef<string | undefined>(undefined);
  const lastActivityRef = useRef(Date.now());
  const releasedRef = useRef(false);
  const heartbeatInFlightRef = useRef(false);
  const initialAcquireRef = useRef<string | null>(null);
  const onIdleReleasedRef = useRef(onIdleReleased);

  useEffect(() => {
    onIdleReleasedRef.current = onIdleReleased;
  }, [onIdleReleased]);

  const clearStoredToken = () => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      return;
    }
  };

  const clearLocalLock = () => {
    releasedRef.current = true;
    lockTokenRef.current = undefined;
    setLockToken(undefined);
    setIdleWarningSecondsLeft(null);
    clearStoredToken();
  };

  const applyAcquireSuccess = (result: {
    lockToken: string;
    editVersion: number;
    heartbeatSeconds: number;
    idleTimeoutSeconds: number;
  }) => {
    releasedRef.current = false;
    lockTokenRef.current = result.lockToken;
    setLockToken(result.lockToken);
    setEditVersion(result.editVersion);
    setLeaseConfig({
      heartbeatMs: Math.max(10, result.heartbeatSeconds) * 1000,
      idleTimeoutMs: Math.max(30, result.idleTimeoutSeconds) * 1000,
    });
    setConflict(null);
    setAcquisitionError(null);
    setIdleWarningSecondsLeft(null);
    lastActivityRef.current = Date.now();
    try {
      sessionStorage.setItem(storageKey, result.lockToken);
    } catch {
      return;
    }
  };

  const handleAcquireError = (error: unknown) => {
    if (error instanceof GsApiError && isTkaEditLockConflictError(error)) {
      const summary = parseTkaEditLockSummary(error.data);
      setConflict({
        kind: resolveTkaEditLockConflictKind(error.message, summary),
        message: error.message,
        summary,
      });
      setAcquisitionError(null);
      clearLocalLock();
      return;
    }
    setAcquisitionError(
      error instanceof Error
        ? error.message
        : "Gagal memperoleh kunci edit TKA.",
    );
  };

  const performAcquire = async (options?: { forceTakeover?: boolean }) => {
    if (!enabled || !testId) return;
    setIsAcquiring(true);
    setAcquisitionError(null);
    try {
      let existingToken = lockTokenRef.current;
      if (!existingToken && !options?.forceTakeover) {
        try {
          existingToken = sessionStorage.getItem(storageKey) ?? undefined;
        } catch {
          existingToken = undefined;
        }
      }
      const result = await acquireMutation.mutateAsync({
        lockToken: options?.forceTakeover ? undefined : existingToken,
        forceTakeover: Boolean(options?.forceTakeover),
      });
      applyAcquireSuccess(result);
    } catch (error) {
      handleAcquireError(error);
    } finally {
      setIsAcquiring(false);
    }
  };

  useEffect(() => {
    if (!enabled || !testId) return;
    if (initialAcquireRef.current === testId) return;
    initialAcquireRef.current = testId;
    void performAcquire();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, testId]);

  useEffect(() => {
    if (!enabled || !lockToken) return;
    const bumpActivity = () => {
      lastActivityRef.current = Date.now();
      setIdleWarningSecondsLeft((current) => (current === null ? current : null));
    };
    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "input",
      "scroll",
    ];
    events.forEach((eventName) =>
      window.addEventListener(eventName, bumpActivity, { passive: true }),
    );
    return () => {
      events.forEach((eventName) =>
        window.removeEventListener(eventName, bumpActivity),
      );
    };
  }, [enabled, lockToken]);

  useEffect(() => {
    if (!enabled || !lockToken) return;
    const timer = window.setInterval(() => {
      const token = lockTokenRef.current;
      if (!token || releasedRef.current || heartbeatInFlightRef.current) return;
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= leaseConfig.idleTimeoutMs) return;
      heartbeatInFlightRef.current = true;
      acquireMutation
        .mutateAsync({ lockToken: token })
        .then((result) => {
          if (lockTokenRef.current === token) {
            setEditVersion(result.editVersion);
          }
        })
        .catch((error) => {
          if (error instanceof GsApiError && isTkaEditLockConflictError(error)) {
            const summary = parseTkaEditLockSummary(error.data);
            setConflict({
              kind: resolveTkaEditLockConflictKind(error.message, summary),
              message: error.message,
              summary,
            });
            clearLocalLock();
          }
        })
        .finally(() => {
          heartbeatInFlightRef.current = false;
        });
    }, leaseConfig.heartbeatMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, lockToken, leaseConfig.heartbeatMs, leaseConfig.idleTimeoutMs]);

  const releaseNow = async (options?: { force?: boolean }) => {
    const token = lockTokenRef.current;
    if (!options?.force && (!token || releasedRef.current)) return;
    clearLocalLock();
    try {
      await releaseMutation.mutateAsync({
        lockToken: options?.force ? undefined : token,
        force: options?.force,
      });
    } catch {
      return;
    }
  };

  useEffect(() => {
    if (!enabled || !lockToken) return;
    const timer = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= leaseConfig.idleTimeoutMs) {
        window.clearInterval(timer);
        void releaseNow().finally(() => onIdleReleasedRef.current());
        return;
      }
      if (idleMs >= IDLE_WARNING_MS) {
        setIdleWarningSecondsLeft(
          Math.max(1, Math.ceil((leaseConfig.idleTimeoutMs - idleMs) / 1000)),
        );
      }
    }, 1_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, lockToken, leaseConfig.idleTimeoutMs]);

  useEffect(() => {
    if (!enabled || !testId) return;
    const handlePageHide = () => {
      const token = lockTokenRef.current;
      if (!token || releasedRef.current || !keepaliveReleaseUrl) return;
      const url = new URL(keepaliveReleaseUrl, window.location.origin);
      url.searchParams.set("lockToken", token);
      void fetch(url.toString(), {
        method: "DELETE",
        keepalive: true,
        credentials: "same-origin",
        headers: { "X-TKA-Lock-Token": token },
      }).catch(() => undefined);
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      if (lockTokenRef.current && !releasedRef.current) {
        void releaseNow();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, testId, keepaliveReleaseUrl]);

  const markReleasedAfterSave = () => {
    clearLocalLock();
    setEditVersion(undefined);
  };

  const reportLockConflict = (error: unknown) => {
    if (!(error instanceof GsApiError) || !isTkaEditLockConflictError(error)) {
      return false;
    }
    const summary = parseTkaEditLockSummary(error.data);
    setConflict({
      kind: resolveTkaEditLockConflictKind(error.message, summary),
      message: error.message,
      summary,
    });
    const token = lockTokenRef.current;
    clearLocalLock();
    if (token) {
      void releaseMutation
        .mutateAsync({ lockToken: token })
        .catch(() => undefined);
    }
    return true;
  };

  const adminForceUnlockAndAcquire = async () => {
    setIsAcquiring(true);
    setAcquisitionError(null);
    try {
      await releaseMutation.mutateAsync({ force: true });
    } catch (error) {
      setIsAcquiring(false);
      throw error;
    }
    releasedRef.current = true;
    lockTokenRef.current = undefined;
    setLockToken(undefined);
    clearStoredToken();
    await performAcquire();
  };

  return {
    lockToken,
    editVersion,
    conflict,
    acquisitionError,
    isAcquiring,
    isReady: Boolean(lockToken),
    idleWarningSecondsLeft,
    continueEditing: () => {
      lastActivityRef.current = Date.now();
      setIdleWarningSecondsLeft(null);
    },
    retryAcquire: () => performAcquire(),
    takeoverMyLock: () => performAcquire({ forceTakeover: true }),
    adminForceUnlockAndAcquire,
    releaseNow,
    markReleasedAfterSave,
    syncEditVersion: (nextVersion: number) => setEditVersion(nextVersion),
    reportLockConflict,
  };
}
