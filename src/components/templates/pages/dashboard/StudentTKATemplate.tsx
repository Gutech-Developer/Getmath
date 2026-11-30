"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import BookIcon from "@/components/atoms/icons/BookIcon";
import ClockIcon from "@/components/atoms/icons/ClockIcon";
import CheckCircleIcon from "@/components/atoms/icons/CheckCircleIcon";
import { Badge } from "@/components/atoms/Badge";
import { AlertBanner } from "@/components/molecules/AlertBanner";
import { ClassSearchBar } from "@/components/molecules/searchBar/ClassSearchBar";
import { TablePagination } from "@/components/molecules/table";
import { useDebouncedValue, useStudentTkaList } from "@/services";
import type {
  TKAStudentListItem,
  TKAStudentListStatusFilter,
} from "@/types/tka";
import { formatDiagnosticTime } from "@/utils";
import {
  formatTkaDateTime,
  isMobileOrTabletUserAgent,
} from "@/utils/tka";

const STATUS_OPTIONS: Array<{ value: TKAStudentListStatusFilter | ""; label: string }> = [
  { value: "", label: "Semua status" },
  { value: "AVAILABLE", label: "Tersedia" },
  { value: "IN_PROGRESS", label: "Sedang Mengerjakan" },
  { value: "COMPLETED", label: "Selesai" },
];

const RULES = [
  "Gunakan laptop atau desktop. TKA tidak dapat dikerjakan dari ponsel atau tablet.",
  "Pastikan koneksi internet stabil dan perangkat terhubung ke daya.",
  "Kamera wajib aktif selama tes untuk analisis emosi di browser.",
  "Video tidak direkam dan tidak dikirim ke server.",
  "Kerjakan secara mandiri dan jangan berpindah tab selama ujian.",
];

function formatScore(score?: number) {
  if (score === undefined) return "-";
  return Number.isInteger(score) ? String(score) : score.toFixed(2);
}

function getAttemptBadge(test: TKAStudentListItem) {
  if (test.attemptStatus === "COMPLETED") {
    return { label: "Selesai", variant: "success" as const };
  }
  if (test.attemptStatus === "IN_PROGRESS") {
    return { label: "Sedang Mengerjakan", variant: "warning" as const };
  }
  if (test.status === "AVAILABLE") {
    return { label: "Tersedia", variant: "info" as const };
  }
  return { label: "Ditutup", variant: "info" as const };
}

