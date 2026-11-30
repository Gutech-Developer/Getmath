import type {
  SaveTKAAnswerInput,
  TKAStudentQuestionDTO,
} from "@/types/tka";

export interface TkaExamAnswerState {
  selectedOptions: Record<string, string[]>;
  statementAnswers: Record<string, Record<string, boolean>>;
  doubtful: Record<string, boolean>;
}

export function isTkaQuestionAnswered(
  question: TKAStudentQuestionDTO,
  state: Pick<TkaExamAnswerState, "selectedOptions" | "statementAnswers">,
): boolean {
  if (question.questionType === "COMPLEX_TRUE_FALSE") {
    return (
      Object.keys(state.statementAnswers[question.id] ?? {}).length > 0
    );
  }
  return (state.selectedOptions[question.id]?.length ?? 0) > 0;
}

export function buildTkaQuestionAnswer(
  question: TKAStudentQuestionDTO,
  state: TkaExamAnswerState,
): SaveTKAAnswerInput {
  const isDoubtful = Boolean(state.doubtful[question.id]);

  if (question.questionType === "COMPLEX_TRUE_FALSE") {
    const entries = Object.entries(
      state.statementAnswers[question.id] ?? {},
    )
      .filter(([, value]) => typeof value === "boolean")
      .map(([statementId, isTrue]) => ({ statementId, isTrue }));

    return {
      questionId: question.id,
      statementAnswers: entries,
      isDoubtful,
    };
  }

  return {
    questionId: question.id,
    selectedOptionIds: state.selectedOptions[question.id] ?? [],
    isDoubtful,
  };
}

export function buildTkaSaveAnswerPayload(
  question: TKAStudentQuestionDTO,
  state: TkaExamAnswerState,
  includeAnswer: boolean,
): SaveTKAAnswerInput {
  if (!includeAnswer) {
    return {
      questionId: question.id,
      isDoubtful: Boolean(state.doubtful[question.id]),
    };
  }
  return buildTkaQuestionAnswer(question, state);
}

export function buildTkaSubmitAnswers(
  questions: TKAStudentQuestionDTO[],
  state: TkaExamAnswerState,
  touchedQuestionIds: ReadonlySet<string>,
): SaveTKAAnswerInput[] {
  return questions
    .map((question) => {
      const answer = buildTkaQuestionAnswer(question, state);
      const hasAnswer =
        (answer.selectedOptionIds?.length ?? 0) > 0 ||
        (answer.statementAnswers?.length ?? 0) > 0;
      if (
        !hasAnswer &&
        !answer.isDoubtful &&
        !touchedQuestionIds.has(question.id)
      ) {
        return null;
      }
      return answer;
    })
    .filter((answer): answer is SaveTKAAnswerInput => answer !== null);
}
