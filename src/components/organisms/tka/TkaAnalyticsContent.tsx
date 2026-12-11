"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DownloadIcon from "@/components/atoms/icons/DownloadIcon";
import { Badge } from "@/components/atoms/Badge";
import {
  TKA_EMOTION_LABEL,
  TKA_QUESTION_TYPE_LABEL,
} from "@/constant/tka";
import MathText from "@/components/atoms/MathText";
import { ClassSearchBar } from "@/components/molecules/searchBar/ClassSearchBar";
import { StatsCard } from "@/components/molecules/cards/StatsCard";
import TkaTestInfoBanner from "@/components/molecules/tka/TkaTestInfoBanner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TablePagination,
} from "@/components/molecules/table";
import TkaScoreDistributionChart from "@/components/molecules/tka/TkaScoreDistributionChart";
import { showToast } from "@/libs/toast";
import {
  useDebouncedValue,
  useExportTkaAnalytics,
  useTkaAnalytics,
} from "@/services";
import type { TKAAnalyticsStatusFilter, TKAAttemptStatus } from "@/types/tka";
import { saveBase64Download } from "@/utils/download";
import {
  formatTkaNumber,
  formatTkaTime,
  getTkaEmotionBreakdown,
} from "@/utils/tka";

const STATUS_OPTIONS: Array<{
  value: TKAAnalyticsStatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "Status: Semua" },
  { value: "COMPLETED", label: "Status: Selesai" },
  { value: "IN_PROGRESS", label: "Status: Sedang Mengerjakan" },
];

function completionLabel(student: {
  status: TKAAttemptStatus;
  completedAt?: string;
}): string {
  if (student.status !== "COMPLETED") return "Sedang mengerjakan";
  return student.completedAt
    ? `Selesai · ${formatTkaTime(student.completedAt)}`
    : "Selesai";
}

