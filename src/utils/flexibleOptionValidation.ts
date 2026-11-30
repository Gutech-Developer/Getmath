import type { GsApiFieldError } from "@/libs/api/getsmart.types";

export interface FlexibleQuestionFieldErrors {
  textQuestion?: string;
  correctAnswer?: string;
  general?: string;
  options: Record<number, string>;
  statements: Record<number, { text?: string; answer?: string }>;
}

export interface ParsedFlexibleValidationErrors {
  fieldMap: Record<string, string>;
  byQuestionIndex: Record<number, GsApiFieldError[]>;
  byVariantIndex: Record<number, Record<number, GsApiFieldError[]>>;
  questionIndices: number[];
  firstErrorField?: string;
}

const QUESTION_PATH_RE = /^questions\[(\d+)\](?:\.|$)/;
const VARIANT_PATH_RE = /^questions\[(\d+)\]\.variants\[(\d+)\](?:\.|$)/;

export function parseFlexibleValidationErrors(
  errors?: GsApiFieldError[],
): ParsedFlexibleValidationErrors {
  const fieldMap: Record<string, string> = {};
  const byQuestionIndex: Record<number, GsApiFieldError[]> = {};
  const byVariantIndex: Record<number, Record<number, GsApiFieldError[]>> = {};

  for (const error of errors ?? []) {
    if (!fieldMap[error.field]) fieldMap[error.field] = error.message;
    const questionMatch = QUESTION_PATH_RE.exec(error.field);
    if (!questionMatch) continue;
    const questionIndex = Number(questionMatch[1]);
    (byQuestionIndex[questionIndex] ??= []).push(error);

    const variantMatch = VARIANT_PATH_RE.exec(error.field);
    if (variantMatch) {
      const variantIndex = Number(variantMatch[2]);
      const variants = (byVariantIndex[questionIndex] ??= {});
      (variants[variantIndex] ??= []).push(error);
    }
  }

  return {
    fieldMap,
    byQuestionIndex,
    byVariantIndex,
    questionIndices: Object.keys(byQuestionIndex)
      .map(Number)
      .sort((left, right) => left - right),
    firstErrorField: errors?.[0]?.field,
  };
}

function isCorrectAnswerMessage(message: string): boolean {
  return /jawaban yang benar|kunci jawaban|jawaban benar/i.test(message);
}

function collectQuestionErrors(
  errors: GsApiFieldError[],
  prefix: string,
): FlexibleQuestionFieldErrors {
  const result: FlexibleQuestionFieldErrors = { options: {}, statements: {} };
  const general: string[] = [];

  for (const error of errors) {
    if (!error.field.startsWith(prefix)) continue;
    const path = error.field.slice(prefix.length);

    if (!path || path === ".id" || path === ".questionNumber") {
      general.push(error.message);
      continue;
    }
    if (path === ".textQuestion") {
      result.textQuestion = error.message;
      continue;
    }
    if (path === ".questionType") {
      general.push(error.message);
      continue;
    }
    if (path === ".options") {
      if (isCorrectAnswerMessage(error.message)) {
        result.correctAnswer = error.message;
      } else {
        general.push(error.message);
      }
      continue;
    }
    const optionMatch = /^\.options\[(\d+)\]\.textAnswer$/.exec(path);
    if (optionMatch) {
      result.options[Number(optionMatch[1])] = error.message;
      continue;
    }
    if (/^\.options\[\d+\]/.test(path)) {
      if (isCorrectAnswerMessage(error.message)) {
        result.correctAnswer = error.message;
      } else {
        general.push(error.message);
      }
      continue;
    }
    if (path === ".statements") {
      general.push(error.message);
      continue;
    }
    const statementTextMatch =
      /^\.statements\[(\d+)\]\.statementText$/.exec(path);
    if (statementTextMatch) {
      const index = Number(statementTextMatch[1]);
      result.statements[index] = {
        ...result.statements[index],
        text: error.message,
      };
      continue;
    }
    const statementAnswerMatch = /^\.statements\[(\d+)\]\.isTrue$/.exec(path);
    if (statementAnswerMatch) {
      const index = Number(statementAnswerMatch[1]);
      result.statements[index] = {
        ...result.statements[index],
        answer: error.message,
      };
      continue;
    }
    general.push(error.message);
  }

  if (general.length > 0) result.general = [...new Set(general)].join(" ");
  return result;
}

export function getFlexibleQuestionErrors(
  parsed: ParsedFlexibleValidationErrors,
  questionIndex: number,
): FlexibleQuestionFieldErrors {
  return collectQuestionErrors(
    parsed.byQuestionIndex[questionIndex] ?? [],
    `questions[${questionIndex}]`,
  );
}

export function getFlexibleVariantErrors(
  parsed: ParsedFlexibleValidationErrors,
  questionIndex: number,
  variantIndex: number,
): FlexibleQuestionFieldErrors {
  return collectQuestionErrors(
    parsed.byVariantIndex[questionIndex]?.[variantIndex] ?? [],
    `questions[${questionIndex}].variants[${variantIndex}]`,
  );
}

export function hasFlexibleQuestionErrors(
  errors: FlexibleQuestionFieldErrors,
): boolean {
  return Boolean(
    errors.textQuestion ||
      errors.correctAnswer ||
      errors.general ||
      Object.keys(errors.options).length > 0 ||
      Object.keys(errors.statements).length > 0,
  );
}

export function getFlexibleQuestionErrorMessage(
  errors: FlexibleQuestionFieldErrors,
): string | undefined {
  return (
    errors.textQuestion ??
    errors.correctAnswer ??
    errors.general ??
    Object.values(errors.options)[0] ??
    Object.values(errors.statements).find((item) => item.text || item.answer)
      ?.text ??
    Object.values(errors.statements).find((item) => item.answer)?.answer
  );
}
