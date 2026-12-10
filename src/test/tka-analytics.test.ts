import { describe, expect, it } from "vitest";

import type {
  EmotionInput,
  TKAQuestionDetailForTeacher,
  TKAStudentAttemptDetailResponse,
} from "@/types/tka";
import {
  buildTkaAnalyticsExportQuery,
  buildTkaAttemptCsv,
  buildTkaEmotionBucketInput,
  formatTkaDurationMs,
  formatTkaNumberList,
  getTkaEmotionBreakdown,
  getTkaResponseSummary,
  getTkaSubmissionTypeLabel,
  summarizeTkaQuestionTypes,
} from "@/utils/tka";
import { parseExportFilename } from "@/utils/download";

const multipleChoice: TKAQuestionDetailForTeacher = {
  questionId: "q-1",
  questionNumber: 1,
  questionType: "MULTIPLE_CHOICE",
  questionText: "2x + 3 = 11",
  answerStatus: "CORRECT",
  isAnswered: true,
  isCorrect: true,
  isDoubtful: false,
  pointsEarned: 5,
  maxPoints: 5,
  selectedOptionIds: ["opt-c"],
  statementAnswers: [],
  options: [
    {
      id: "opt-a",
      tkaQuestionId: "q-1",
      orderNumber: 1,
      label: "A",
      optionText: "2",
      isCorrect: false,
    },
    {
      id: "opt-c",
      tkaQuestionId: "q-1",
      orderNumber: 3,
      label: "C",
      optionText: "4",
      isCorrect: true,
    },
  ],
};

const mcma: TKAQuestionDetailForTeacher = {
  questionId: "q-11",
  questionNumber: 11,
  questionType: "MCMA",
  questionText: "Bilangan prima",
  answerStatus: "WRONG",
  isAnswered: true,
  isCorrect: false,
  isDoubtful: false,
  pointsEarned: 0,
  maxPoints: 5,
  selectedOptionIds: ["opt-b"],
  statementAnswers: [],
  options: [
    {
      id: "opt-b",
      tkaQuestionId: "q-11",
      orderNumber: 2,
      label: "B",
      optionText: "9",
      isCorrect: false,
    },
    {
      id: "opt-c",
      tkaQuestionId: "q-11",
      orderNumber: 3,
      label: "C",
      optionText: "11",
      isCorrect: true,
    },
  ],
};

const complexTrueFalse: TKAQuestionDetailForTeacher = {
  questionId: "q-17",
  questionNumber: 17,
  questionType: "COMPLEX_TRUE_FALSE",
  questionText: "Pernyataan bilangan prima",
  answerStatus: "UNANSWERED",
  isAnswered: false,
  isCorrect: false,
  isDoubtful: false,
  pointsEarned: 0,
  maxPoints: 5,
  selectedOptionIds: [],
  statementAnswers: [{ statementId: "s-1", isTrue: true }],
  statements: [
    {
      id: "s-1",
      tkaQuestionId: "q-17",
      orderNumber: 1,
      statementText: "2 bilangan prima",
      isTrue: true,
    },
    {
      id: "s-2",
      tkaQuestionId: "q-17",
      orderNumber: 2,
      statementText: "9 bilangan prima",
      isTrue: false,
    },
  ],
};