export default function StudentTKATemplate() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TKAStudentListStatusFilter | "">("");
  const [isMobile, setIsMobile] = useState(false);

  const debouncedSearch = useDebouncedValue(search);

  useEffect(() => {
    setIsMobile(isMobileOrTabletUserAgent(navigator.userAgent));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, limit]);

  const { data, isLoading, isError, error } = useStudentTkaList({
    page,
    limit,
    search: debouncedSearch || undefined,
    status: status || undefined,
  });

  const schoolName = useMemo(
    () =>
      data?.tests.find((test) => Boolean(test.schoolName))?.schoolName ??
      "Sekolahmu",
    [data?.tests],
  );

  const now = Date.now();

  const resolveCta = (test: TKAStudentListItem) => {
    if (test.attemptStatus === "COMPLETED") {
      return {
        label: "Lihat hasil",
        href: `/student/tka/${test.id}/result`,
        disabled: false,
      };
    }

    if (test.attemptStatus === "IN_PROGRESS") {
      return {
        label: "Lanjutkan ujian",
        href: `/student/tka/${test.id}/exam`,
        disabled: false,
      };
    }

    if (test.status === "AVAILABLE") {
      const startMs = test.startAt ? new Date(test.startAt).getTime() : NaN;
      const endMs = test.endAt ? new Date(test.endAt).getTime() : NaN;
      if (Number.isFinite(startMs) && now < startMs) {
        return { label: "Belum dimulai", href: "", disabled: true };
      }
      if (Number.isFinite(endMs) && now > endMs) {
        return {
          label: "Waktu masuk berakhir",
          href: "",
          disabled: true,
        };
      }
      return {
        label: "Mulai dengan kode",
        href: `/student/tka/${test.id}/exam`,
        disabled: false,
      };
    }

    return { label: "Tes ditutup", href: "", disabled: true };
  };

  return (
    <div className="flex w-full flex-col gap-5 py-2">
      <header className="space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
          TKA
        </p>
        <h1 className="text-2xl font-semibold leading-tight text-[#111827]">
          Tes Kemampuan Akademik
        </h1>
        <p className="text-sm text-[#6B7280]">
          Akses TKA sekolahmu, lalu mulai atau lanjutkan tes.
        </p>
      </header>

      {isMobile && (
        <AlertBanner variant="warning">
          TKA hanya dapat dikerjakan melalui laptop atau komputer desktop.
        </AlertBanner>
      )}

      <section className="getmath-card flex items-center gap-3 p-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lottie-teal/10 text-lottie-teal">
          <BookIcon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF]">
            Sekolah
          </p>
          <p className="truncate text-base font-semibold text-[#111827]">
            {schoolName}
          </p>
          <p className="text-xs text-[#9CA3AF]">
            Daftar TKA disesuaikan dengan asal sekolah akunmu.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <ClassSearchBar
              value={search}
              onChange={setSearch}
              placeholder="Cari nama tes..."
            />
          </div>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as TKAStudentListStatusFilter | "")
            }
            className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#4B5563] outline-none focus:border-lottie-teal sm:w-[210px]"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {isLoading && (
          <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
            Memuat TKA...
          </div>
        )}

        {!isLoading && isError && (
          <div className="getmath-card p-8 text-center text-sm text-rose-600">
            {error.message}
          </div>
        )}

        {!isLoading && !isError && (data?.tests.length ?? 0) === 0 && (
          <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
            Belum ada TKA yang cocok dengan filter.
          </div>
        )}

        {!isLoading && !isError && (data?.tests.length ?? 0) > 0 && (
          <div className="space-y-4">
            {data?.tests.map((test) => {
              const cta = resolveCta(test);
              const badge = getAttemptBadge(test);
              const inProgress = test.attemptStatus === "IN_PROGRESS";
              return (
                <article key={test.id} className="getmath-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      <h2 className="mt-2 text-lg font-semibold leading-snug text-lottie-teal">
                        {test.title}
                      </h2>
                      <p className="mt-1 text-sm text-[#6B7280]">
                        {test.schoolName} · {test.schoolYear ?? "-"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cta.disabled}
                      onClick={() => cta.href && router.push(cta.href)}
                      className="shrink-0 rounded-xl bg-lottie-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-lottie-teal/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {cta.label}
                    </button>
                  </div>

                  <div className="mt-4 grid gap-2 text-xs text-[#6B7280] sm:grid-cols-4">
                    <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-[#9CA3AF]">
                        Soal
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                        {test.totalQuestions} soal
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-[#9CA3AF]">
                        Durasi
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                        {test.durationMinutes} menit
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-[#9CA3AF]">
                        Total skor
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                        100
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-[#9CA3AF]">
                        Poin/soal
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                        {test.pointsPerQuestion} poin
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] px-3 py-1.5">
                      <ClockIcon className="h-3.5 w-3.5" />
                      {test.startAt && test.endAt
                        ? `${formatTkaDateTime(test.startAt)} - ${formatTkaDateTime(test.endAt)}`
                        : "Jadwal belum diatur"}
                    </span>
                    {inProgress && test.remainingSeconds !== undefined && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 font-semibold text-amber-700">
                        Sisa {formatDiagnosticTime(test.remainingSeconds)}
                      </span>
                    )}
                    {test.attemptStatus === "COMPLETED" && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700">
                        Skor {formatScore(test.myScore)}
                      </span>
                    )}
                  </div>

                  {test.description && (
                    <p className="mt-3 text-sm text-[#6B7280]">
                      {test.description}
                    </p>
                  )}

                  {!test.attemptStatus && test.status === "AVAILABLE" && (
                    <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3">
                      <p className="text-sm font-semibold text-[#111827]">
                        Kode akses wajib
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        Minta kode kepada guru/panitia. Kode akses diperlukan
                        untuk memulai TKA dan tidak ditampilkan di halaman ini.
                      </p>
                    </div>
                  )}

                  {inProgress && test.remainingSeconds !== undefined && (
                    <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                      <p className="text-sm font-semibold text-amber-800">
                        Ujian sedang berjalan
                      </p>
                      <p className="mt-0.5 text-xs text-amber-700">
                        Sisa waktu {formatDiagnosticTime(test.remainingSeconds)}.
                        Lanjutkan ujian sebelum waktu habis.
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {data?.pagination && data.pagination.totalItems > 0 && (
          <TablePagination
            currentPage={data.pagination.currentPage}
            totalPages={data.pagination.totalPages}
            onPageChange={setPage}
            itemsPerPage={limit}
            onItemsPerPageChange={setLimit}
          />
        )}
      </section>

      <section className="getmath-card p-5">
        <h2 className="text-base font-semibold text-[#111827]">
          Sebelum mengerjakan
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {RULES.map((rule) => (
            <div
              key={rule}
              className="flex items-start gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-xs leading-5 text-[#4B5563]"
            >
              <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>{rule}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
