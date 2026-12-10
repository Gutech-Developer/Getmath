import type { EmotionInput, EmotionLabel } from "@/libs/emotion/types";
import type {
  EmotionDistribution,
  SubmitTKAEmotionBucketInput,
  TKAAnalyticsExportQuery,
  TKAQuestionDetailForTeacher,
  TKAQuestionInput,
  TKAQuestionType,
  TKAStatus,
  TKAStudentAttemptDetailResponse,
  TKASubmissionType,
} from "@/types/tka";
import { TKA_EMOTION_LABEL } from "@/constant/tka";
import { formatDiagnosticTime } from "./classDiagnosis";

const DISALLOWED_MOBILE_UA_TOKENS = [
  "iphone",
  "ipad",
  "ipod",
  "android",
  "mobile",
  "tablet",
  "windows phone",
  "blackberry",
  "opera mini",
];

export function isMobileOrTabletUserAgent(userAgent?: string | null): boolean {
  const value = userAgent?.trim().toLowerCase();
  if (!value) return false;
  return DISALLOWED_MOBILE_UA_TOKENS.some((token) => value.includes(token));
}

export function isTkaDeviceBlockedMessage(
  message?: string | null,
): boolean {
  const value = message?.toLowerCase();
  if (!value) return false;
  return value.includes("ponsel") || value.includes("tablet");
}

export function formatTkaNumber(value: number, digits = 2): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(digits);
}

export function formatTkaDurationMs(durationMs?: number | null): string {
  if (durationMs === undefined || durationMs === null) return "-";
  return formatDiagnosticTime(Math.max(0, Math.round(durationMs / 1000)));
}

export function getTkaSubmissionTypeLabel(
  submissionType?: TKASubmissionType | null,
): string {
  if (submissionType === "MANUAL") return "Manual";
  if (submissionType === "AUTO_TIMEOUT") return "Otomatis (Waktu Habis)";
  return "-";
}

export function buildTkaAnalyticsExportQuery(
  params?: TKAAnalyticsExportQuery,
): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  if (params.status && params.status !== "ALL") {
    searchParams.set("status", params.status);
  }
  if (params.search?.trim()) {
    searchParams.set("search", params.search.trim());
  }
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

export function getScoreBucketLabel(
  score: number,
): "0-25" | "26-50" | "51-75" | "76-100" {
  if (score <= 25) return "0-25";
  if (score <= 50) return "26-50";
  if (score <= 75) return "51-75";
  return "76-100";
}

export function computeServerOffsetMs(
  effectiveDeadlineAt: string,
  remainingSeconds: number,
  nowMs = Date.now(),
): number {
  const deadlineMs = new Date(effectiveDeadlineAt).getTime();
  if (!Number.isFinite(deadlineMs)) return 0;
  return deadlineMs - remainingSeconds * 1000 - nowMs;
}

export function shouldSendEmotionBucket(emotion: EmotionInput): boolean {
  if (emotion.sampleCount <= 0) return false;
  return Object.values(emotion.distribution).some((value) => value > 0);
}

/**
 * Menyiapkan payload bucket emosi; null jika window kosong / all-zero.
 * questionId hanya dilampirkan bila tersedia (GS-012).
 */
export function buildTkaEmotionBucketInput(
  emotion: EmotionInput,
  questionId?: string,
): SubmitTKAEmotionBucketInput | null {
  if (!shouldSendEmotionBucket(emotion)) return null;
  return questionId ? { emotion, questionId } : { emotion };
}

export type TkaQuestionDraftStatus = "empty" | "incomplete" | "complete";

export interface TkaQuestionDraftCheckable {
  questionType: TKAQuestionType;
  questionText: string;
  options?: Array<{ optionText: string; isCorrect: boolean }>;
  statements?: Array<{ statementText: string; isTrue: boolean | null }>;
}

/**
 * Converts editor HTML into plain text so blank paragraphs (e.g. "<p></p>")
 * are treated as empty, while math (data-latex) and images still count as
 * content.
 */
