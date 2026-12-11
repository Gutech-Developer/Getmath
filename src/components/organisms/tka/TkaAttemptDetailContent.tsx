"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DownloadIcon from "@/components/atoms/icons/DownloadIcon";
import { Badge } from "@/components/atoms/Badge";
import {
  TKA_EMOTION_COLOR,
  TKA_EMOTION_LABEL,
  TKA_QUESTION_TYPE_LABEL,
} from "@/constant/tka";
import MathText from "@/components/atoms/MathText";
import { StatsCard } from "@/components/molecules/cards/StatsCard";
import TkaTestInfoBanner from "@/components/molecules/tka/TkaTestInfoBanner";
import TkaEmotionBreakdownSection from "@/components/organisms/tka/TkaEmotionBreakdownSection";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/molecules/table";
import { showToast } from "@/libs/toast";
import {
  useExportTkaAnalytics,
  useTkaAttemptDetail,
  useTkaDetail,
  useTkaStudentEmotionBreakdown,
} from "@/services";
import type { TKAQuestionEmotionBreakdownItem } from "@/types/tka";
import { saveBase64Download } from "@/utils/download";
import {
  formatTkaDateTime,
  formatTkaDurationMs,
  formatTkaNumber,
  formatTkaNumberList,
  getTkaEmotionBreakdown,
  getTkaResponseSummary,
  getTkaSubmissionTypeLabel,
} from "@/utils/tka";

