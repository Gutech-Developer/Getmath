import { describe, expect, it } from "vitest";
import type { TKAStudentQuestionDTO } from "@/types/tka";
import {
  buildTkaQuestionAnswer,
  buildTkaSaveAnswerPayload,
  buildTkaSubmitAnswers,
  isTkaQuestionAnswered,
  type TkaExamAnswerState,
} from "@/utils/tkaExam";

function question(
  overrides: Partial<TKAStudentQuestionDTO> = {},
): TKAStudentQuestionDTO {
  return {
    id: "q1",
    questionNumber: 1,
    questionType: "MULTIPLE_CHOICE",
    questionText: "Soal",
    options: [
      { id: "opt-a", orderNumber: 1, label: "A", optionText: "A" },
      { id: "opt-b", orderNumber: 2, label: "B", optionText: "B" },
    ],
    ...overrides,
  };
}

function state(overrides: Partial<TkaExamAnswerState> = {}): TkaExamAnswerState {
  return {
    selectedOptions: {},
    statementAnswers: {},
    doubtful: {},
    ...overrides,
  };
}

describe("TKA exam answer helpers", () => {
  it("builds full answers for multiple choice and complex true/false", () => {
    expect(
      buildTkaQuestionAnswer(
        question(),
        state({ selectedOptions: { q1: ["opt-b"] }, doubtful: { q1: true } }),
      ),
    ).toEqual({
      questionId: "q1",
      selectedOptionIds: ["opt-b"],
      isDoubtful: true,
    });

    expect(
      buildTkaQuestionAnswer(
        question({ id: "q2", questionType: "COMPLEX_TRUE_FALSE" }),
        state({
          statementAnswers: {
            q2: { "stmt-1": true, "stmt-2": false },
          },
        }),
      ),
    ).toEqual({
      questionId: "q2",
      statementAnswers: [
        { statementId: "stmt-1", isTrue: true },
        { statementId: "stmt-2", isTrue: false },
      ],
      isDoubtful: false,
    });
  });

  it("omits answer fields when only toggling doubtful", () => {
    expect(
      buildTkaSaveAnswerPayload(
        question(),
        state({ selectedOptions: { q1: ["opt-a"] }, doubtful: { q1: true } }),
        false,
      ),
    ).toEqual({ questionId: "q1", isDoubtful: true });
  });

  it("includes touched cleared answers on submit but skips untouched empties", () => {
    const questions = [
      question({ id: "answered" }),
      question({ id: "untouched" }),
      question({ id: "cleared" }),
      question({ id: "doubtful" }),
    ];
    const answers = buildTkaSubmitAnswers(
      questions,
      state({
        selectedOptions: {
          answered: ["opt-a"],
          cleared: [],
        },
        doubtful: { doubtful: true },
      }),
      new Set(["answered", "cleared"]),
    );

    expect(answers).toEqual([
      {
        questionId: "answered",
        selectedOptionIds: ["opt-a"],
        isDoubtful: false,
      },
      {
        questionId: "cleared",
        selectedOptionIds: [],
        isDoubtful: false,
      },
      {
        questionId: "doubtful",
        selectedOptionIds: [],
        isDoubtful: true,
      },
    ]);
  });

  it("detects answered questions for options and statements", () => {
    expect(
      isTkaQuestionAnswered(question(), state({ selectedOptions: {} })),
    ).toBe(false);
    expect(
      isTkaQuestionAnswered(
        question(),
        state({ selectedOptions: { q1: ["opt-a"] } }),
      ),
    ).toBe(true);
    expect(
      isTkaQuestionAnswered(
        question({ id: "q2", questionType: "COMPLEX_TRUE_FALSE" }),
        state({ statementAnswers: { q2: { "stmt-1": true } } }),
      ),
    ).toBe(true);
  });
});
