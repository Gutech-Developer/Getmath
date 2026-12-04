import type { EmotionInput } from "@/libs/emotion/types";
import type {
  TKAAnalyticsExportQuery,
  TKAQuestionInput,
  TKAQuestionType,
  TKAStatus,
  TKASubmissionType,
} from "@/types/tka";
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
