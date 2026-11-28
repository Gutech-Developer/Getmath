"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import CheckCircleIcon from "@/components/atoms/icons/CheckCircleIcon";
import ClockIcon from "@/components/atoms/icons/ClockIcon";
import { Badge } from "@/components/atoms/Badge";
import { TKA_EMOTION_LABEL } from "@/constant/tka";
import { GsApiError } from "@/libs/api";
import { useStudentTkaResult } from "@/services";
import { formatTkaDateTime, formatTkaNumber } from "@/utils/tka";

export default function TkaStudentResultTemplate({ testId }: { testId: string }) {
  const router = useRouter();
  const { data, isLoading, isError, error } = useStudentTkaResult(testId);

  useEffect(() => {
    if (error instanceof GsApiError && error.status === 400) {
      router.replace(`/student/tka/${testId}/exam`);
    }
  }, [error, router, testId]);

  if (isLoading) {
    return (
      <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
        Memuat hasil TKA...
      </div>
    );
  }

  if (isError || !data) {
    const status = error instanceof GsApiError ? error.status : undefined;
    return (
      <div className="getmath-card space-y-3 p-8 text-center text-sm text-rose-600">
        <p>
          {status === 404
            ? "Anda belum mengerjakan TKA ini."
            : error?.message ?? "Hasil TKA tidak ditemukan."}
        </p>
        <button
          type="button"
          onClick={() => router.push("/student/dashboard/tka")}
          className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
        >
          Kembali ke daftar TKA
        </button>
      </div>
    );
  }

  const score = formatTkaNumber(data.score);
  const firstName = data.studentName.split(" ")[0] ?? data.studentName;
  const correctPoints = formatTkaNumber(
    data.correctCount * data.pointsPerQuestion,
  );
  const emotionText = data.emotionRecorded
    ? `Selama tes, emosi dominan yang terdeteksi adalah ${
        TKA_EMOTION_LABEL[data.emotionDominant ?? "unknown"] ??
        data.emotionDominant
      } dari ${data.emotionTotalSamples} sampel. Data ini hanya dipakai untuk analisis proses belajar, bukan penilaian skor.`
    : "Tidak ada data emosi yang terekam pada sesi ini.";

  return (
    <section className="w-full space-y-4 py-2">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
          TKA / Selesai
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[#111827]">
          TKA selesai
        </h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          {data.studentName} · {data.schoolName}
        </p>
      </header>

      <div className="getmath-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#9CA3AF]">
            TKA
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#111827]">
            {data.title}
          </h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            {data.schoolName} · {data.schoolYear ?? "-"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#4B5563]">
          <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
            {data.totalQuestions} soal
          </span>
          <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
            {data.durationMinutes} menit
          </span>
          <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
            Total 100
          </span>
          <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
            {data.pointsPerQuestion} poin/soal
          </span>
        </div>
      </div>

      <div className="getmath-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Jawaban terkumpul
            </span>
            <h2 className="mt-3 text-2xl font-semibold text-[#111827]">
              Terima kasih, {firstName}.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#4B5563]">
              Jawabanmu telah dikumpulkan dan akan dianalisis. Kamu dapat
              mengunduh jawaban setelah tes selesai.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                Dikumpulkan {formatTkaDateTime(data.completedAt)}
              </span>
              <Badge
                variant={
                  data.submissionType === "MANUAL" ? "success" : "warning"
                }
              >
                {data.submissionType === "MANUAL"
                  ? "Dikumpulkan Manual"
                  : "Otomatis (Waktu Habis)"}
              </Badge>
            </div>
          </div>

          <div className="min-w-[180px] rounded-2xl bg-emerald-50 p-5 text-center">
            <p className="text-xs font-semibold text-emerald-700">
              Nilai akhir
            </p>
            <p className="mt-1 text-5xl font-bold text-emerald-800">{score}</p>
            <p className="mt-1 text-xs text-emerald-700">dari total 100</p>
            <p className="mt-1 text-[11px] text-emerald-700">
              {data.correctCount} benar · {data.wrongCount} salah ·{" "}
              {data.unansweredCount} kosong
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-sm font-semibold text-emerald-800">Benar</p>
          <p className="mt-2 text-3xl font-bold text-emerald-800">
            {data.correctCount} soal
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Mendapat {correctPoints} poin
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
          <p className="text-sm font-semibold text-rose-800">Salah</p>
          <p className="mt-2 text-3xl font-bold text-rose-800">
            {data.wrongCount} soal
          </p>
          <p className="mt-1 text-xs text-rose-700">
            {formatTkaNumber(data.wrongCount * data.pointsPerQuestion)} poin
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm font-semibold text-amber-800">Tidak dijawab</p>
          <p className="mt-2 text-3xl font-bold text-amber-800">
            {data.unansweredCount} soal
          </p>
          <p className="mt-1 text-xs text-amber-700">
            {formatTkaNumber(data.unansweredCount * data.pointsPerQuestion)}{" "}
            poin
          </p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="getmath-card p-5">
          <h2 className="text-base font-semibold text-[#111827]">
            Ringkasan penilaian
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4B5563]">
            {data.totalQuestions} soal dengan bobot {data.pointsPerQuestion}{" "}
            poin/soal. Skor akhir dihitung dari jumlah jawaban benar dan
            dibulatkan ke skala 0–100. Jawaban kosong bernilai 0.
          </p>
          <div className="mt-3 space-y-1.5 text-sm text-[#4B5563]">
            <div className="flex items-center justify-between gap-2">
              <span>Waktu mulai</span>
              <span className="font-semibold text-[#111827]">
                {formatTkaDateTime(data.startedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Waktu selesai</span>
              <span className="font-semibold text-[#111827]">
                {formatTkaDateTime(data.completedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>NIS</span>
              <span className="font-semibold text-[#111827]">
                {data.nis ?? "-"}
              </span>
            </div>
          </div>
          {data.unansweredQuestionNumbers.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {data.unansweredQuestionNumbers.map((number) => (
                <span
                  key={number}
                  className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-rose-50 px-2 text-xs font-semibold text-rose-700"
                >
                  {number}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="getmath-card p-5">
          <h2 className="text-base font-semibold text-[#111827]">
            Log emosi
          </h2>
          <div className="mt-3 flex items-start gap-3 rounded-2xl bg-[#F8FAFC] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lottie-teal">
              <ClockIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">
                {data.emotionRecorded
                  ? TKA_EMOTION_LABEL[
                      data.emotionDominant ?? "unknown"
                    ] ?? data.emotionDominant
                  : "Tidak terekam"}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                {emotionText}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#9CA3AF]">
            Status emosi tidak memengaruhi nilai. Data ini hanya digunakan
            untuk evaluasi pengalaman belajar.
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => router.push("/student/dashboard/tka")}
          className="rounded-xl bg-lottie-teal px-5 py-3 text-sm font-semibold text-white"
        >
          Kembali ke menu TKA
        </button>
      </div>
    </section>
  );
}