describe("TKA analytics helpers", () => {
  it("builds export query only from active filters", () => {
    expect(buildTkaAnalyticsExportQuery()).toBe("");
    expect(buildTkaAnalyticsExportQuery({ status: "ALL" })).toBe("");
    expect(buildTkaAnalyticsExportQuery({ search: "  Budi  " })).toBe(
      "?search=Budi",
    );
    expect(
      buildTkaAnalyticsExportQuery({
        status: "COMPLETED",
        search: "Andi",
      }),
    ).toBe("?status=COMPLETED&search=Andi");
  });

  it("formats attempt duration from milliseconds", () => {
    expect(formatTkaDurationMs(undefined)).toBe("-");
    expect(formatTkaDurationMs(5_000)).toBe("00:05");
    expect(formatTkaDurationMs(65_000)).toBe("01:05");
    expect(formatTkaDurationMs(-1_000)).toBe("00:00");
  });

  it("maps submission type labels", () => {
    expect(getTkaSubmissionTypeLabel("MANUAL")).toBe("Manual");
    expect(getTkaSubmissionTypeLabel("AUTO_TIMEOUT")).toBe(
      "Otomatis (Waktu Habis)",
    );
    expect(getTkaSubmissionTypeLabel(undefined)).toBe("-");
  });

  it("formats question number lists in Indonesian", () => {
    expect(formatTkaNumberList([])).toBe("tidak ada");
    expect(formatTkaNumberList([19])).toBe("19");
    expect(formatTkaNumberList([20, 8, 14, 17])).toBe("8, 14, 17 dan 20");
  });

  it("breaks emotion distribution down into counts and percentages", () => {
    const rows = getTkaEmotionBreakdown(
      {
        neutral: 0.5,
        happy: 0.25,
        sad: 0.25,
        angry: 0,
        fearful: 0,
        disgusted: 0,
        surprised: 0,
        unknown: 0,
      },
      28,
    );
    expect(rows.find((row) => row.key === "neutral")).toEqual({
      key: "neutral",
      count: 14,
      percentage: 50,
    });
    expect(rows.find((row) => row.key === "happy")).toEqual({
      key: "happy",
      count: 7,
      percentage: 25,
    });
  });

  it("builds emotion bucket payload with question and skips empty windows", () => {
    const emotion: EmotionInput = {
      mode: "neutral",
      distribution: {
        neutral: 1,
        happy: 0,
        sad: 0,
        angry: 0,
        fearful: 0,
        disgusted: 0,
        surprised: 0,
        unknown: 0,
      },
      sampleCount: 10,
      durationMs: 5_000,
    };

    expect(buildTkaEmotionBucketInput(emotion, "q-1")).toEqual({
      emotion,
      questionId: "q-1",
    });
    expect(buildTkaEmotionBucketInput(emotion)).toEqual({ emotion });
    expect(
      buildTkaEmotionBucketInput({ ...emotion, sampleCount: 0 }),
    ).toBeNull();
    expect(
      buildTkaEmotionBucketInput({
        ...emotion,
        distribution: {
          neutral: 0,
          happy: 0,
          sad: 0,
          angry: 0,
          fearful: 0,
          disgusted: 0,
          surprised: 0,
          unknown: 0,
        },
      }),
    ).toBeNull();
  });

  it("summarizes student response versus answer key", () => {
    expect(getTkaResponseSummary(multipleChoice)).toMatchObject({
      studentResponse: "C · 4",
      answerKey: "C · 4",
      statusLabel: "Benar",
      scoreLabel: "5 / 5",
    });
    expect(getTkaResponseSummary(mcma)).toMatchObject({
      studentResponse: "B · 9",
      answerKey: "C · 11",
      statusLabel: "Salah",
      scoreLabel: "0 / 5",
    });
    expect(getTkaResponseSummary(complexTrueFalse)).toMatchObject({
      studentResponse: "Benar, -",
      answerKey: "Benar, Salah",
      statusLabel: "Tidak dijawab",
      scoreLabel: "0 / 5",
    });
  });

  it("summarizes accuracy per question type", () => {
    const summary = summarizeTkaQuestionTypes([
      multipleChoice,
      mcma,
      complexTrueFalse,
    ]);
    expect(summary.find((row) => row.questionType === "MULTIPLE_CHOICE"))
      .toMatchObject({
        total: 1,
        correct: 1,
        wrong: 0,
        unanswered: 0,
        accuracy: 100,
      });
    expect(summary.find((row) => row.questionType === "MCMA")).toMatchObject({
      total: 1,
      correct: 0,
      wrong: 1,
      unanswered: 0,
      accuracy: 0,
    });
    expect(
      summary.find((row) => row.questionType === "COMPLEX_TRUE_FALSE"),
    ).toMatchObject({
      total: 1,
      correct: 0,
      wrong: 0,
      unanswered: 1,
      accuracy: 0,
    });
  });

  it("parses Excel export filename from Content-Disposition", () => {
    expect(
      parseExportFilename(
        `attachment; filename="Analitik_TKA_Matematika.xlsx"; filename*=UTF-8''Analitik_TKA_Matematika%20Kelas%20IX.xlsx`,
        "fallback.xlsx",
      ),
    ).toBe("Analitik_TKA_Matematika Kelas IX.xlsx");
    expect(
      parseExportFilename(
        'attachment; filename="Analitik_TKA_Matematika.xlsx"',
        "fallback.xlsx",
      ),
    ).toBe("Analitik_TKA_Matematika.xlsx");
    expect(parseExportFilename(null, "fallback.xlsx")).toBe("fallback.xlsx");
  });

  it("builds a downloadable CSV with answers and emotion summary", () => {
    const attempt = {
      attemptId: "attempt-1",
      tkaTestId: "test-1",
      testTitle: "TKA Matematika",
      studentId: "student-1",
      studentName: "Andi Pratama",
      nis: "202600123",
      status: "COMPLETED",
      startedAt: "2026-04-08T02:00:00.000Z",
      completedAt: "2026-04-08T02:52:00.000Z",
      submissionType: "MANUAL",
      score: 75,
      totalQuestions: 2,
      pointsPerQuestion: 5,
      answeredCount: 1,
      correctCount: 1,
      wrongCount: 0,
      unansweredCount: 1,
      emotionSummary: {
        hasEmotionData: true,
        totalBuckets: 1,
        totalSamples: 28,
        totalDurationMs: 60_000,
        participantsWithEmotion: 1,
        dominant: "neutral",
        dominantEmotion: "neutral",
        proportions: [
          { label: "neutral", percentage: 65 },
          { label: "happy", percentage: 20 },
          { label: "sad", percentage: 10 },
          { label: "surprised", percentage: 5 },
        ],
        distribution: {
          neutral: 0.65,
          happy: 0.2,
          sad: 0.1,
          angry: 0,
          fearful: 0,
          disgusted: 0,
          surprised: 0.05,
          unknown: 0,
        },
      },
      questions: [multipleChoice, complexTrueFalse],
    } as TKAStudentAttemptDetailResponse;

    const csv = buildTkaAttemptCsv(attempt);
    expect(csv).toContain('"Siswa","Nama","Andi Pratama"');
    expect(csv).toContain('"Emosi","Netral"');
    expect(csv).toContain('"Soal 1","Respons siswa","C · 4"');
    expect(csv).toContain('"Soal 17","Hasil","Tidak dijawab"');
  });
});
