"use client";

import { useState } from "react";
import MathText from "@/components/atoms/MathText";
import {
  TKA_ANSWER_STATUS_LABEL,
  TKA_EMOTION_BREAKDOWN_FILTER_LABEL,
  TKA_EMOTION_COLOR,
  TKA_EMOTION_LABEL,
  TKA_QUESTION_TYPE_LABEL,
} from "@/constant/tka";
import { useTkaStudentEmotionBreakdown } from "@/services";
import type {
  TKAAnswerStatus,
  TKAEmotionBreakdownCounts,
  TKAEmotionBreakdownFilter,
} from "@/types/tka";
import {
  formatTkaDurationMs,
  formatTkaNumber,
  getTkaEmotionBreakdown,
} from "@/utils/tka";

const EMOTION_FILTER_ORDER: TKAEmotionBreakdownFilter[] = [
  "ALL",
  "WRONG",
  "UNANSWERED",
  "WRONG_OR_UNANSWERED",
];

const ANSWER_STATUS_BADGE: Record<TKAAnswerStatus, string> = {
  CORRECT: "bg-emerald-50 text-emerald-700",
  WRONG: "bg-rose-50 text-rose-700",
  UNANSWERED: "bg-[#F1F5F9] text-[#64748B]",
};

function getFilterCount(
  counts: TKAEmotionBreakdownCounts | undefined,
  filter: TKAEmotionBreakdownFilter,
): number | undefined {
  if (!counts) return undefined;
  switch (filter) {
    case "ALL":
      return counts.total;
    case "WRONG":
      return counts.wrong;
    case "UNANSWERED":
      return counts.unanswered;
    case "WRONG_OR_UNANSWERED":
      return counts.wrongOrUnanswered;
  }
}

export default function TkaEmotionBreakdownSection({
  testId,
  attemptId,
  title = "Emosi per soal",
  description = "Pemetaan sampel emosi ke soal yang sedang dibuka siswa.",
}: {
  testId: string;
  attemptId: string;
  title?: string;
  description?: string;
}) {
  const [emotionFilter, setEmotionFilter] =
    useState<TKAEmotionBreakdownFilter>("ALL");
  const emotionBreakdown = useTkaStudentEmotionBreakdown(
    testId,
    attemptId,
    emotionFilter === "ALL" ? undefined : { status: emotionFilter },
  );
  const breakdown = emotionBreakdown.data;

  return (
    <div className="getmath-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#111827]">{title}</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">{description}</p>
        </div>
        {breakdown && (
          <span className="rounded-full bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#4B5563]">
            {breakdown.counts.questionsWithEmotion} dari{" "}
            {breakdown.counts.total} soal memiliki data emosi
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {EMOTION_FILTER_ORDER.map((filter) => {
          const count = getFilterCount(breakdown?.counts, filter);
          const active = emotionFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              aria-pressed={active}
              onClick={() => setEmotionFilter(filter)}
              className={
                active
                  ? "rounded-full border border-lottie-teal bg-lottie-teal px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#4B5563] transition hover:bg-[#F8FAFC]"
              }
            >
              {TKA_EMOTION_BREAKDOWN_FILTER_LABEL[filter]}
              {count !== undefined ? ` · ${count}` : ""}
            </button>
          );
        })}
      </div>

      {emotionBreakdown.isLoading ? (
        <p className="mt-4 text-sm text-[#9CA3AF]">
          Memuat emosi per soal...
        </p>
      ) : emotionBreakdown.isError ? (
        <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <p>
            {emotionBreakdown.error?.message ??
              "Gagal memuat breakdown emosi per soal."}
          </p>
          <button
            type="button"
            onClick={() => void emotionBreakdown.refetch()}
            className="mt-2 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-rose-700"
          >
            Coba lagi
          </button>
        </div>
      ) : !breakdown ? null : breakdown.items.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-[#F8FAFC] px-4 py-3 text-sm text-[#9CA3AF]">
          Tidak ada soal yang cocok dengan filter ini.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {breakdown.items.map((item) => {
            const rows = getTkaEmotionBreakdown(item.distribution)
              .filter((row) => row.percentage > 0)
              .sort((a, b) => b.percentage - a.percentage);
            const dominant = item.dominantEmotion;
            return (
              <div
                key={item.questionId}
                className="rounded-2xl border border-[#E5E7EB] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827]">
                      Soal {item.questionNumber} ·{" "}
                      {TKA_QUESTION_TYPE_LABEL[item.questionType]}
                    </p>
                    <div className="mt-1 line-clamp-2 text-xs leading-5 text-[#6B7280]">
                      <MathText text={item.questionText} />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${ANSWER_STATUS_BADGE[item.answerStatus]}`}
                    >
                      {TKA_ANSWER_STATUS_LABEL[item.answerStatus]}
                    </span>
                    <span className="text-[11px] font-medium text-[#9CA3AF]">
                      {formatTkaNumber(item.pointsEarned)} /{" "}
                      {formatTkaNumber(item.maxPoints)} poin
                    </span>
                  </div>
                </div>

                {item.hasEmotionData && dominant ? (
                  <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${TKA_EMOTION_COLOR[dominant]}1A`,
                            color: TKA_EMOTION_COLOR[dominant],
                          }}
                        >
                          Dominan: {TKA_EMOTION_LABEL[dominant]}
                        </span>
                        <span className="text-[11px] text-[#9CA3AF]">
                          {item.sampleCount} sampel ·{" "}
                          {formatTkaDurationMs(item.durationMs)}
                        </span>
                      </div>
                      <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-[#F1F5F9]">
                        {rows.map((row) => (
                          <span
                            key={row.key}
                            title={`${TKA_EMOTION_LABEL[row.key]} ${formatTkaNumber(row.percentage)}%`}
                            style={{
                              width: `${row.percentage}%`,
                              backgroundColor: TKA_EMOTION_COLOR[row.key],
                            }}
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#6B7280]">
                        {rows.slice(0, 3).map((row) => (
                          <span key={row.key}>
                            <i
                              className="mr-1 inline-block h-2 w-2 rounded-full align-middle"
                              style={{
                                backgroundColor: TKA_EMOTION_COLOR[row.key],
                              }}
                            />
                            {TKA_EMOTION_LABEL[row.key]}{" "}
                            {formatTkaNumber(row.percentage)}%
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs leading-5 text-[#6B7280]">
                      {item.diagnosticNote}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs text-[#9CA3AF]">
                    {item.diagnosticNote ||
                      "Data emosi tidak tersedia untuk soal ini"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-[#9CA3AF]">
        {breakdown?.disclaimer ??
          "Emosi hanya konteks pendampingan, bukan diagnosis psikologis atau penilaian hasil TKA."}
      </p>
    </div>
  );
}
