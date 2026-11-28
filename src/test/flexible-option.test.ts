import { describe, expect, it } from "vitest";
import {
  buildFlexibleAnswer,
  getSelectedOptionIds,
  isFlexibleQuestionAnswered,
  labelForOption,
} from "@/utils/flexibleOption";
import { parseFlexibleValidationErrors } from "@/utils/flexibleOptionValidation";

describe("flexible option helpers", () => {
  it("labels options after Z", () => {
    expect(labelForOption(0)).toBe("A");
    expect(labelForOption(25)).toBe("Z");
    expect(labelForOption(26)).toBe("AA");
    expect(labelForOption(27)).toBe("AB");
    expect(labelForOption(51)).toBe("AZ");
    expect(labelForOption(52)).toBe("BA");
  });

  it("builds single and multiple choice answers", () => {
    const question = {
      id: "q1",
      questionType: "MCMA" as const,
      options: [{ id: "a" }, { id: "b" }],
    };
    expect(
      buildFlexibleAnswer(question, {
        selectedOptions: { q1: ["a", "b"] },
        statementAnswers: {},
      }),
    ).toEqual({ selectedOptionIds: ["a", "b"] });
  });

  it("builds statement answers with the answer key", () => {
    const question = {
      id: "q1",
      questionType: "COMPLEX_TRUE_FALSE" as const,
      statements: [
        { id: "s1", isTrue: true },
        { id: "s2", isTrue: false },
      ],
    };
    const state = {
      selectedOptions: {},
      statementAnswers: { q1: { s1: true } },
    };
    expect(isFlexibleQuestionAnswered(question, state)).toBe(false);
    expect(buildFlexibleAnswer(question, state)).toEqual({
      statementAnswers: [{ statementId: "s1", answer: true }],
    });
  });

  it("supports legacy selectedOptionId", () => {
    expect(getSelectedOptionIds({ selectedOptionId: "legacy" })).toEqual([
      "legacy",
    ]);
    expect(
      getSelectedOptionIds({
        selectedOptionId: "legacy",
        selectedOptionIds: ["a", "b"],
      }),
    ).toEqual(["a", "b"]);
  });

  it("maps nested variant validation paths", () => {
    const parsed = parseFlexibleValidationErrors([
      {
        field: "questions[2].variants[1].options[0].textAnswer",
        message: "Opsi wajib diisi",
      },
      {
        field: "questions[0].statements[1].isTrue",
        message: "Kunci wajib diisi",
      },
    ]);
    expect(parsed.questionIndices).toEqual([0, 2]);
    expect(parsed.byVariantIndex[2]?.[1]).toHaveLength(1);
    expect(parsed.firstErrorField).toBe(
      "questions[2].variants[1].options[0].textAnswer",
    );
  });
});
