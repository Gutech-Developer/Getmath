"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { EmotionLabel } from "@/libs/emotion/types";
import {
  TKA_EMOTION_LABEL,
  TKA_QUESTION_TYPE_LABEL,
} from "@/constant/tka";
import MathText from "@/components/atoms/MathText";
import { StatsCard } from "@/components/molecules/cards/StatsCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/molecules/table";
import TkaEmotionBreakdownSection from "@/components/organisms/tka/TkaEmotionBreakdownSection";
import { useTkaAttemptDetail, useTkaDetail } from "@/services";
import {
  formatTkaNumber,
  formatTkaNumberList,
  formatTkaTime,
  getTkaEmotionBreakdown,
  getTkaResponseSummary,
  summarizeTkaQuestionTypes,
  type TkaQuestionTypeSummary,
} from "@/utils/tka";

function getEmotionGuidance(dominant: EmotionLabel, firstName: string): string {
  switch (dominant) {
    case "happy":
      return `Apresiasi pengalaman positif ${firstName} selama tes. Tanyakan bagian mana yang membuatnya nyaman agar suasana belajar yang sama dapat dipertahankan.`;
    case "sad":
      return `Dekati ${firstName} dengan empati. Ajak ia menceritakan bagian tes yang terasa berat, lalu tawarkan pendampingan tanpa menekan.`;
    case "angry":
      return `Ajak ${firstName} menenangkan diri terlebih dahulu. Tanyakan apa yang memicu rasa kesal selama tes dan sepakati cara belajar yang lebih nyaman.`;
    case "fearful":
      return `Bantu ${firstName} mengenali bagian yang membuatnya cemas. Berikan latihan bertahap dan yakinkan bahwa kesalahan adalah bagian dari proses belajar.`;
    case "disgusted":
      return `Ajak ${firstName} merefleksikan bagian soal yang tidak disukainya. Diskusikan cara mengubah tugas yang membosankan menjadi lebih bermakna.`;
    case "surprised":
      return `Ajak ${firstName} merefleksikan kejutan yang dirasakannya selama tes. Tanyakan materi mana yang tidak ia duga dan perlu diperkuat.`;
    case "unknown":
      return `Data emosi ${firstName} belum cukup terbaca. Gunakan percakapan pribadi untuk memahami pengalamannya selama tes.`;
    case "neutral":
    default:
      return `Ajak ${firstName} menceritakan pengalamannya selama tes. Tanyakan apakah ada bagian yang membutuhkan dukungan, tanpa mengasumsikan bahwa nilai mencerminkan perasaannya.`;
  }
}

function describePriority(summary: TkaQuestionTypeSummary): string {
  const label = TKA_QUESTION_TYPE_LABEL[summary.questionType];
  if (summary.questionType === "MCMA") {
    return `Tinjau cara memilih seluruh jawaban yang benar. Bahas ${summary.wrong} jawaban salah dan ${summary.unanswered} soal kosong pada tipe MCMA.`;
  }
  if (summary.questionType === "COMPLEX_TRUE_FALSE") {
    return `Tinjau kembali pernyataan satu per satu. Bahas ${summary.wrong} jawaban salah dan ${summary.unanswered} soal kosong pada tipe Benar/Salah Kompleks.`;
  }
  return `Tinjau kembali pemahaman konsep dasar. Bahas ${summary.wrong} jawaban salah dan ${summary.unanswered} soal kosong pada tipe ${label}.`;
}