export function getTkaRichTextPlain(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(/<[^>]*\bdata-latex="([^"]*)"[^>]*>/g, " $1 ")
    .replace(/<img\b[^>]*>/gi, " [gambar] ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isTkaQuestionBlank(
  question: TkaQuestionDraftCheckable,
): boolean {
  if (getTkaRichTextPlain(question.questionText)) return false;
  return (
    (question.options ?? []).every(
      (option) => !getTkaRichTextPlain(option.optionText),
    ) &&
    (question.statements ?? []).every(
      (statement) => !getTkaRichTextPlain(statement.statementText),
    )
  );
}

export interface TkaQuestionFieldErrors {
  questionText?: string;
  general?: string;
  options: Record<number, string>;
  correctAnswer?: string;
  statements: Record<number, { text?: string; answer?: string }>;
}

export function getTkaQuestionFieldErrors(
  question: TkaQuestionDraftCheckable,
): TkaQuestionFieldErrors {
  const errors: TkaQuestionFieldErrors = { options: {}, statements: {} };

  if (!getTkaRichTextPlain(question.questionText)) {
    errors.questionText = "Konten soal wajib diisi.";
  }

  if (
    question.questionType === "MULTIPLE_CHOICE" ||
    question.questionType === "MCMA"
  ) {
    const isMcma = question.questionType === "MCMA";

    if ((question.statements?.length ?? 0) > 0) {
      errors.general = isMcma
        ? "Soal MCMA tidak boleh memiliki pernyataan Benar/Salah."
        : "Soal pilihan ganda tidak boleh memiliki pernyataan Benar/Salah.";
    }

    const options = question.options ?? [];
    if (options.length < 2) {
      errors.general ??= isMcma
        ? "Soal MCMA minimal memiliki 2 opsi."
        : "Soal pilihan ganda minimal memiliki 2 opsi.";
    }

    options.forEach((option, index) => {
      if (!getTkaRichTextPlain(option.optionText)) {
        errors.options[index] = "Opsi jawaban tidak boleh kosong.";
      }
    });

    const correctCount = options.filter((option) => option.isCorrect).length;
    if (isMcma) {
      if (correctCount < 1) {
        errors.correctAnswer = "Silakan pilih minimal 1 jawaban yang benar.";
      }
    } else if (correctCount === 0) {
      errors.correctAnswer = "Silakan pilih jawaban yang benar.";
    } else if (correctCount > 1) {
      errors.correctAnswer = "Pilih tepat 1 jawaban yang benar.";
    }

    return errors;
  }

  if (question.questionType === "COMPLEX_TRUE_FALSE") {
    if ((question.options?.length ?? 0) > 0) {
      errors.general =
        "Soal Benar/Salah tidak boleh memiliki opsi pilihan ganda.";
    }

    const statements = question.statements ?? [];
    if (statements.length < 1) {
      errors.general ??=
        "Soal Benar/Salah wajib memiliki minimal 1 pernyataan.";
    }

    statements.forEach((statement, index) => {
      const statementErrors: { text?: string; answer?: string } = {};
      if (!getTkaRichTextPlain(statement.statementText)) {
        statementErrors.text = "Teks pernyataan tidak boleh kosong.";
      }
      if (typeof statement.isTrue !== "boolean") {
        statementErrors.answer = "Pilih Benar atau Salah.";
      }
      if (statementErrors.text || statementErrors.answer) {
        errors.statements[index] = statementErrors;
      }
    });

    return errors;
  }

  errors.general = "Tipe soal tidak valid.";
  return errors;
}

export function hasTkaQuestionFieldErrors(
  errors: TkaQuestionFieldErrors,
): boolean {
  return Boolean(
    errors.questionText ||
      errors.general ||
      errors.correctAnswer ||
      Object.keys(errors.options).length > 0 ||
      Object.keys(errors.statements).length > 0,
  );
}

