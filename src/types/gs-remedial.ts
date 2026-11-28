/**
 * GetSmart API — Remedial Test Types
 */

import { GsPaginationMeta } from "./gs-course";
import { GsTeacherBasic } from "./gs-course";
import type { QuestionType } from "./flexibleOption";

export interface GsRemedialOption {
  id: string;
  variantId?: string;
  orderNumber?: number;
  option: string;
  textAnswer?: string | null;
  imageAnswerUrl?: string | null;
  isCorrect: boolean;
}

export interface GsRemedialStatement {
  id: string;
  variantId?: string;
  orderNumber?: number;
  statementText: string;
  isTrue: boolean;
}

export interface GsRemedialVariant {
  id: string;
  remedialQuestionId?: string;
  packageLabel: string;
  questionType?: QuestionType;
  textQuestion?: string | null;
  imageQuestionUrl?: string | null;
  discussionText?: string | null;
  discussionVideoUrl?: string | null;
  options?: GsRemedialOption[];
  statements?: GsRemedialStatement[];
}

export interface GsRemedialQuestion {
  id: string;
  remedialTestId?: string;
  questionNumber: number;
  discussionText?: string | null;
  discussionVideoUrl?: string | null;
  discussionImageUrl?: string | null;
  variants: GsRemedialVariant[];
}

export interface GsRemedialTest {
  id: string;
  testName: string;
  description?: string | null;
  durationMinutes: number;
  passingScore: number;
  teacherId: string;
  teacherName?: string;
  teacher?: GsTeacherBasic;
  schoolId: string;
  questions?: GsRemedialQuestion[];
  totalQuestions?: number;
  createdAt: string;
  updatedAt: string;
}

export interface GsPaginatedRemedialTests {
  remedialTests: GsRemedialTest[];
  pagination: GsPaginationMeta;
}

// ─── Input Types ─────────────────────────────────────────────────────────────

export interface GsCreateRemedialOptionInput {
  id?: string;
  option?: string;
  textAnswer: string;
  imageAnswerUrl?: string;
  isCorrect: boolean;
}

export interface GsCreateRemedialStatementInput {
  id?: string;
  statementText: string;
  isTrue: boolean;
}

export interface GsCreateRemedialVariantInput {
  id?: string;
  packageLabel: string;
  questionType?: QuestionType;
  textQuestion?: string;
  imageQuestionUrl?: string;
  discussionText?: string;
  discussionVideoUrl?: string;
  options?: GsCreateRemedialOptionInput[];
  statements?: GsCreateRemedialStatementInput[];
}

export interface GsCreateRemedialQuestionInput {
  id?: string;
  questionNumber: number;
  discussionText?: string;
  discussionVideoUrl?: string;
  variants: GsCreateRemedialVariantInput[];
}

export interface GsCreateRemedialTestInput {
  testName: string;
  description: string | null;
  durationMinutes: number;
  passingScore: number;
  questions: GsCreateRemedialQuestionInput[];
  teacherId?: string;
}

export interface GsUpsertRemedialOptionInput
  extends GsCreateRemedialOptionInput {
  id?: string;
}

export interface GsUpsertRemedialVariantInput
  extends GsCreateRemedialVariantInput {
  id?: string;
}

export interface GsUpsertRemedialQuestionInput
  extends GsCreateRemedialQuestionInput {
  id?: string;
}

export type GsUpsertRemedialStatementInput = GsCreateRemedialStatementInput;

export interface GsUpdateRemedialTestInput {
  testName?: string;
  description?: string | null;
  durationMinutes?: number;
  passingScore?: number;
  questions?: GsUpsertRemedialQuestionInput[];
  teacherId?: string;
}