export default function TkaAttemptDetailContent({
  testId,
  attemptId,
  role = "teacher",
}: {
  testId: string;
  attemptId: string;
  role?: "admin" | "teacher";
}) {
  const router = useRouter();
  const basePath =
    role === "admin" ? "/admin/dashboard" : "/teacher/dashboard";
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const { data, isLoading, isError, error } = useTkaAttemptDetail(
    testId,
    attemptId,
  );
  const { data: testDetail } = useTkaDetail(testId);
  const exportMutation = useExportTkaAnalytics(testId);
  const { data: emotionBreakdown } = useTkaStudentEmotionBreakdown(
    testId,
    attemptId,
  );

  const emotionRows = useMemo(
    () =>
      getTkaEmotionBreakdown(data?.emotionSummary.distribution)
        .filter((row) => row.percentage > 0)
        .sort((a, b) => b.percentage - a.percentage),
    [data?.emotionSummary.distribution],
  );
  const emotionByQuestion = useMemo(() => {
    const map = new Map<string, TKAQuestionEmotionBreakdownItem>();
    for (const item of emotionBreakdown?.items ?? []) {
      map.set(item.questionId, item);
    }
    return map;
  }, [emotionBreakdown]);

  if (isLoading) {
    return (
      <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
        Memuat detail jawaban...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="getmath-card space-y-3 p-8 text-center text-sm text-rose-600">
        <p>{error?.message ?? "Detail jawaban tidak ditemukan."}</p>
        <button
          type="button"
          onClick={() =>
            router.push(`${basePath}/manage-tka/${testId}/analytics`)
          }
          className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
        >
          Kembali ke analitik
        </button>
      </div>
    );
  }

  const wrongNumbers = data.questions
    .filter((question) => question.isAnswered && !question.isCorrect)
    .map((question) => question.questionNumber);
  const unansweredNumbers = data.questions
    .filter((question) => !question.isAnswered)
    .map((question) => question.questionNumber);
  const visibleQuestions = showAllQuestions
    ? data.questions
    : data.questions.slice(0, 4);
  const totalPoints =
    data.score ?? data.correctCount * data.pointsPerQuestion;
  const completionMeta =
    data.status === "COMPLETED"
      ? [
          data.completedAt
            ? `Selesai ${formatTkaDateTime(data.completedAt)}`
            : null,
          data.durationMs !== undefined
            ? `Durasi ${formatTkaDurationMs(data.durationMs)}`
            : null,
          data.submissionType
            ? getTkaSubmissionTypeLabel(data.submissionType)
            : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : "Sedang mengerjakan";

  const handleExport = async () => {
    try {
      const file = await exportMutation.mutateAsync({
        search: data.nis || data.studentName,
      });
      saveBase64Download(file);
      showToast.success("Hasil jawaban siswa berhasil diunduh");
    } catch (err) {
      showToast.error(
        err instanceof Error ? err.message : "Gagal mengunduh hasil jawaban",
      );
    }
  };

  return (
    <section className="w-full space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() =>
              router.push(`${basePath}/manage-tka/${testId}/analytics`)
            }
            className="mb-2 text-sm font-medium text-lottie-teal"
          >
            ← Kembali ke analitik
          </button>
          <h1 className="text-2xl font-semibold leading-tight text-[#111827]">
            Detail jawaban siswa
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {data.studentName} · {data.nis ?? "-"} · {data.testTitle} ·{" "}
            {completionMeta}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exportMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-lottie-teal px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <DownloadIcon className="h-4 w-4" />
          {exportMutation.isPending
            ? "Mengunduh..."
            : "Unduh hasil jawaban"}
        </button>
      </header>

      <TkaTestInfoBanner
        title={data.testTitle}
        schoolName={testDetail?.schoolName}
        schoolYear={testDetail?.schoolYear}
        totalQuestions={data.totalQuestions}
        durationMinutes={testDetail?.durationMinutes}
        pointsPerQuestion={data.pointsPerQuestion}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Nilai akhir"
          value={`${data.score === undefined ? "-" : formatTkaNumber(data.score)} / 100`}
          subtitle={`${data.correctCount} benar × ${formatTkaNumber(data.pointsPerQuestion)} poin`}
        />
        <StatsCard
          title="Terjawab"
          value={`${data.answeredCount} / ${data.totalQuestions}`}
          subtitle={`${data.correctCount} benar · ${data.wrongCount} salah`}
        />
        <StatsCard
          title="Tidak dijawab"
          value={`${data.unansweredCount} soal`}
          subtitle={
            unansweredNumbers.length > 0
              ? `Nomor ${formatTkaNumberList(unansweredNumbers)}`
              : "Semua soal dijawab"
          }
        />
        <StatsCard
          title="Penyelesaian"
          value={
            data.status === "COMPLETED" ? "Selesai" : "Sedang Mengerjakan"
          }
          subtitle={
            data.status === "COMPLETED"
              ? "Jawaban telah dikumpulkan"
              : "Belum dikumpulkan"
          }
        />
      </div>

      <div className="getmath-card p-5">
        <h2 className="text-base font-semibold text-[#111827]">
          Respons siswa versus kunci
        </h2>
        <div className="mt-3 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Soal / tipe</TableHead>
                <TableHead>Respons siswa</TableHead>
                <TableHead>Kunci</TableHead>
                <TableHead>Status / skor</TableHead>
                <TableHead>Emosi dominan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.questions.length === 0 && (
                <TableRow>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-sm text-[#9CA3AF]"
                  >
                    Belum ada jawaban pada attempt ini.
                  </td>
                </TableRow>
              )}
              {visibleQuestions.map((question) => {
                const summary = getTkaResponseSummary(question);
                const emotion = emotionByQuestion.get(question.questionId);
                return (
                  <TableRow key={question.questionId}>
                    <TableCell className="max-w-[340px]">
                      <p className="font-semibold text-[#111827]">
                        {question.questionNumber} ·{" "}
                        {TKA_QUESTION_TYPE_LABEL[question.questionType]}
                      </p>
                      <div className="mt-1 line-clamp-2 text-xs leading-5 text-[#9CA3AF]">
                        <MathText text={question.questionText} />
                      </div>
                      {question.isDoubtful && (
                        <Badge variant="warning" className="mt-1 px-2 py-0.5">
                          Ragu-ragu
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[240px] text-[#4B5563]">
                      {summary.studentResponse}
                    </TableCell>
                    <TableCell className="max-w-[240px] text-[#4B5563]">
                      {summary.answerKey}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          summary.statusLabel === "Benar"
                            ? "font-medium text-emerald-600"
                            : summary.statusLabel === "Salah"
                              ? "font-medium text-rose-600"
                              : "font-medium text-[#6B7280]"
                        }
                      >
                        {summary.statusLabel} · {summary.scoreLabel}
                      </span>
                    </TableCell>
                    <TableCell>
                      {emotion?.hasEmotionData && emotion.dominantEmotion ? (
                        <span
                          className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${TKA_EMOTION_COLOR[emotion.dominantEmotion]}1A`,
                            color: TKA_EMOTION_COLOR[emotion.dominantEmotion],
                          }}
                        >
                          {TKA_EMOTION_LABEL[emotion.dominantEmotion]}
                        </span>
                      ) : (
                        <span className="text-xs text-[#9CA3AF]">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <div className="mt-4 rounded-2xl bg-[#F8FAFC] px-4 py-3">
          <p className="text-sm font-semibold text-[#111827]">
            Perhitungan skor
          </p>
          <p className="mt-1 text-sm leading-6 text-[#4B5563]">
            {data.correctCount} benar ×{" "}
            {formatTkaNumber(data.pointsPerQuestion)} ={" "}
            {formatTkaNumber(totalPoints)}. Soal salah:{" "}
            {formatTkaNumberList(wrongNumbers)}; soal kosong:{" "}
            {formatTkaNumberList(unansweredNumbers)}. MCMA dan Benar/Salah
            Kompleks tidak diberi poin parsial.
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#9CA3AF]">
            Cuplikan {Math.min(4, data.questions.length)} dari{" "}
            {data.questions.length} respons
          </p>
          {data.questions.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllQuestions((current) => !current)}
              className="rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#4B5563] transition hover:bg-[#F8FAFC]"
            >
              {showAllQuestions ? "Ringkas respons" : "Lihat seluruh respons"}
            </button>
          )}
        </div>
      </div>

      <TkaEmotionBreakdownSection testId={testId} attemptId={attemptId} />

      <div className="getmath-card p-5">
        <h2 className="text-base font-semibold text-[#111827]">
          Ringkasan emosi CV
        </h2>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Hasil deteksi sistem
        </p>
        <div className="mt-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Label deteksi</TableHead>
                <TableHead className="text-right">Proporsi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {emotionRows.length === 0 && (
                <TableRow>
                  <td
                    colSpan={2}
                    className="px-4 py-6 text-center text-sm text-[#9CA3AF]"
                  >
                    Tidak ada data emosi.
                  </td>
                </TableRow>
              )}
              {emotionRows.map((row) => (
                <TableRow key={row.key}>
                  <TableCell>{TKA_EMOTION_LABEL[row.key]}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatTkaNumber(row.percentage)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="mt-3 text-xs leading-5 text-[#9CA3AF]">
          Ringkasan label pada sampel log, bukan diagnosis psikologis atau
          penilaian kondisi siswa.
        </p>
      </div>
    </section>
  );
}
