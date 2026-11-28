/**
 * GetSmart API — Diagnostic Test Types
 */

import type {
  GsPaginationMeta,
  GsPaginationParams,
} from "./gs-course";
import type { QuestionType } from "./flexibleOption";

export type { GsPaginationMeta, GsPaginationParams, QuestionType };

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface GsTestOption {
  id: string;
  questionId?: string;
  testQuestionId?: string;
  orderNumber?: number;
  option: string;
  textAnswer: string | null;
  imageAnswerUrl?: string | null;
  isCorrect: boolean;
}

export interface GsTestQuestionStatement {
  id: string;
  testQuestionId?: string;
  orderNumber?: number;
  statementText: string;
  isTrue: boolean;
}

export interface GsTestQuestionDiscussion {
  id?: string;
  questionId?: string;
  textDiscussion: string | null;
}

export interface GsTestQuestion {
  id: string;
  diagnosticTestId?: string;
  questionNumber: number;
  questionType?: QuestionType;
  textQuestion: string | null;
  imageQuestionUrl?: string | null;
  pembahasan?: string;
  options?: GsTestOption[];
  statements?: GsTestQuestionStatement[];
  discussion?: GsTestQuestionDiscussion | null;
}

export interface GsDiagnosticTest {
  id: string;
  teacherId: string;
  teacherName?: string;
  testName: string;
  description: string | null;
  durationMinutes: number;
  passingScore: number;
  totalQuestions?: number;
  questions?: GsTestQuestion[];
  createdAt: string;
  updatedAt: string;
}

// ─── Paginated result ─────────────────────────────────────────────────────────

export interface GsPaginatedDiagnosticTests {
  diagnosticTests: GsDiagnosticTest[];
  pagination: GsPaginationMeta;
}

// ─── Input: Create / Update ───────────────────────────────────────────────────

export interface GsCreateTestOptionInput {
  id?: string;
  option?: string;
  textAnswer: string;
  imageAnswerUrl?: string;
  isCorrect: boolean;
}

export interface GsCreateTestStatementInput {
  id?: string;
  statementText: string;
  isTrue: boolean;
}

export interface GsCreateTestQuestionDiscussionInput {
  textDiscussion?: string;
}

export interface GsCreateTestQuestionInput {
  id?: string;
  questionNumber: number;
  questionType?: QuestionType;
  textQuestion?: string;
  imageQuestionUrl?: string;
  pembahasan?: string;
  options?: GsCreateTestOptionInput[];
  statements?: GsCreateTestStatementInput[];
  discussion?: GsCreateTestQuestionDiscussionInput;
}

export interface GsCreateDiagnosticTestInput {
  testName: string;
  description: string | null;
  durationMinutes: number;
  passingScore: number;
  questions: GsCreateTestQuestionInput[];
  teacherId?: string;
}

export interface GsUpsertTestOptionInput extends GsCreateTestOptionInput {
  id?: string;
}

export interface GsUpsertTestQuestionInput extends GsCreateTestQuestionInput {
  id?: string;
}

export type GsUpsertTestStatementInput = GsCreateTestStatementInput;

export interface GsUpdateDiagnosticTestInput {
  testName?: string;
  description?: string | null;
  durationMinutes?: number;
  passingScore?: number;
  questions?: GsUpsertTestQuestionInput[];
  teacherId?: string;
}
