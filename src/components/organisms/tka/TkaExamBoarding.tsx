"use client";

import { useEffect, useRef, useState } from "react";
import CheckCircleIcon from "@/components/atoms/icons/CheckCircleIcon";
import ClipboardIcon from "@/components/atoms/icons/ClipboardIcon";
import ClockIcon from "@/components/atoms/icons/ClockIcon";
import ShieldIcon from "@/components/atoms/icons/ShieldIcon";
import VideoIcon from "@/components/atoms/icons/VideoIcon";
import { AlertBanner } from "@/components/molecules/AlertBanner";
import { GsApiError } from "@/libs/api";
import { isEmotionSupported } from "@/libs/emotion";
import { showToast } from "@/libs/toast";
import { useStartOrResumeTka, useStudentTkaList } from "@/services";
import type { CameraPermissionState } from "@/types/classDiagnosis";
import type {
  TKAStudentListItem,
  TKAStudentSessionResponse,
} from "@/types/tka";
import { formatTkaDateTime, isTkaDeviceBlockedMessage } from "@/utils/tka";
import { enterFullscreen, exitFullscreen } from "@/utils/fullscreen";

type Step = "code" | "briefing";

const TKA_RULES = [
  "Kerjakan TKA secara mandiri dan jangan berpindah tab selama ujian berlangsung.",
  "Gunakan laptop atau desktop. TKA tidak tersedia di ponsel dan tablet.",
  "Kamera wajib aktif selama ujian untuk analisis emosi di browser.",
  "Video tidak direkam dan tidak dikirim ke server.",
  "Pastikan koneksi internet stabil dan perangkat terhubung ke daya.",
  "Jawaban tersimpan otomatis. Kumpulkan sebelum waktu habis.",
];

