export type QuestionType =
  | "MULTIPLE_CHOICE"
  | "MCMA"
  | "COMPLEX_TRUE_FALSE";

export type PackageLabel = "A" | "B" | "C";

export interface StatementAnswerInput {
  statementId: string;
  answer: boolean;
}

export interface FlexibleAnswerInput {
  selectedOptionId?: string;
  selectedOptionIds?: string[];
  statementAnswers?: StatementAnswerInput[];
}