export default function TkaAnalyticsContent({
  testId,
  role = "teacher",
}: {
  testId: string;
  role?: "admin" | "teacher";
}) {
  const router = useRouter();
  const basePath =
    role === "admin" ? "/admin/dashboard" : "/teacher/dashboard";
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TKAAnalyticsStatusFilter>("ALL");
  const [showAllQuestionStats, setShowAllQuestionStats] = useState(false);
  const debouncedSearch = useDebouncedValue(search);

  const { data, isLoading, isError, error } = useTkaAnalytics(testId, {
    page,
    limit,
    search: debouncedSearch || undefined,
    status: status === "ALL" ? undefined : status,
  });
  const exportMutation = useExportTkaAnalytics(testId);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, limit]);

  const distribution = data?.emotionAnalytics.distribution;
  const participantsWithEmotion =
    data?.emotionAnalytics.participantsWithEmotion ?? 0;
  const totalEmotionSamples = data?.emotionAnalytics.totalSamples ?? 0;
  const emotionRows = useMemo(
    () =>
      getTkaEmotionBreakdown(distribution, totalEmotionSamples).filter(
        (row) => row.percentage > 0,
      ),
    [distribution, totalEmotionSamples],
  );

  const dominantEmotion = data?.emotionAnalytics.dominant ?? "unknown";
  const dominantPercentage =
    emotionRows.find((row) => row.key === dominantEmotion)?.percentage ?? 0;
  const noEmotionCount = Math.max(
    0,
    (data?.overview.joinedCount ?? 0) - participantsWithEmotion,
  );

  const handleExport = async () => {
    try {
      const file = await exportMutation.mutateAsync({
        search: debouncedSearch.trim() || undefined,
        status,
      });
      saveBase64Download(file);
      showToast.success("Laporan hasil jawaban TKA berhasil diunduh");
    } catch (err) {
      showToast.error(
        err instanceof Error
          ? err.message
          : "Gagal mengunduh laporan hasil jawaban TKA",
      );
    }
  };

  if (isLoading) {
    return (
      <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
        Memuat analitik TKA...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="getmath-card space-y-3 p-8 text-center text-sm text-rose-600">
        <p>{error?.message ?? "Analitik TKA tidak ditemukan."}</p>
        <button
          type="button"
          onClick={() => router.push(`${basePath}/manage-tka`)}
          className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
        >
          Kembali ke daftar TKA
        </button>
      </div>
    );
  }

  const openStudentAnalysis = (attemptId: string) => {
    router.push(
      `${basePath}/manage-tka/${testId}/analytics/${attemptId}/analysis`,
    );
  };
  const openStudentAnswers = (attemptId: string) => {
    router.push(`${basePath}/manage-tka/${testId}/analytics/${attemptId}`);
  };
  const visibleQuestionStats = showAllQuestionStats
    ? data.questionStats
    : data.questionStats.slice(0, 3);

  return (
    <section className="w-full space-y-4">
      <header>
        <h1 className="text-2xl font-semibold leading-tight text-[#111827]">
          Analitik tes
        </h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Hasil, penyelesaian, dan analisis jawaban · {data.test.title}
        </p>
      </header>

      <TkaTestInfoBanner
        title={data.test.title}
        schoolName={data.test.schoolName}
        schoolYear={data.test.schoolYear}
        totalQuestions={data.test.totalQuestions}
        durationMinutes={data.test.durationMinutes}
        pointsPerQuestion={data.test.pointsPerQuestion}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Peserta"
          value={`${data.overview.joinedCount} siswa`}
          subtitle={`dari ${data.overview.schoolTotalStudents} siswa sekolah`}
        />
        <StatsCard
          title="Selesai"
          value={`${data.overview.completedCount} / ${data.overview.joinedCount}`}
          subtitle={`${formatTkaNumber(data.overview.completionRate)}% telah mengumpulkan · ${data.overview.inProgressCount} sedang mengerjakan`}
        />
        <StatsCard
          title="Rata-rata nilai"
          value={`${formatTkaNumber(data.overview.averageScore)} / 100`}
          subtitle="dari attempt yang selesai"
        />
        <StatsCard
          title="Rata-rata terjawab"
          value={`${formatTkaNumber(data.overview.averageAnsweredCount, 1)} / ${data.overview.totalQuestions}`}
          subtitle="soal per siswa"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="getmath-card p-5">
          <h2 className="text-base font-semibold text-[#111827]">
            Distribusi nilai{" "}
            <span className="font-normal text-[#9CA3AF]">
              · {data.overview.completedCount} hasil
            </span>
          </h2>
          <TkaScoreDistributionChart data={data.scoreDistribution} />
        </div>

        <div className="getmath-card p-5">
          <h2 className="text-base font-semibold text-[#111827]">
            Analisis per tipe soal
          </h2>
          <div className="mt-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipe</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead className="text-right">Benar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.questionTypeStats.map((stat) => (
                  <TableRow key={stat.questionType}>
                    <TableCell>
                      {TKA_QUESTION_TYPE_LABEL[stat.questionType]}
                    </TableCell>
                    <TableCell className="text-right">
                      {stat.questionCount}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatTkaNumber(stat.accuracyRate)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      <div className="getmath-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-[#111827]">
            Distribusi emosi siswa
          </h2>
          {participantsWithEmotion > 0 && (
            <Badge variant="info">
              Dominan:{" "}
              {TKA_EMOTION_LABEL[dominantEmotion] ?? dominantEmotion}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Deteksi emosi sistem selama tes · {participantsWithEmotion} siswa dari{" "}
          {data.overview.joinedCount} peserta · {totalEmotionSamples} sampel
        </p>

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-3">
            {emotionRows.length === 0 && (
              <p className="text-sm text-[#9CA3AF]">
                Belum ada data emosi pada tes ini.
              </p>
            )}
            {emotionRows.map((row) => (
              <div
                key={row.key}
                className="grid grid-cols-[110px_minmax(0,1fr)_130px] items-center gap-3"
              >
                <span className="text-sm text-[#4B5563]">
                  {TKA_EMOTION_LABEL[row.key]}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className="h-full rounded-full bg-lottie-teal/70"
                    style={{ width: `${Math.min(100, row.percentage)}%` }}
                  />
                </div>
                <span className="text-right text-xs text-[#6B7280]">
                  {row.count} sampel · {formatTkaNumber(row.percentage)}%
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E5E7EB] pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            {participantsWithEmotion > 0 ? (
              <>
                <p className="text-lg font-semibold text-[#111827]">
                  {participantsWithEmotion} dari {data.overview.joinedCount}{" "}
                  siswa
                </p>
                <p className="mt-2 text-sm leading-6 text-[#4B5563]">
                  memiliki data emosi dari kamera. Emosi dominan kelas adalah{" "}
                  <span className="font-semibold text-[#111827]">
                    {TKA_EMOTION_LABEL[dominantEmotion] ?? dominantEmotion} (
                    {formatTkaNumber(dominantPercentage)}%)
                  </span>
                  . Distribusi ini dihitung dari {totalEmotionSamples} sampel
                  deteksi, bukan laporan mandiri siswa.
                </p>
              </>
            ) : (
              <p className="text-sm leading-6 text-[#4B5563]">
                Belum ada siswa dengan data emosi. Ajak siswa mengikuti tes
                dengan kamera aktif agar analisis emosi dapat ditampilkan.
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-[#9CA3AF]">
              {noEmotionCount} siswa belum memiliki data emosi. Gunakan
              gambaran kelas ini sebagai awal percakapan, bukan diagnosis
              individual atau penentu nilai TKA.
            </p>
          </div>
        </div>
      </div>

      <div className="getmath-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Ringkasan hasil siswa
            </h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Klik baris untuk detail jawaban, atau buka “Lihat detail
              analisis” untuk rekomendasi belajar siswa.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={exportMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#4B5563] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <DownloadIcon className="h-4 w-4" />
            {exportMutation.isPending
              ? "Mengunduh..."
              : "Unduh Hasil Jawaban TKA"}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <ClassSearchBar
            value={search}
            onChange={setSearch}
            placeholder="Cari siswa..."
            className="flex-1"
          />
          <label className="inline-flex shrink-0 items-center rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs font-semibold text-[#4B5563]">
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as TKAAnalyticsStatusFilter)
              }
              className="bg-transparent outline-none"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama siswa</TableHead>
                <TableHead className="text-right">Nilai</TableHead>
                <TableHead className="text-right">Terjawab</TableHead>
                <TableHead>Penyelesaian</TableHead>
                <TableHead>Tindakan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.students.length === 0 && (
                <TableRow>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-sm text-[#9CA3AF]"
                  >
                    Tidak ada siswa pada filter ini.
                  </td>
                </TableRow>
              )}
              {data.students.map((student) => (
                <TableRow
                  key={student.attemptId}
                  onClick={() => openStudentAnswers(student.attemptId)}
                >
                  <TableCell className="font-medium">
                    {student.studentName}
                  </TableCell>
                  <TableCell className="text-right">
                    {student.status === "COMPLETED" &&
                    student.score !== undefined
                      ? `${formatTkaNumber(student.score)} / 100`
                      : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    {student.answeredCount}/{student.totalQuestions}
                  </TableCell>
                  <TableCell className="text-[#6B7280]">
                    {completionLabel(student)}
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openStudentAnalysis(student.attemptId);
                      }}
                      className="text-sm font-semibold text-lottie-teal"
                    >
                      Lihat detail analisis
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {data.pagination.totalItems > 0 && (
          <>
            <TablePagination
              currentPage={data.pagination.currentPage}
              totalPages={data.pagination.totalPages}
              onPageChange={setPage}
              itemsPerPage={limit}
              onItemsPerPageChange={setLimit}
            />
            <p className="text-xs text-[#9CA3AF]">
              Menampilkan {data.students.length} dari{" "}
              {data.pagination.totalItems} siswa · {data.overview.completedCount}{" "}
              selesai, {data.overview.inProgressCount} sedang mengerjakan
            </p>
          </>
        )}
      </div>

      <div className="getmath-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#111827]">
            Analisis jawaban per soal
          </h2>
          {data.questionStats.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllQuestionStats((current) => !current)}
              className="rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#4B5563] transition hover:bg-[#F8FAFC]"
            >
              {showAllQuestionStats
                ? "Ringkas soal"
                : `Lihat semua ${data.questionStats.length} soal`}
            </button>
          )}
        </div>
        <div className="mt-3 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Soal</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead className="text-right">Benar</TableHead>
                <TableHead className="text-right">Salah</TableHead>
                <TableHead className="text-right">Kosong</TableHead>
                <TableHead className="text-right">Akurasi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.questionStats.length === 0 && (
                <TableRow>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center text-sm text-[#9CA3AF]"
                  >
                    Belum ada jawaban yang dapat dianalisis.
                  </td>
                </TableRow>
              )}
              {visibleQuestionStats.map((question) => (
                <TableRow key={question.questionId}>
                  <TableCell className="max-w-[420px]">
                    <span className="font-semibold">
                      {question.questionNumber} ·{" "}
                    </span>
                    <MathText text={question.questionText} />
                  </TableCell>
                  <TableCell>
                    {TKA_QUESTION_TYPE_LABEL[question.questionType]}
                  </TableCell>
                  <TableCell className="text-right">
                    {question.correctCount}
                  </TableCell>
                  <TableCell className="text-right">
                    {question.wrongCount}
                  </TableCell>
                  <TableCell className="text-right">
                    {question.unansweredCount}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatTkaNumber(question.accuracyRate)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="mt-3 text-xs text-[#9CA3AF]">
          {showAllQuestionStats ? "Menampilkan" : "Cuplikan"}{" "}
          {visibleQuestionStats.length} dari {data.questionStats.length} soal ·
          Berdasarkan {data.overview.completedCount} jawaban yang dikumpulkan.
        </p>
      </div>
    </section>
  );
}
