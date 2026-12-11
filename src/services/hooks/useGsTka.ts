"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GsApiError, queryKeys } from "@/libs/api";
import {
  gsDownloadFile,
  gsGet,
  gsPost,
  gsRequest,
  gsTkaRequest,
} from "@/libs/api/gsAction";
import { buildTkaAnalyticsExportQuery } from "@/utils/tka";
import { buildQuery } from "./helper";
import type {
  AcquireTKAEditLockInput,
  CreateTKATestInput,
  DuplicateTKATestInput,
  ListStudentTKAsQuery,
  ListTKATestsQuery,
  ReleaseTKAEditLockInput,
  SaveTKAAnswerInput,
  StartTKAAttemptInput,
  SubmitTKAAttemptInput,
  SubmitTKAEmotionBucketInput,
  TKAAnalyticsExportQuery,
  TKAAnalyticsQuery,
  TKAAnalyticsResponse,
  TKAEditLockAcquireResult,
  TKAEmotionBreakdownQuery,
  TKAEmotionBreakdownResponse,
  TKAQuestionInput,
  TKAStudentAttemptDetailResponse,
  TKAStudentListResult,
  TKAStudentResultSummary,
  TKAStudentSaveAnswerResponse,
  TKAStudentSessionResponse,
  TKATestDetailResult,
  TKATestListResult,
  TKATestSummary,
  UpdateTKATestInput,
} from "@/types/tka";

function buildTkaLockHeaders(
  lockToken?: string,
): Record<string, string> | undefined {
  return lockToken ? { "X-TKA-Lock-Token": lockToken } : undefined;
}