function TestSummary({
  test,
  fallbackTitle,
}: {
  test?: TKAStudentListItem;
  fallbackTitle?: string;
}) {
  return (
    <div className="getmath-card flex flex-wrap items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF]">
          TKA
        </p>
        <h2 className="mt-1 text-lg font-semibold text-[#111827]">
          {test?.title ?? fallbackTitle ?? "Tes Kemampuan Akademik"}
        </h2>
        <p className="mt-1 text-sm text-[#6B7280]">
          {test?.schoolName ?? "Sekolahmu"} · {test?.schoolYear ?? "-"}
        </p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          {test?.startAt && test?.endAt
            ? `${formatTkaDateTime(test.startAt)} - ${formatTkaDateTime(test.endAt)}`
            : "Jadwal menyusul"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#4B5563]">
          <ClipboardIcon className="h-3.5 w-3.5" />
          {test?.totalQuestions ?? 0} soal
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#4B5563]">
          <ClockIcon className="h-3.5 w-3.5" />
          {test?.durationMinutes ?? 0} menit
        </span>
        <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#4B5563]">
          Total 100
        </span>
        <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#4B5563]">
          {test?.pointsPerQuestion ?? 0} poin/soal
        </span>
      </div>
    </div>
  );
}

export default function TkaExamBoarding({
  testId,
  isMobile,
  onStarted,
}: {
  testId: string;
  isMobile: boolean;
  onStarted: (session: TKAStudentSessionResponse) => void;
}) {
  const [step, setStep] = useState<Step>("code");
  const [accessCode, setAccessCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [cameraState, setCameraState] = useState<CameraPermissionState>("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [serverDeviceBlocked, setServerDeviceBlocked] = useState(false);
  const [pendingSession, setPendingSession] =
    useState<TKAStudentSessionResponse | null>(null);
  const startingRef = useRef(false);
  const cameraStartingRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const previewRef = useRef<HTMLVideoElement | null>(null);

  const startMutation = useStartOrResumeTka(testId);
  const { data: listData } = useStudentTkaList({ page: 1, limit: 100 });
  const test = listData?.tests.find((item) => item.id === testId);

  const stopCameraStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (previewRef.current) {
      previewRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    if (streamRef.current?.active) {
      setCameraState("granted");
      return true;
    }
    if (cameraStartingRef.current) return false;
    cameraStartingRef.current = true;
    if (!isEmotionSupported()) {
      cameraStartingRef.current = false;
      setCameraState("denied");
      setCameraError(
        "Browser ini belum mendukung deteksi emosi. Gunakan Chrome/Edge/Firefox versi terbaru.",
      );
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraStartingRef.current = false;
      setCameraState("denied");
      setCameraError("Browser ini belum mendukung akses kamera.");
      return false;
    }

    setCameraState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
      stopCameraStream();
      streamRef.current = stream;
      setCameraState("granted");
      return true;
    } catch {
      setCameraState("denied");
      setCameraError(
        "Akses kamera ditolak. Izinkan akses kamera di browser lalu coba lagi.",
      );
      return false;
    } finally {
      cameraStartingRef.current = false;
    }
  };

  useEffect(() => {
    if (step !== "briefing") return;
    let cancelled = false;
    const boot = async () => {
      await startCamera();
      if (cancelled) {
        stopCameraStream();
      }
    };
    void boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    if (previewRef.current && streamRef.current) {
      previewRef.current.srcObject = streamRef.current;
    }
  }, [cameraState, step]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const handleCodeContinue = () => {
    if (startingRef.current) return;
    setStartError(null);
    setCodeError(null);
    if (!accessCode.trim()) {
      setCodeError("Kode akses wajib diisi.");
      return;
    }

    startingRef.current = true;
    startMutation.mutate(
      {
        accessCode: accessCode.trim(),
        cameraConsent: true,
        deviceInfo: navigator.userAgent,
      },
      {
        onSuccess: (session) => {
          startingRef.current = false;
          setPendingSession(session);
          setStep("briefing");
        },
        onError: (error) => {
          startingRef.current = false;
          if (
            error instanceof GsApiError &&
            error.status === 403 &&
            isTkaDeviceBlockedMessage(error.message)
          ) {
            setServerDeviceBlocked(true);
            return;
          }
          if (error instanceof GsApiError && error.status === 409) {
            window.location.href = `/student/tka/${testId}/result`;
            return;
          }
          if (
            error instanceof GsApiError &&
            error.status === 403 &&
            error.message.toLowerCase().includes("kode")
          ) {
            setCodeError(error.message);
            return;
          }
          setStartError(error.message);
        },
      },
    );
  };

  const handleStart = async () => {
    if (startingRef.current) return;
    setStartError(null);
    if (!consent) {
      setStartError(
        "Setujui penggunaan kamera untuk analisis emosi sebelum memulai TKA.",
      );
      return;
    }
    if (!pendingSession) {
      setStartError(
        "Sesi TKA belum siap. Verifikasi ulang kode akses Anda.",
      );
      return;
    }

    startingRef.current = true;
    void enterFullscreen().catch(() => {});
    const cameraReady = await startCamera();
    if (!cameraReady) {
      startingRef.current = false;
      void exitFullscreen().catch(() => {});
      return;
    }

    stopCameraStream();
    showToast.success("Sesi TKA siap");
    onStarted(pendingSession);
  };

  if (isMobile || serverDeviceBlocked) {
    return (
      <section className="flex w-full flex-col gap-4 py-2">
        <header>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
            TKA / Pengerjaan perangkat
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#111827]">
            Gunakan laptop atau desktop
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Status pengguna: Anda terdeteksi dari perangkat yang tidak
            didukung.
          </p>
        </header>

        <TestSummary test={test} fallbackTitle="TKA Matematika - Kelas IX" />

        <div className="getmath-card p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50">
            <ShieldIcon className="h-8 w-8 text-rose-600" />
          </div>
          <span className="mt-4 inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            Perangkat tidak didukung
          </span>
          <h2 className="mt-3 text-xl font-semibold text-[#111827]">
            TKA tidak tersedia di ponsel dan tablet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#6B7280]">
            Buka GetSmart di laptop atau desktop, masuk dengan akun Anda, lalu
            pilih menu TKA. Selesaikan TKA dari perangkat yang mendukung.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                window.location.href = "/student/dashboard/tka";
              }}
              className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280]"
            >
              Kembali ke menu TKA
            </button>
            <button
              type="button"
              disabled
              className="rounded-xl bg-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#9CA3AF]"
            >
              Mulai TKA
            </button>
          </div>
        </div>

        <div className="getmath-card p-5">
          <p className="text-sm font-semibold text-[#111827]">
            Tes belum dimulai
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Silakan buka kembali halaman TKA melalui laptop atau desktop untuk
            memulai sesi. Semua jawaban tersimpan selama sesi berlangsung.
          </p>
        </div>
      </section>
    );
  }

  if (step === "code") {
    return (
      <section className="flex w-full flex-col gap-4 py-2">
        <header>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
            TKA / Kode akses
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#111827]">
            Masukan kode akses
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Lanjutkan dengan kode akses ujian TKA Anda.
          </p>
        </header>

        <TestSummary test={test} fallbackTitle="TKA Matematika - Kelas IX" />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="getmath-card space-y-4 p-5">
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Kode {test?.title ?? "TKA"}
              </h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Asal sekolah: {test?.schoolName ?? "Sekolahmu"}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#4B5563]">
                Kode akses tes <span className="text-rose-500">*</span>
              </label>
              <input
                value={accessCode}
                onChange={(event) => {
                  setAccessCode(event.target.value.toUpperCase());
                  setCodeError(null);
                  setStartError(null);
                }}
                maxLength={50}
                disabled={startMutation.isPending}
                placeholder="Contoh: TKA-ABCDEF"
                className="w-full rounded-xl border border-[#D1D5DB] bg-white px-4 py-3 text-sm font-semibold uppercase tracking-wide text-[#111827] outline-none transition focus:border-lottie-teal focus:ring-2 focus:ring-lottie-mint-glow/30"
              />
              {codeError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {codeError}
                </p>
              )}
              {startError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {startError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/student/dashboard/tka";
                }}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280]"
              >
                Kembali ke TKA
              </button>
              <button
                type="button"
                onClick={handleCodeContinue}
                disabled={startMutation.isPending}
                className="rounded-xl bg-lottie-teal px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {startMutation.isPending
                  ? "Memeriksa kode..."
                  : codeError
                    ? "Coba lagi"
                    : "Lanjutkan"}
              </button>
            </div>
          </div>

          <aside className="getmath-card space-y-3 p-5">
            <h2 className="text-base font-semibold text-[#111827]">
              Cara mendapatkan kode
            </h2>
            {[
              "Hubungi guru atau panitia TKA di sekolahmu.",
              "Tanyakan kode akses untuk TKA yang akan dikerjakan.",
              "Masukkan kode dengan benar. Kode tidak membedakan huruf besar/kecil.",
            ].map((item, index) => (
              <div key={item} className="flex items-start gap-2 text-sm text-[#4B5563]">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-xs font-bold text-lottie-teal">
                  {index + 1}
                </span>
                <span className="leading-6">{item}</span>
              </div>
            ))}
            <p className="text-xs leading-5 text-[#9CA3AF]">
              Kode tidak ditemukan? Pastikan Anda memilih TKA yang tepat dan
              meminta kode terbaru dari guru/panitia.
            </p>
          </aside>
        </div>
      </section>
    );
  }

  return (
    <section className="flex w-full flex-col gap-4 py-2">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
          TKA / Peraturan dan kamera
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[#111827]">
          Peraturan & persetujuan kamera
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Baca dan setujui sebelum memulai sesi TKA.
        </p>
      </header>

      <TestSummary test={test} fallbackTitle="TKA Matematika - Kelas IX" />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="getmath-card space-y-4 p-5">
          <h2 className="text-base font-semibold text-[#111827]">
            Baca sebelum mulai
          </h2>
          <ol className="space-y-2">
            {TKA_RULES.map((rule, index) => (
              <li
                key={rule}
                className="flex items-start gap-2 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2.5"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-lottie-teal shadow-sm">
                  {index + 1}
                </span>
                <p className="text-sm leading-6 text-[#4B5563]">{rule}</p>
              </li>
            ))}
          </ol>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-lottie-teal/10 bg-lottie-teal/[0.03] p-3.5 text-sm text-[#4B5563]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-lottie-teal"
            />
            <span className="leading-6">
              Saya menyetujui penggunaan kamera untuk analisis emosi di
              browser. Video tidak direkam dan tidak dikirim ke server.
            </span>
          </label>

          {cameraError ? (
            <div className="space-y-2">
              <AlertBanner variant="error">{cameraError}</AlertBanner>
              <button
                type="button"
                onClick={() => {
                  void startCamera();
                }}
                disabled={cameraState === "requesting"}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-xs font-semibold text-[#4B5563] disabled:opacity-60"
              >
                {cameraState === "requesting"
                  ? "Menyalakan kamera..."
                  : "Coba Nyalakan Kamera"}
              </button>
            </div>
          ) : null}

          {startError && <AlertBanner variant="error">{startError}</AlertBanner>}

          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                setPendingSession(null);
                setConsent(false);
                setStep("code");
                setStartError(null);
                setCameraError(null);
                setCameraState("idle");
              }}
              className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280]"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={() => {
                void handleStart();
              }}
              disabled={cameraState === "requesting"}
              className="rounded-xl bg-lottie-teal px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {cameraState === "requesting" ? "Menyalakan kamera..." : "Mulai TKA"}
            </button>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="getmath-card p-5">
            <h2 className="text-base font-semibold text-[#111827]">
              Pemeriksaan perangkat
            </h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-[#4B5563]">
                <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                Laptop/desktop terdeteksi
              </div>
              <div className="flex items-center gap-2 text-[#4B5563]">
                <CheckCircleIcon
                  className={`h-4 w-4 ${
                    cameraState === "granted"
                      ? "text-emerald-500"
                      : "text-[#CBD5E1]"
                  }`}
                />
                {cameraState === "granted"
                  ? "Izin kamera diberikan"
                  : cameraState === "requesting"
                    ? "Meminta izin kamera..."
                    : "Kamera menunggu izin"}
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#0F172A] p-2">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0F172A]">
                <video
                  ref={previewRef}
                  autoPlay
                  muted
                  playsInline
                  className={
                    cameraState === "granted"
                      ? "h-full w-full scale-x-[-1] object-cover"
                      : "hidden"
                  }
                />
                {cameraState !== "granted" ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white">
                      <VideoIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-white/80">
                      {cameraState === "denied"
                        ? "Kamera belum aktif"
                        : cameraState === "requesting"
                          ? "Menyalakan kamera..."
                          : "Preview kamera"}
                    </p>
                  </div>
                ) : null}
              </div>
              <p className="mt-2 text-center text-xs font-semibold text-white/80">
                {cameraState === "granted"
                  ? "Kamera aktif"
                  : "Kamera akan langsung aktif di halaman ini"}
              </p>
              <p className="mt-1 text-center text-[11px] leading-4 text-white/50">
                Kamera digunakan untuk deteksi emosi selama TKA. Video tidak
                dikirim ke server.
              </p>
            </div>

            <div className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3">
              <p className="text-sm font-semibold text-emerald-800">
                {cameraState === "granted"
                  ? "Kamera siap"
                  : "Menunggu kamera aktif"}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-emerald-700">
                Pastikan semua persyaratan sudah dipenuhi sebelum menekan
                tombol Mulai TKA.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