export function getTkaQuestionFirstErrorMessage(
  errors: TkaQuestionFieldErrors,
): string | null {
  if (errors.questionText) return errors.questionText;
  if (errors.general) return errors.general;

  const optionIndex = Object.keys(errors.options)[0];
  if (optionIndex !== undefined) return errors.options[Number(optionIndex)];

  if (errors.correctAnswer) return errors.correctAnswer;

  const statementIndex = Object.keys(errors.statements)[0];
  if (statementIndex !== undefined) {
    const statementErrors = errors.statements[Number(statementIndex)];
    return statementErrors.text ?? statementErrors.answer ?? null;
  }

  return null;
}

export function getTkaQuestionDraftStatus(
  question: TkaQuestionDraftCheckable,
): TkaQuestionDraftStatus {
  if (isTkaQuestionBlank(question)) return "empty";
  return hasTkaQuestionFieldErrors(getTkaQuestionFieldErrors(question))
    ? "incomplete"
    : "complete";
}

export function validateTkaQuestionDraft(
  question: TkaQuestionDraftCheckable,
): string | null {
  return getTkaQuestionFirstErrorMessage(getTkaQuestionFieldErrors(question));
}

export function validateTkaPublishGate(input: {
  status?: TKAStatus;
  questions?: TKAQuestionInput[];
  startAt?: string;
  endAt?: string;
}): string | null {
  if (input.status !== "AVAILABLE") return null;

  if (!input.questions?.length) {
    return "TKA tidak dapat dipublikasikan tanpa minimal 1 soal";
  }
  if (!input.startAt || !input.endAt) {
    return "Tanggal dan jam mulai serta selesai wajib diisi saat mempublikasikan TKA";
  }

  const startMs = new Date(input.startAt).getTime();
  const endMs = new Date(input.endAt).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return "Jadwal TKA tidak valid";
  }
  if (startMs >= endMs) {
    return "Waktu mulai harus lebih awal dari waktu selesai";
  }
  return null;
}

