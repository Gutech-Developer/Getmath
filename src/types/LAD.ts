import { GsPaginationMeta } from "./gs-course";
import type { QuestionType } from "./flexibleOption";

export interface ICourseSummaryResponse {
  courseId: string;
  courseName: string;
  progressPercent: number;
  totalStudyTimeMs: number;
  completedMaterials: number;
  totalMaterials: number;
}

export interface IEmotionDistributionResponse {
  courseId: string;
  moduleLearning: {
    totalSamples: number;
    dominant: string;
    distribution: {
      neutral: number;
      happy: number;
      sad: number;
      angry: number;
      fearful: number;
      disgusted: number;
      surprised: number;
    };
  };
  remedial: {
    totalSamples: number;
    dominant: string;
    distribution: {
      neutral: number;
      happy: number;
      sad: number;
      angry: number;
      fearful: number;
      disgusted: number;
      surprised: number;
    };
  };
}

export interface IEmotionDistributionClassOverallResponse {
  courseId: string;
  moduleLearning: {
    totalSamples: number;
    dominant: string;
    distribution: {
      neutral: number;
      happy: number;
      sad: number;
      angry: number;
      fearful: number;
      disgusted: number;
      surprised: number;
    };
  };
  remedial: {
    totalSamples: number;
    dominant: string;
    distribution: {
      neutral: number;
      happy: number;
      sad: number;
      angry: number;
      fearful: number;
      disgusted: number;
      surprised: number;
    };
  };
}

export interface IStudyTimeByModule {
  courseModuleId: string;
  order: number;
  subjectName: string;
  studyTimeMs: number;
  totalSamples: number;
  dominant: string;
  distribution: {
    neutral: number;
    happy: number;
    sad: number;
    angry: number;
    fearful: number;
    disgusted: number;
    surprised: number;
  };
}

export type IStudyTimeByModuleResponse =
  | IStudyTimeByModule[]
  | {
      data: IStudyTimeByModule[];
    };

export interface IActivityLog {
  id: string;
  studentId: string;
  studentName?: string;
  nis?: string;
  action: string;
  createdAt: string;
  courseId?: string;
  courseName?: string;
  courseModuleId?: string;
  moduleName?: string;
  metadata?: Record<string, any>;
}

export interface IActivityLogResponse {
  logs: IActivityLog[];
  pagination: GsPaginationMeta;
}

export interface IDistributionTest {
  courseId: string;
  totalSamples: number;
  averageScore: number;
  buckets: {
    range: "0-20" | "21-40" | "41-60" | "61-80" | "81-100";
    count: number;
  }[];
}

export type IDistributionDiagnosticTestResponse =
  | IDistributionTest
  | {
      data: IDistributionTest;
    };

export type IDistributionRemedialResponse =
  | IDistributionTest
  | {
      data: IDistributionTest;
    };

export interface IAnalyticsOptionItem {
  id: string;
  orderNumber: number;
  option: string;
  textAnswer?: string;
  isCorrect: boolean;
}

export interface IAnalyticsStatementItem {
  id: string;
  orderNumber: number;
  statementText: string;
  isTrue: boolean;
}

export interface IAnalyticsStatementAnswerCell {
  statementId: string;
  orderNumber: number;
  studentAnswer: boolean | null;
  correctAnswer: boolean;
  isCorrect: boolean;
}

export interface IDiagnosticAnswer {
  selectedOption: string | null;
  isCorrect: boolean;
  selectedOptionIds?: string[];
  selectedOptions?: string[];
  statementAnswers?: IAnalyticsStatementAnswerCell[];
}

export interface IDiagnosticProgressRow {
  questionNumber: number;
  questionId: string;
  questionType?: QuestionType;
  textQuestion?: string;
  options?: IAnalyticsOptionItem[];
  statements?: IAnalyticsStatementItem[];
  answerKeyDisplay?: string;
  answer: IDiagnosticAnswer | null;
}

export interface IDiagnosticResultInfo {
  attemptId: string;
  diagnosticTestId: string;
  testName: string;
  score: number | null;
  passingScore: number;
  isPassed: boolean;
  startedAt?: string;
  completedAt?: string;
  durationMs: number | null;
  totalQuestions: number;
  rows: IDiagnosticProgressRow[];
}

export interface IRemedialAnswerCell {
  selectedOption: string | null;
  isCorrect: boolean;
  startedAt?: string;
  completedAt?: string;
  durationMs: number | null;
  emotionMode: string | null;
  questionType?: QuestionType;
  selectedOptionIds?: string[];
  selectedOptions?: string[];
  statementAnswers?: IAnalyticsStatementAnswerCell[];
}

export interface IRemedialVariantInfo {
  variantId: string;
  packageLabel: string;
  questionType?: QuestionType;
  textQuestion?: string;
  options?: IAnalyticsOptionItem[];
  statements?: IAnalyticsStatementItem[];
  answerKeyDisplay?: string;
}

export interface IRemedialDiscussionCell {
  durationMs: number;
  isEstimated: boolean;
  startedAt?: string;
  endedAt?: string;
  emotionMode?: string | null;
}

export interface IRemedialProgressPackages {
  a: IRemedialAnswerCell | null;
  b: IRemedialAnswerCell | null;
  c: IRemedialAnswerCell | null;
}

export interface IRemedialProgressDiscussions {
  a: IRemedialDiscussionCell | null;
  b: IRemedialDiscussionCell | null;
}

export interface IRemedialProgressRow {
  questionNumber: number;
  questionId: string;
  packages: IRemedialProgressPackages;
  discussions: IRemedialProgressDiscussions;
  variants?: {
    a?: IRemedialVariantInfo;
    b?: IRemedialVariantInfo;
    c?: IRemedialVariantInfo;
  };
}

export interface IRemedialProgressData {
  attemptId: string;
  remedialTestId: string;
  testName: string;
  passingScore: number;
  score: number | null;
  isPassed: boolean;
  startedAt?: string;
  completedAt?: string;
  totalQuestions: number;
  rows: IRemedialProgressRow[];
}

export interface IRemedialStudentInfo {
  id: string;
  fullName: string;
  NIS?: string;
}

export interface IModuleProgressTableResponse {
  courseModuleId: string;
  courseId: string;
  student: IRemedialStudentInfo;
  diagnostic: IDiagnosticResultInfo | null;
  isRemedial: boolean;
  remedial: IRemedialProgressData | null;
}

export interface IWordCloudItem {
  word: string;
  count: number;
  weight: number;
}

export interface IWordCloudForumData {
  courseId: string;
  totalWords: number;
  uniqueWords: number;
  items: IWordCloudItem[];
}

export interface IWordCloudForumResponse {
  success: boolean;
  status: number;
  message: string;
  data: IWordCloudForumData;
}