export default function TkaStudentAnalysisContent({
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
  const { data, isLoading, isError, error } = useTkaAttemptDetail(
    testId,
    attemptId,
  );
  const { data: testDetail } = useTkaDetail(testId);

  const emotionRows = useMemo(
    () =>
      getTkaEmotionBreakdown(data?.emotionSummary.distribution)
        .filter((row) => row.percentage > 0)
        .sort((a, b) => b.percentage - a.percentage),
    [data?.emotionSummary.distribution],
  );
  const typeSummary = useMemo(
    () => (data ? summarizeTkaQuestionTypes(data.questions) : []),
    [data],
  );

  if (isLoading) {
    return (
      <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
        Memuat analisis siswa...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="getmath-card space-y-3 p-8 text-center text-sm text-rose-600">
        <p>{error?.message ?? "Analisis siswa tidak ditemukan."}</p>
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

  const firstName = data.studentName.split(" ")[0] ?? data.studentName;
  const availableTypes = typeSummary.filter((summary) => summary.total > 0);
  const strength = [...availableTypes].sort(
    (a, b) => b.accuracy - a.accuracy || b.total - a.total,
  )[0];
  const priority = [...availableTypes].sort(
    (a, b) => a.accuracy - b.accuracy || b.total - a.total,
  )[0];
  const unansweredNumbers = data.questions
    .filter((question) => !question.isAnswered)
    .map((question) => question.questionNumber);
  const dominantEmotion = data.emotionSummary.dominant;
  const emotionTopThree = emotionRows
    .slice(0, 3)
    .map(
      (row) =>
        `${TKA_EMOTION_LABEL[row.key]} ${formatTkaNumber(row.percentage)}%`,
    )
    .join(" · ");

  const nextStep =
    unansweredNumbers.length > 0
      ? `Diskusikan soal ${formatTkaNumberList(unansweredNumbers)} yang belum dijawab, lalu lakukan latihan singkat dengan pembahasan bersama guru.`
      : priority
        ? `Lakukan latihan singkat pada tipe ${TKA_QUESTION_TYPE_LABEL[priority.questionType]} dengan pembahasan bersama guru.`
        : "Belum ada jawaban yang bisa dianalisis. Ajak siswa menyelesaikan tes terlebih dahulu.";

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
            ← Kembali ke analitik tes
          </button>
          <h1 className="text-2xl font-semibold leading-tight text-[#111827]">
            Detail analisis siswa
          </h1>
          <p className="mt-2 text-base font-semibold text-[#111827]">
            {data.studentName}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {data.testTitle}
            {testDetail?.schoolName ? ` · ${testDetail.schoolName}` : ""}
            {testDetail?.schoolYear
              ? ` · Tahun ajaran ${testDetail.schoolYear}`
              : ""}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {data.status === "COMPLETED"
              ? `Selesai · Dikumpulkan pukul ${formatTkaTime(data.completedAt)}`
              : "Sedang mengerjakan · Dikumpulkan sebagian"}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            router.push(
              `${basePath}/manage-tka/${testId}/analytics/${attemptId}`,
            )
          }
          className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#4B5563] transition hover:bg-[#F8FAFC]"
        >
          Lihat detail jawaban
        </button>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Nilai akhir"
          value={`${data.score === undefined ? "-" : formatTkaNumber(data.score)} / 100`}
          subtitle="dari total 100"
        />
        <StatsCard
          title="Terjawab"
          value={`${data.answeredCount} / ${data.totalQuestions}`}
          subtitle={`${data.unansweredCount} soal kosong`}
        />
        <StatsCard
          title="Jawaban benar"
          value={`${data.correctCount} soal`}
          subtitle={`${formatTkaNumber(data.pointsPerQuestion)} poin per jawaban benar`}
        />
        <StatsCard
          title="Jawaban salah"
          value={`${data.wrongCount} soal`}
          subtitle="Tidak termasuk soal kosong"
        />
      </div>

      <div className="getmath-card p-5">
        <h2 className="text-base font-semibold text-[#111827]">
          Analisis emosi siswa
        </h2>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Deteksi emosi sistem selama tes ·{" "}
          {data.emotionSummary.totalSamples} sampel
        </p>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-[#F8FAFC] p-4">
            <p className="text-xs text-[#9CA3AF]">
              Emosi dominan terdeteksi
            </p>
            <p className="mt-1 text-xl font-semibold text-[#111827]">
              {emotionRows.length > 0
                ? TKA_EMOTION_LABEL[dominantEmotion] ?? dominantEmotion
                : "Belum ada data"}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">
              {emotionTopThree ||
                "Sistem belum merekam sampel emosi pada sesi ini."}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              Pendampingan yang disarankan
            </p>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">
              {getEmotionGuidance(dominantEmotion, firstName)}
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs leading-5 text-[#9CA3AF]">
          Respons emosi tidak dinilai, bukan diagnosis, dan tidak memengaruhi
          hasil TKA.
        </p>
      </div>

      <TkaEmotionBreakdownSection testId={testId} attemptId={attemptId} />

      <div className="getmath-card p-5">
        <h2 className="text-base font-semibold text-[#111827]">
          Analisis jawaban
        </h2>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Rekap seluruh {data.totalQuestions} soal ·{" "}
          {formatTkaNumber(data.pointsPerQuestion)} poin per jawaban benar
        </p>

        <div className="mt-3 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipe soal</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
                <TableHead className="text-right">Benar</TableHead>
                <TableHead className="text-right">Salah</TableHead>
                <TableHead className="text-right">Kosong</TableHead>
                <TableHead className="text-right">Akurasi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {availableTypes.length === 0 && (
                <TableRow>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center text-sm text-[#9CA3AF]"
                  >
                    Belum ada soal pada tes ini.
                  </td>
                </TableRow>
              )}
              {availableTypes.map((summary) => (
                <TableRow key={summary.questionType}>
                  <TableCell>
                    {TKA_QUESTION_TYPE_LABEL[summary.questionType]}
                  </TableCell>
                  <TableCell className="text-right">
                    {summary.total}
                  </TableCell>
                  <TableCell className="text-right">
                    {summary.correct}
                  </TableCell>
                  <TableCell className="text-right">{summary.wrong}</TableCell>
                  <TableCell className="text-right">
                    {summary.unanswered}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatTkaNumber(summary.accuracy)}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <h3 className="mt-5 text-sm font-semibold text-[#111827]">
          Cuplikan jawaban per soal
        </h3>
        <div className="mt-2 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Soal</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead>Hasil</TableHead>
                <TableHead className="text-right">Poin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.questions.length === 0 && (
                <TableRow>
                  <td
                    colSpan={4}
                    className="px-4 py-6 text-center text-sm text-[#9CA3AF]"
                  >
                    Belum ada jawaban.
                  </td>
                </TableRow>
              )}
              {data.questions.slice(0, 3).map((question) => {
                const summary = getTkaResponseSummary(question);
                return (
                  <TableRow key={question.questionId}>
                    <TableCell className="max-w-[380px]">
                      <span className="font-semibold">
                        {question.questionNumber} ·{" "}
                      </span>
                      <MathText text={question.questionText} />
                    </TableCell>
                    <TableCell>
                      {TKA_QUESTION_TYPE_LABEL[question.questionType]}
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
                        {summary.statusLabel}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {summary.scoreLabel}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <p className="mt-3 text-xs text-[#9CA3AF]">
          Menampilkan {Math.min(3, data.questions.length)} dari{" "}
          {data.questions.length} soal · Rekap jawaban individual.
        </p>
      </div>

      <div className="getmath-card p-5">
        <h2 className="text-base font-semibold text-[#111827]">
          Rekomendasi tindak lanjut
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              Kekuatan
              {strength
                ? ` · ${TKA_QUESTION_TYPE_LABEL[strength.questionType]}`
                : ""}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">
              {strength
                ? `${strength.correct} dari ${strength.total} soal ${TKA_QUESTION_TYPE_LABEL[strength.questionType]} dijawab benar. Pertahankan latihan pemahaman konsep dasar.`
                : "Belum ada tipe soal yang dapat dievaluasi."}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              Prioritas
              {priority
                ? ` · ${TKA_QUESTION_TYPE_LABEL[priority.questionType]}`
                : ""}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">
              {priority
                ? describePriority(priority)
                : "Belum ada tipe soal yang perlu diprioritaskan."}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827]">
              Langkah berikutnya
            </p>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">
              {nextStep}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs leading-5 text-[#9CA3AF]">
          Saran awal untuk guru; sesuaikan melalui percakapan dengan siswa dan
          hasil pembahasan soal.
        </p>
      </div>
    </section>
  );
}