export function useCreateTka() {
  const queryClient = useQueryClient();

  return useMutation<TKATestDetailResult, Error, CreateTKATestInput>({
    mutationFn: (input) => gsPost<TKATestDetailResult>("/tka", input),
    onSuccess: (created) => {
      queryClient.setQueryData(queryKeys.gsTka.detail(created.id), created);
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useTkaList(params?: ListTKATestsQuery) {
  return useQuery<TKATestListResult, Error>({
    queryKey: queryKeys.gsTka.list(params),
    queryFn: () => gsGet<TKATestListResult>(`/tka${buildQuery(params)}`),
    staleTime: 30 * 1000,
  });
}

export function useTkaDetail(testId: string, enabled = true) {
  return useQuery<TKATestDetailResult, Error>({
    queryKey: queryKeys.gsTka.detail(testId),
    queryFn: () => gsGet<TKATestDetailResult>(`/tka/${testId}`),
    enabled: enabled && Boolean(testId),
    staleTime: 2 * 60 * 1000,
  });
}

export function useUpdateTka(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<TKATestDetailResult, Error, UpdateTKATestInput>({
    mutationFn: (input) =>
      gsRequest<TKATestDetailResult>(`/tka/${testId}`, {
        method: "PATCH",
        body: input,
        headers: buildTkaLockHeaders(input.lockToken),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.gsTka.detail(testId), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.gsTka.analyticsRoot(testId),
      });
    },
  });
}

export function useDeleteTka() {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    string | { testId: string; lockToken?: string }
  >({
    mutationFn: (arg) => {
      const testId = typeof arg === "string" ? arg : arg.testId;
      const lockToken = typeof arg === "string" ? undefined : arg.lockToken;
      return gsRequest<void>(`/tka/${testId}`, {
        method: "DELETE",
        headers: buildTkaLockHeaders(lockToken),
      });
    },
    onSuccess: (_data, arg) => {
      const testId = typeof arg === "string" ? arg : arg.testId;
      queryClient.removeQueries({
        queryKey: queryKeys.gsTka.detail(testId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useAddTkaQuestion(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    TKATestDetailResult,
    Error,
    { input: TKAQuestionInput; lockToken?: string }
  >({
    mutationFn: ({ input, lockToken }) =>
      gsRequest<TKATestDetailResult>(`/tka/${testId}/questions`, {
        method: "POST",
        body: input,
        headers: buildTkaLockHeaders(lockToken),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.gsTka.detail(testId), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useUpdateTkaQuestion(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    TKATestDetailResult,
    Error,
    { questionId: string; input: TKAQuestionInput; lockToken?: string }
  >({
    mutationFn: ({ questionId, input, lockToken }) =>
      gsRequest<TKATestDetailResult>(
        `/tka/${testId}/questions/${questionId}`,
        {
          method: "PUT",
          body: input,
          headers: buildTkaLockHeaders(lockToken),
        },
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.gsTka.detail(testId), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useDeleteTkaQuestion(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    TKATestDetailResult,
    Error,
    string | { questionId: string; lockToken?: string }
  >({
    mutationFn: (arg) => {
      const questionId = typeof arg === "string" ? arg : arg.questionId;
      const lockToken = typeof arg === "string" ? undefined : arg.lockToken;
      return gsRequest<TKATestDetailResult>(
        `/tka/${testId}/questions/${questionId}`,
        {
          method: "DELETE",
          headers: buildTkaLockHeaders(lockToken),
        },
      );
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.gsTka.detail(testId), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useAcquireTkaEditLock(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    TKAEditLockAcquireResult,
    Error,
    AcquireTKAEditLockInput | undefined
  >({
    mutationFn: (input) =>
      gsRequest<TKAEditLockAcquireResult>(`/tka/${testId}/edit-lock`, {
        method: "POST",
        body: input ?? {},
        headers: buildTkaLockHeaders(input?.lockToken),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useReleaseTkaEditLock(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, ReleaseTKAEditLockInput | undefined>({
    mutationFn: (input) => {
      const params = new URLSearchParams();
      if (input?.force) params.set("force", "true");
      if (input?.lockToken) params.set("lockToken", input.lockToken);
      const query = params.toString();
      return gsRequest<void>(
        `/tka/${testId}/edit-lock${query ? `?${query}` : ""}`,
        {
          method: "DELETE",
          headers: buildTkaLockHeaders(input?.lockToken),
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.gsTka.detail(testId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useDuplicateTka(sourceTestId: string) {
  const queryClient = useQueryClient();

  return useMutation<TKATestSummary[], Error, DuplicateTKATestInput>({
    mutationFn: (input) =>
      gsPost<TKATestSummary[]>(`/tka/${sourceTestId}/duplicate`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gsTka.lists() });
    },
  });
}

export function useStudentTkaList(params?: ListStudentTKAsQuery) {
  return useQuery<TKAStudentListResult, Error>({
    queryKey: queryKeys.gsTka.studentList(params),
    queryFn: () =>
      gsGet<TKAStudentListResult>(`/tka/student${buildQuery(params)}`),
    staleTime: 30 * 1000,
  });
}

export function useStartOrResumeTka(testId: string) {
  const queryClient = useQueryClient();

  return useMutation<TKAStudentSessionResponse, Error, StartTKAAttemptInput>({
    mutationFn: (input) =>
      gsTkaRequest<TKAStudentSessionResponse>(`/tka/${testId}/start`, {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.gsTka.studentLists(),
      });
    },
  });
}

export function useSaveTkaAnswer(testId: string, attemptId: string) {
  return useMutation<TKAStudentSaveAnswerResponse, Error, SaveTKAAnswerInput>({
    mutationFn: (input) =>
      gsTkaRequest<TKAStudentSaveAnswerResponse>(
        `/tka/${testId}/attempts/${attemptId}/answers`,
        {
          method: "PUT",
          body: input,
        },
      ),
    retry: 1,
  });
}

export function useSubmitTkaAttempt(testId: string, attemptId: string) {
  const queryClient = useQueryClient();

  return useMutation<
    TKAStudentResultSummary,
    Error,
    SubmitTKAAttemptInput | undefined
  >({
    mutationFn: (input) =>
      gsTkaRequest<TKAStudentResultSummary>(
        `/tka/${testId}/attempts/${attemptId}/submit`,
        {
          method: "POST",
          body: input ?? {},
        },
      ),
    onSuccess: (summary) => {
      queryClient.setQueryData(
        queryKeys.gsTka.studentResult(testId),
        summary,
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.gsTka.studentLists(),
      });
    },
  });
}

export function useSubmitTkaEmotionBucket(
  testId: string,
  attemptId: string,
  options?: { onTerminalError?: (error: GsApiError) => void },
) {
  return useMutation<void, Error, SubmitTKAEmotionBucketInput>({
    mutationFn: async (input) => {
      const { sampleCount, distribution } = input.emotion;
      const hasPositive = Object.values(distribution).some(
        (value) => value > 0,
      );
      if (sampleCount <= 0 || !hasPositive) return;

      await gsPost<void>(
        `/tka/${testId}/attempts/${attemptId}/emotion-bucket`,
        input,
      );
    },
    retry: 0,
    onError: (error) => {
      if (
        error instanceof GsApiError &&
        [403, 404, 409, 410].includes(error.status)
      ) {
        options?.onTerminalError?.(error);
      }
    },
  });
}

export function useStudentTkaResult(testId: string, enabled = true) {
  return useQuery<TKAStudentResultSummary, Error>({
    queryKey: queryKeys.gsTka.studentResult(testId),
    queryFn: () =>
      gsGet<TKAStudentResultSummary>(`/tka/${testId}/my-result`),
    enabled: enabled && Boolean(testId),
    staleTime: 0,
  });
}

export function useTkaAnalytics(
  testId: string,
  params?: TKAAnalyticsQuery,
  enabled = true,
) {
  return useQuery<TKAAnalyticsResponse, Error>({
    queryKey: queryKeys.gsTka.analytics(testId, params),
    queryFn: () =>
      gsGet<TKAAnalyticsResponse>(
        `/tka/${testId}/analytics${buildQuery(params)}`,
      ),
    enabled: enabled && Boolean(testId),
    staleTime: 30 * 1000,
  });
}

export function useTkaAttemptDetail(
  testId: string,
  attemptId: string,
  enabled = true,
) {
  return useQuery<TKAStudentAttemptDetailResponse, Error>({
    queryKey: queryKeys.gsTka.attemptDetail(testId, attemptId),
    queryFn: () =>
      gsGet<TKAStudentAttemptDetailResponse>(
        `/tka/${testId}/analytics/attempts/${attemptId}`,
      ),
    enabled: enabled && Boolean(testId) && Boolean(attemptId),
    staleTime: 30 * 1000,
  });
}

export function useTkaStudentEmotionBreakdown(
  testId: string,
  attemptId: string,
  params?: TKAEmotionBreakdownQuery,
  enabled = true,
) {
  return useQuery<TKAEmotionBreakdownResponse, Error>({
    queryKey: queryKeys.gsTka.attemptEmotionBreakdown(
      testId,
      attemptId,
      params,
    ),
    queryFn: () =>
      gsGet<TKAEmotionBreakdownResponse>(
        `/tka/${testId}/analytics/attempts/${attemptId}/emotion-breakdown${buildQuery(params)}`,
      ),
    enabled: enabled && Boolean(testId) && Boolean(attemptId),
    staleTime: 30 * 1000,
  });
}

export function useExportTkaAnalytics(testId: string) {
  return useMutation<
    { base64: string; contentType: string; filename: string },
    Error,
    TKAAnalyticsExportQuery | undefined
  >({
    mutationFn: (params) =>
      gsDownloadFile(
        `/tka/${testId}/analytics/export${buildTkaAnalyticsExportQuery(params)}`,
      ),
  });
}