export function toIsoOrUndefined(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

export function toDateTimeLocalValue(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatTkaDateTime(value?: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatTkaTime(value?: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatTkaNumberList(numbers: number[]): string {
  const unique = [...new Set(numbers)].sort((a, b) => a - b);
  if (unique.length === 0) return "tidak ada";
  if (unique.length === 1) return String(unique[0]);
  return `${unique.slice(0, -1).join(", ")} dan ${unique[unique.length - 1]}`;
}

const TKA_EMOTION_ORDER: EmotionLabel[] = [
  "neutral",
  "happy",
  "sad",
  "angry",
  "fearful",
  "disgusted",
  "surprised",
  "unknown",
];

export interface TkaEmotionBreakdownRow {
  key: EmotionLabel;
  count: number;
  percentage: number;
}

export function getTkaEmotionBreakdown(
  distribution?: Partial<EmotionDistribution> | null,
  total = 0,
): TkaEmotionBreakdownRow[] {
  return TKA_EMOTION_ORDER.map((key) => {
    const fraction = Number(distribution?.[key] ?? 0);
    return {
      key,
      count: total > 0 ? Math.round(fraction * total) : 0,
      percentage: Math.round(fraction * 10000) / 100,
    };
  });
}

export interface TkaResponseSummary {
  studentResponse: string;
  answerKey: string;
  statusLabel: "Benar" | "Salah" | "Tidak dijawab";
  scoreLabel: string;
}

function summarizeOptions(
  options: TKAQuestionDetailForTeacher["options"],
  ids: Set<string>,
): string {
  const selected = (options ?? []).filter((option) => ids.has(option.id));
  if (selected.length === 0) return "-";
  return selected
    .map((option) => {
      const text = getTkaRichTextPlain(option.optionText);
      return text ? `${option.label} · ${text}` : option.label;
    })
    .join(", ");
}

export function getTkaResponseSummary(
  question: TKAQuestionDetailForTeacher,
): TkaResponseSummary {
  let studentResponse = "-";
  let answerKey = "-";

  if (question.questionType === "COMPLEX_TRUE_FALSE") {
    const statements = question.statements ?? [];
    const answerMap = new Map(
      question.statementAnswers.map((entry) => [
        entry.statementId,
        entry.isTrue,
      ]),
    );
    const studentParts = statements.map((statement) => {
      const answer = answerMap.get(statement.id);
      if (answer === undefined) return "-";
      return answer ? "Benar" : "Salah";
    });
    studentResponse = studentParts.some((part) => part !== "-")
      ? studentParts.join(", ")
      : "Tidak dijawab";
    answerKey = statements.length
      ? statements.map((statement) => (statement.isTrue ? "Benar" : "Salah")).join(", ")
      : "-";
  } else {
    const selectedIds = new Set(question.selectedOptionIds);
    studentResponse = question.isAnswered
      ? summarizeOptions(question.options, selectedIds)
      : "Tidak dijawab";
    answerKey = summarizeOptions(
      question.options,
      new Set(
        (question.options ?? [])
          .filter((option) => option.isCorrect)
          .map((option) => option.id),
      ),
    );
  }

  return {
    studentResponse,
    answerKey,
    statusLabel: !question.isAnswered
      ? "Tidak dijawab"
      : question.isCorrect
        ? "Benar"
        : "Salah",
    scoreLabel: `${formatTkaNumber(question.pointsEarned)} / ${formatTkaNumber(question.maxPoints)}`,
  };
}

export function buildTkaAttemptCsv(
  data: TKAStudentAttemptDetailResponse,
): string {
  const rows: string[][] = [];
  const push = (...cells: string[]) => rows.push(cells);

  push("Bagian", "Item", "Nilai");
  push("Siswa", "Nama", data.studentName);
  push("Siswa", "NIS", data.nis ?? "-");
  push("Tes", "Judul", data.testTitle);
  push("Tes", "Status", data.status === "COMPLETED" ? "Selesai" : "Sedang mengerjakan");
  push("Tes", "Waktu mulai", formatTkaDateTime(data.startedAt));
  push("Tes", "Waktu selesai", formatTkaDateTime(data.completedAt));
  push("Tes", "Nilai", data.score === undefined ? "-" : formatTkaNumber(data.score));
  push("Tes", "Benar", String(data.correctCount));
  push("Tes", "Salah", String(data.wrongCount));
  push("Tes", "Kosong", String(data.unansweredCount));

  getTkaEmotionBreakdown(
    data.emotionSummary.distribution,
    data.emotionSummary.totalSamples,
  )
    .filter((row) => row.percentage > 0)
    .forEach((row) => {
      push(
        "Emosi",
        TKA_EMOTION_LABEL[row.key],
        `${row.count} sampel (${formatTkaNumber(row.percentage)}%)`,
      );
    });

  data.questions.forEach((question) => {
    const summary = getTkaResponseSummary(question);
    const prefix = `Soal ${question.questionNumber}`;
    push(prefix, "Tipe", question.questionType);
    push(prefix, "Respons siswa", summary.studentResponse);
    push(prefix, "Kunci", summary.answerKey);
    push(prefix, "Hasil", summary.statusLabel);
    push(prefix, "Poin", summary.scoreLabel);
  });

  const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return `\uFEFF${rows
    .map((row) => row.map(escapeCell).join(","))
    .join("\r\n")}`;
}

export interface TkaQuestionTypeSummary {
  questionType: TKAQuestionType;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracy: number;
}

export function summarizeTkaQuestionTypes(
  questions: TKAQuestionDetailForTeacher[],
): TkaQuestionTypeSummary[] {
  const order: TKAQuestionType[] = [
    "MULTIPLE_CHOICE",
    "MCMA",
    "COMPLEX_TRUE_FALSE",
  ];

  return order.map((questionType) => {
    const items = questions.filter(
      (question) => question.questionType === questionType,
    );
    const unanswered = items.filter((question) => !question.isAnswered).length;
    const correct = items.filter((question) => question.isCorrect).length;
    const wrong = items.filter(
      (question) => question.isAnswered && !question.isCorrect,
    ).length;
    return {
      questionType,
      total: items.length,
      correct,
      wrong,
      unanswered,
      accuracy:
        items.length > 0
          ? Math.round((correct / items.length) * 10000) / 100
          : 0,
    };
  });
}
