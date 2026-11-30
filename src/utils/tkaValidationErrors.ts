import type { GsApiFieldError } from "@/libs/api/getsmart.types";
import type { TkaQuestionFieldErrors } from "@/utils/tka";

const QUESTION_PATH_RE = /^questions\[(\d+)\](?:\.|$)/;

export interface ParsedTkaValidationErrors {
  fieldMap: Record<string, string>;
  byQuestionIndex: Record<number, GsApiFieldError[]>;
  questionIndices: number[];
  firstErrorField?: string;
}

export function parseTkaValidationErrors(
  errors?: GsApiFieldError[],
): ParsedTkaValidationErrors {
  const fieldMap: Record<string, string> = {};
  const byQuestionIndex: Record<number, GsApiFieldError[]> = {};

  if (!errors?.length) {
    return { fieldMap, byQuestionIndex, questionIndices: [] };
  }

  for (const error of errors) {
    if (!fieldMap[error.field]) {
      fieldMap[error.field] = error.message;
    }
    const match = QUESTION_PATH_RE.exec(error.field);
    if (!match) continue;
    const questionIndex = Number(match[1]);
    if (!byQuestionIndex[questionIndex]) {
      byQuestionIndex[questionIndex] = [];
    }
    byQuestionIndex[questionIndex].push(error);
  }

  const questionIndices = Object.keys(byQuestionIndex)
    .map(Number)
    .sort((left, right) => left - right);

  return {
    fieldMap,
    byQuestionIndex,
    questionIndices,
    firstErrorField: errors[0]?.field,
  };
}

export function getTkaQuestionIndicesFromFieldMap(
  fieldMap: Record<string, string>,
): number[] {
  const indices = new Set<number>();
  for (const field of Object.keys(fieldMap)) {
    const match = QUESTION_PATH_RE.exec(field);
    if (match) indices.add(Number(match[1]));
  }
  return [...indices].sort((left, right) => left - right);
}

function isCorrectAnswerMessage(message: string): boolean {
  return /jawaban yang benar|kunci jawaban/i.test(message);
}

export function getTkaQuestionErrorsFromFieldMap(
  fieldMap: Record<string, string>,
  questionIndex: number,
): TkaQuestionFieldErrors {
  const errors: TkaQuestionFieldErrors = { options: {}, statements: {} };
  const prefix = `questions[${questionIndex}]`;
  const general: string[] = [];

  for (const [field, message] of Object.entries(fieldMap)) {
    if (!field.startsWith(prefix)) continue;
    const path = field.slice(prefix.length);

    if (
      !path ||
      path === ".id" ||
      path === ".questionNumber" ||
      path === ".questionType"
    ) {
      general.push(message);
      continue;
    }

    if (path === ".questionText") {
      errors.questionText = message;
      continue;
    }

    if (path === ".options") {
      if (isCorrectAnswerMessage(message)) {
        errors.correctAnswer = message;
      } else {
        general.push(message);
      }
      continue;
    }

    const optionTextMatch = /^\.options\[(\d+)\]\.optionText$/.exec(path);
    if (optionTextMatch) {
      errors.options[Number(optionTextMatch[1])] = message;
      continue;
    }

    if (/^\.options\[\d+\]/.test(path)) {
      if (isCorrectAnswerMessage(message)) {
        errors.correctAnswer = message;
      } else {
        general.push(message);
      }
      continue;
    }

    if (path === ".statements") {
      general.push(message);
      continue;
    }

    const statementTextMatch = /^\.statements\[(\d+)\]\.statementText$/.exec(
      path,
    );
    if (statementTextMatch) {
      const index = Number(statementTextMatch[1]);
      errors.statements[index] = {
        ...errors.statements[index],
        text: message,
      };
      continue;
    }

    const statementAnswerMatch = /^\.statements\[(\d+)\]\.isTrue$/.exec(path);
    if (statementAnswerMatch) {
      const index = Number(statementAnswerMatch[1]);
      errors.statements[index] = {
        ...errors.statements[index],
        answer: message,
      };
      continue;
    }

    general.push(message);
  }

  if (general.length > 0) {
    errors.general = [...new Set(general)].join(" ");
  }

  return errors;
}

export function mergeTkaQuestionFieldErrors(
  primary: TkaQuestionFieldErrors,
  secondary: TkaQuestionFieldErrors,
): TkaQuestionFieldErrors {
  const statements: TkaQuestionFieldErrors["statements"] = {};
  const statementIndices = new Set([
    ...Object.keys(primary.statements),
    ...Object.keys(secondary.statements),
  ]);
  for (const key of statementIndices) {
    const index = Number(key);
    const primaryStatement = primary.statements[index];
    const secondaryStatement = secondary.statements[index];
    const merged = {
      text: primaryStatement?.text ?? secondaryStatement?.text,
      answer: primaryStatement?.answer ?? secondaryStatement?.answer,
    };
    if (merged.text || merged.answer) {
      statements[index] = merged;
    }
  }

  const general = [
    primary.general,
    secondary.general,
  ].filter((message): message is string => Boolean(message));
  const uniqueGeneral = [...new Set(general)].join(" ");

  return {
    questionText: primary.questionText ?? secondary.questionText,
    correctAnswer: primary.correctAnswer ?? secondary.correctAnswer,
    general: uniqueGeneral || undefined,
    options: {
      ...secondary.options,
      ...primary.options,
    },
    statements,
  };
}

export function scrollToFirstTkaError(firstField?: string): void {
  if (!firstField || typeof document === "undefined") return;

  const exactSelector = `[data-error-field="${CSS.escape(firstField)}"]`;
  let target = document.querySelector<HTMLElement>(exactSelector);

  if (!target) {
    const match = QUESTION_PATH_RE.exec(firstField);
    if (match) {
      target = document.querySelector<HTMLElement>(
        `[data-error-question="${match[1]}"]`,
      );
    }
  }
  if (!target) return;

  target.scrollIntoView({ behavior: "smooth", block: "center" });

  const editable = target.matches("[contenteditable='true']")
    ? target
    : target.querySelector<HTMLElement>(
        "[contenteditable='true'], input, textarea, select",
      );
  const focusable =
    target.matches("input, textarea, select, button") ? target : editable;

  focusable?.focus({ preventScroll: true });
}
