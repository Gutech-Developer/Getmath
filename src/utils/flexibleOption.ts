import type {
  FlexibleAnswerInput,
  QuestionType,
  StatementAnswerInput,
} from "@/types/flexibleOption";

export interface FlexibleOptionLike {
  id: string;
  textAnswer?: string | null;
  isCorrect?: boolean;
}

export interface FlexibleStatementLike {
  id: string;
  statementText?: string | null;
  isTrue?: boolean;
}

export interface FlexibleQuestionLike {
  id?: string;
  variantId?: string;
  questionType?: QuestionType;
  options?: FlexibleOptionLike[];
  statements?: FlexibleStatementLike[];
}

export interface FlexibleAnswerState {
  selectedOptions: Record<string, string[]>;
  statementAnswers: Record<string, Record<string, boolean>>;
}

export function labelForOption(index: number): string {
  let label = "";
  let value = index;
  do {
    label = String.fromCharCode(65 + (value % 26)) + label;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return label;
}

export function getFlexibleQuestionType(
  question: { questionType?: QuestionType },
): QuestionType {
  return question.questionType ?? "MULTIPLE_CHOICE";
}

function questionKey(question: FlexibleQuestionLike): string {
  return question.id ?? question.variantId ?? "";
}

export function isFlexibleQuestionAnswered(
  question: FlexibleQuestionLike,
  state: FlexibleAnswerState,
): boolean {
  const key = questionKey(question);
  if (getFlexibleQuestionType(question) === "COMPLEX_TRUE_FALSE") {
    const answers = state.statementAnswers[key] ?? {};
    return (question.statements ?? []).length > 0
      ? (question.statements ?? []).every(
          (statement) => typeof answers[statement.id] === "boolean",
        )
      : Object.keys(answers).length > 0;
  }
  return (state.selectedOptions[key]?.length ?? 0) > 0;
}

export function buildFlexibleAnswer(
  question: FlexibleQuestionLike,
  state: FlexibleAnswerState,
): FlexibleAnswerInput {
  const key = questionKey(question);
  if (getFlexibleQuestionType(question) === "COMPLEX_TRUE_FALSE") {
    const answerMap = state.statementAnswers[key] ?? {};
    const statementAnswers: StatementAnswerInput[] = (
      question.statements ?? []
    ).flatMap((statement) =>
      typeof answerMap[statement.id] === "boolean"
        ? [{ statementId: statement.id, answer: answerMap[statement.id] }]
        : [],
    );
    return { statementAnswers };
  }

  return {
    selectedOptionIds: state.selectedOptions[key] ?? [],
  };
}

export function hasFlexibleAnswer(answer: FlexibleAnswerInput): boolean {
  return (
    (answer.selectedOptionIds?.length ?? 0) > 0 ||
    (answer.statementAnswers?.length ?? 0) > 0
  );
}

export function getSelectedOptionIds(question: {
  selectedOptionId?: string | null;
  selectedOptionIds?: string[];
}): string[] {
  if (question.selectedOptionIds?.length) return question.selectedOptionIds;
  return question.selectedOptionId ? [question.selectedOptionId] : [];
}

export function formatStatementAnswerLabel(
  answers: Array<{ statementId: string; orderNumber: number; answer?: boolean | null }>,
): string {
  if (answers.length === 0) return "Kosong";
  return answers
    .sort((left, right) => left.orderNumber - right.orderNumber)
    .map(
      (answer) =>
        `P${answer.orderNumber}:${
          answer.answer === true ? "B" : answer.answer === false ? "S" : "-"
        }`,
    )
    .join(", ");
}
