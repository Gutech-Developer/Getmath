"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MathText from "@/components/atoms/MathText";
import ClockIcon from "@/components/atoms/icons/ClockIcon";
import ShieldIcon from "@/components/atoms/icons/ShieldIcon";
import VideoIcon from "@/components/atoms/icons/VideoIcon";
import { Modal } from "@/components/molecules/Modal";
import TkaExamBoarding from "@/components/organisms/tka/TkaExamBoarding";
import { TKA_QUESTION_TYPE_LABEL, TKA_EMOTION_LABEL } from "@/constant/tka";
import { GsApiError } from "@/libs/api";
import { toEmotionInput } from "@/libs/emotion";
import { showToast } from "@/libs/toast";
import { cn } from "@/libs/utils";
import {
  useEmotionDetector,
  useSaveTkaAnswer,
  useSubmitTkaAttempt,
  useSubmitTkaEmotionBucket,
} from "@/services";
import type {
  TKAStudentQuestionDTO,
  TKAStudentResultSummary,
  TKAStudentSessionResponse,
} from "@/types/tka";
import { formatDiagnosticTime } from "@/utils";
import {
  enterFullscreen,
  exitFullscreen,
  isFullscreenActive,
  isFullscreenSupported,
} from "@/utils/fullscreen";
import {
  buildTkaSaveAnswerPayload,
  buildTkaSubmitAnswers,
  isTkaQuestionAnswered,
} from "@/utils/tkaExam";
import {
  buildTkaEmotionBucketInput,
  computeServerOffsetMs,
  isMobileOrTabletUserAgent,
  isTkaDeviceBlockedMessage,
} from "@/utils/tka";

export default function TkaStudentExamTemplate({ testId }: { testId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<TKAStudentSessionResponse | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string[]>
  >({});
  const [statementAnswers, setStatementAnswers] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [doubtful, setDoubtful] = useState<Record<string, boolean>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeoutSummary, setTimeoutSummary] =
    useState<TKAStudentResultSummary | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [savingCount, setSavingCount] = useState(0);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const [serverDeviceBlocked, setServerDeviceBlocked] = useState(false);

  const selectedOptionsRef = useRef<Record<string, string[]>>({});
  const statementAnswersRef = useRef<Record<string, Record<string, boolean>>>(
    {},
  );
  const doubtfulRef = useRef<Record<string, boolean>>({});
  const dirtyRef = useRef<Set<string>>(new Set());
  const answerDirtyRef = useRef<Set<string>>(new Set());
  const touchedAnswerRef = useRef<Set<string>>(new Set());
  const queuedRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Map<string, number>>(new Map());
  const offsetRef = useRef(0);
  const submittingRef = useRef(false);
  const flushEmotionRef = useRef<(questionId?: string) => void>(() => {});
  const activeQuestionIdRef = useRef<string | undefined>(undefined);

  const saveMutation = useSaveTkaAnswer(testId, session?.attemptId ?? "");
  const submitMutation = useSubmitTkaAttempt(testId, session?.attemptId ?? "");
  const emotion = useEmotionDetector({
    enabled: Boolean(session),
    intervalMs: 500,
  });
  const submitBucket = useSubmitTkaEmotionBucket(
    testId,
    session?.attemptId ?? "",
    { onTerminalError: () => emotion.stop() },
  );

  useEffect(() => {
    setIsMobile(isMobileOrTabletUserAgent(navigator.userAgent));
  }, []);

  useEffect(() => {
    const supported = isFullscreenSupported();
    setFullscreenSupported(supported);
    setIsFullscreen(isFullscreenActive());
    if (!supported) return;

    const handler = () => setIsFullscreen(isFullscreenActive());
    document.addEventListener("fullscreenchange", handler);
    document.addEventListener("webkitfullscreenchange", handler);
    return () => {
      document.removeEventListener("fullscreenchange", handler);
      document.removeEventListener("webkitfullscreenchange", handler);
    };
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current.clear();
      void exitFullscreen().catch(() => {});
    };
  }, []);

  const handleStarted = (nextSession: TKAStudentSessionResponse) => {
    setSession(nextSession);
    setRemainingSeconds(nextSession.remainingSeconds);
    offsetRef.current = computeServerOffsetMs(
      nextSession.effectiveDeadlineAt,
      nextSession.remainingSeconds,
    );

    const nextSelected: Record<string, string[]> = {};
    const nextStatements: Record<string, Record<string, boolean>> = {};
    const nextDoubtful: Record<string, boolean> = {};
    for (const saved of nextSession.savedAnswers) {
      if (saved.selectedOptionIds.length > 0) {
        nextSelected[saved.questionId] = saved.selectedOptionIds;
      }
      if (saved.statementAnswers.length > 0) {
        nextStatements[saved.questionId] = Object.fromEntries(
          saved.statementAnswers.map((entry) => [entry.statementId, entry.isTrue]),
        );
      }
      if (saved.isDoubtful) {
        nextDoubtful[saved.questionId] = true;
      }
    }

    selectedOptionsRef.current = nextSelected;
    statementAnswersRef.current = nextStatements;
    doubtfulRef.current = nextDoubtful;
    dirtyRef.current.clear();
    answerDirtyRef.current.clear();
    touchedAnswerRef.current.clear();
    queuedRef.current.clear();
    inFlightRef.current.clear();
    setSelectedOptions(nextSelected);
    setStatementAnswers(nextStatements);
    setDoubtful(nextDoubtful);
    setActiveQuestionIndex(0);
    activeQuestionIdRef.current = nextSession.questions[0]?.id;
    setReviewOpen(false);
    setTimeoutSummary(null);
  };

  useEffect(() => {
    if (!session) return;
    const tick = () => {
      const deadlineMs = new Date(session.effectiveDeadlineAt).getTime();
      const next = Math.max(
        0,
        Math.ceil((deadlineMs - (Date.now() + offsetRef.current)) / 1000),
      );
      setRemainingSeconds(next);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (
      !session ||
      isSubmitting ||
      timeoutSummary ||
      serverDeviceBlocked ||
      emotion.ready ||
      emotion.error
    ) {
      return;
    }
    void emotion.start().catch(() => {});
  }, [
    emotion,
    isSubmitting,
    serverDeviceBlocked,
    session,
    timeoutSummary,
  ]);

  useEffect(() => {
    if (!session) return;
    const handler = (event: BeforeUnloadEvent) => {
      if (submittingRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [session]);

  const getAnswerState = () => ({
    selectedOptions: selectedOptionsRef.current,
    statementAnswers: statementAnswersRef.current,
    doubtful: doubtfulRef.current,
  });

  const stopSessionMedia = () => {
    emotion.stop();
    void exitFullscreen().catch(() => {});
  };

  const redirectToResult = () => {
    stopSessionMedia();
    router.replace(`/student/tka/${testId}/result`);
  };

  const handleDeviceBlocked = (error: GsApiError): boolean => {
    if (
      error.status !== 403 ||
      !isTkaDeviceBlockedMessage(error.message)
    ) {
      return false;
    }
    stopSessionMedia();
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    setSavingCount(0);
    setServerDeviceBlocked(true);
    return true;
  };

  const submit = (isAutoSubmit: boolean) => {
    if (!session || submittingRef.current || serverDeviceBlocked) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    dirtyRef.current.clear();
    setSavingCount(0);

    flushEmotionRef.current(activeQuestionIdRef.current);
    emotion.stop();

    submitMutation.mutate(
      {
        isAutoSubmit,
        answers: buildTkaSubmitAnswers(
          session.questions,
          getAnswerState(),
          touchedAnswerRef.current,
        ),
      },
      {
        onSuccess: (summary) => {
          if (isAutoSubmit || summary.submissionType === "AUTO_TIMEOUT") {
            stopSessionMedia();
            setReviewOpen(false);
            setTimeoutSummary(summary);
            return;
          }
          redirectToResult();
        },
        onError: (error) => {
          submittingRef.current = false;
          if (error instanceof GsApiError && handleDeviceBlocked(error)) {
            return;
          }
          if (
            error instanceof GsApiError &&
            (error.status === 409 || error.status === 410)
          ) {
            redirectToResult();
            return;
          }
          setIsSubmitting(false);
          showToast.error(error.message);
        },
      },
    );
  };

  const saveQuestion = (questionId: string) => {
    if (!session || submittingRef.current || serverDeviceBlocked) return;
    if (inFlightRef.current.has(questionId)) {
      queuedRef.current.add(questionId);
      return;
    }
    const question = session.questions.find((item) => item.id === questionId);
    if (!question) return;

    dirtyRef.current.delete(questionId);
    const includesAnswer = answerDirtyRef.current.has(questionId);
    if (includesAnswer) {
      answerDirtyRef.current.delete(questionId);
    }
    const payload = buildTkaSaveAnswerPayload(
      question,
      getAnswerState(),
      includesAnswer,
    );
    setSavingCount((current) => current + 1);
    inFlightRef.current.add(questionId);

    saveMutation.mutate(payload, {
      onSuccess: (response) => {
        inFlightRef.current.delete(questionId);
        setSavingCount((current) => Math.max(0, current - 1));
        setLastSavedAt(new Date());

        const localRemaining = Math.max(
          0,
          Math.ceil(
            (new Date(session.effectiveDeadlineAt).getTime() -
              (Date.now() + offsetRef.current)) /
              1000,
          ),
        );
        if (Math.abs(localRemaining - response.remainingSeconds) > 3) {
          setRemainingSeconds(response.remainingSeconds);
          offsetRef.current = computeServerOffsetMs(
            session.effectiveDeadlineAt,
            response.remainingSeconds,
          );
        }

        if (queuedRef.current.delete(questionId)) {
          saveQuestion(questionId);
        }
      },
      onError: (error) => {
        inFlightRef.current.delete(questionId);
        setSavingCount((current) => Math.max(0, current - 1));
        dirtyRef.current.add(questionId);
        if (includesAnswer) {
          answerDirtyRef.current.add(questionId);
        }

        if (error instanceof GsApiError && handleDeviceBlocked(error)) {
          return;
        }
        if (error instanceof GsApiError && error.status === 410) {
          submit(true);
          return;
        }
        if (error instanceof GsApiError && error.status === 409) {
          redirectToResult();
          return;
        }

        if (queuedRef.current.delete(questionId)) {
          saveQuestion(questionId);
        }
        showToast.error(error.message || "Gagal menyimpan jawaban");
      },
    });
  };

  const markDirty = (questionId: string) => {
    dirtyRef.current.add(questionId);
    const existing = timersRef.current.get(questionId);
    if (existing) window.clearTimeout(existing);
    const timer = window.setTimeout(() => {
      timersRef.current.delete(questionId);
      saveQuestion(questionId);
    }, 500);
    timersRef.current.set(questionId, timer);
  };

  const flushEmotionBucket = (questionId?: string) => {
    if (!session) return;
    const { result } = emotion.flushAndReset();
    if (!result) return;
    const payload = toEmotionInput(result);
    const input = buildTkaEmotionBucketInput(payload, questionId);
    if (!input) return;
    submitBucket.mutate(input);
  };
  flushEmotionRef.current = flushEmotionBucket;

  useEffect(() => {
    if (!session || !emotion.ready) return;
    const timer = window.setInterval(() => {
      flushEmotionRef.current(activeQuestionIdRef.current);
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [emotion.ready, session]);

  useEffect(() => {
    if (!session || remainingSeconds > 0) return;
    submit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, session]);

  if (!session) {
    return (
      <TkaExamBoarding
        testId={testId}
        isMobile={isMobile}
        onStarted={handleStarted}
      />
    );
  }

  if (serverDeviceBlocked) {
    return (
      <section className="flex w-full py-2">
        <div className="w-full rounded-3xl border border-[#E5E7EB] bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50">
            <ShieldIcon className="h-8 w-8 text-rose-600" />
          </div>
          <h1 className="mt-5 text-xl font-semibold text-[#111827]">
            TKA tidak tersedia di perangkat ini
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#6B7280]">
            TKA hanya dapat dikerjakan melalui laptop atau komputer desktop.
          </p>
          <button
            type="button"
            onClick={() => router.push("/student/dashboard/tka")}
            className="mt-6 rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
          >
            Kembali ke daftar TKA
          </button>
        </div>
      </section>
    );
  }

  if (session.questions.length === 0) {
    return (
      <section className="w-full py-10">
        <div className="getmath-card space-y-3 p-8 text-center">
          <h1 className="text-lg font-semibold text-[#111827]">
            TKA belum memiliki soal
          </h1>
          <p className="text-sm text-[#6B7280]">
            Hubungi guru atau admin sekolah untuk melengkapi bank soal TKA.
          </p>
          <button
            type="button"
            onClick={() => router.push("/student/dashboard/tka")}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
          >
            Kembali ke daftar TKA
          </button>
        </div>
      </section>
    );
  }

  const answeredCount = session.questions.filter((question) =>
    isTkaQuestionAnswered(question, {
      selectedOptions,
      statementAnswers,
    }),
  ).length;
  const doubtfulCount = session.questions.filter((question) =>
    Boolean(doubtful[question.id]),
  ).length;
  const unansweredCount = Math.max(
    0,
    session.totalQuestions - answeredCount,
  );
  const safeQuestionIndex = Math.min(
    activeQuestionIndex,
    Math.max(session.questions.length - 1, 0),
  );
  const activeQuestion = session.questions[safeQuestionIndex];
  const unansweredQuestions = session.questions.filter(
    (question) =>
      !isTkaQuestionAnswered(question, {
        selectedOptions,
        statementAnswers,
      }),
  );

  const goToQuestion = (index: number) => {
    if (index < 0 || index >= session.questions.length) return;
    const target = session.questions[index];
    if (!target) return;
    if (index !== safeQuestionIndex) {
      flushEmotionRef.current(activeQuestionIdRef.current);
    }
    activeQuestionIdRef.current = target.id;
    setActiveQuestionIndex(index);
    setReviewOpen(false);
  };

  const toggleOption = (
    question: TKAStudentQuestionDTO,
    optionId: string,
    checked: boolean,
  ) => {
    const selected = selectedOptionsRef.current[question.id] ?? [];
    let next: string[];
    if (question.questionType === "MULTIPLE_CHOICE") {
      next = checked ? [optionId] : [];
    } else {
      next = checked
        ? Array.from(new Set([...selected, optionId]))
        : selected.filter((id) => id !== optionId);
    }
    selectedOptionsRef.current = {
      ...selectedOptionsRef.current,
      [question.id]: next,
    };
    setSelectedOptions(selectedOptionsRef.current);
    answerDirtyRef.current.add(question.id);
    touchedAnswerRef.current.add(question.id);
    markDirty(question.id);
  };

  const setStatement = (
    questionId: string,
    statementId: string,
    value: boolean,
  ) => {
    const current = statementAnswersRef.current[questionId] ?? {};
    statementAnswersRef.current = {
      ...statementAnswersRef.current,
      [questionId]: { ...current, [statementId]: value },
    };
    setStatementAnswers(statementAnswersRef.current);
    answerDirtyRef.current.add(questionId);
    touchedAnswerRef.current.add(questionId);
    markDirty(questionId);
  };

  const toggleDoubtful = (questionId: string) => {
    const next = !doubtfulRef.current[questionId];
    doubtfulRef.current = {
      ...doubtfulRef.current,
      [questionId]: next,
    };
    setDoubtful(doubtfulRef.current);
    markDirty(questionId);
  };

  if (timeoutSummary) {
    const collectedCount =
      timeoutSummary.totalQuestions - timeoutSummary.unansweredCount;
    return (
      <section className="w-full space-y-4 py-2">
        <header>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
            TKA / Waktu habis
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#111827]">
            Waktu pengerjaan telah habis
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Status attempt: pengumpulan otomatis pada akhir durasi.
          </p>
        </header>

        <div className="getmath-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-base font-semibold text-[#111827]">
              {timeoutSummary.title}
            </p>
            <p className="mt-1 text-sm text-[#6B7280]">
              {timeoutSummary.schoolName} · {timeoutSummary.schoolYear ?? "-"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#4B5563]">
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              {timeoutSummary.totalQuestions} soal
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              {timeoutSummary.durationMinutes} menit
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              Total 100
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              {timeoutSummary.pointsPerQuestion} poin/soal
            </span>
          </div>
        </div>

        <div className="getmath-card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
            <ClockIcon className="h-7 w-7" />
          </div>
          <p className="mt-4 text-4xl font-bold tabular-nums text-[#111827]">
            00:00
          </p>
          <span className="mt-2 inline-flex rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#64748B]">
            Dikumpulkan otomatis
          </span>
          <h2 className="mt-4 text-xl font-semibold text-[#111827]">
            Jawaban yang ada telah disimpan dan dikumpulkan
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-[#6B7280]">
            Sistem mengumpulkan {collectedCount} soal dari{" "}
            {timeoutSummary.totalQuestions} soal yang dikirim. Jawaban kosong
            tetap dihitung dan mendapat 0 poin.
          </p>
          <p className="mt-2 text-xs text-[#9CA3AF]">
            Kamu tidak dapat mengubah atau mengulang jawaban karena tes
            direkam sebagai sesi selesai.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="getmath-card p-4">
            <p className="text-xs text-[#9CA3AF]">Terkumpul</p>
            <p className="mt-1 text-lg font-semibold text-[#111827]">
              {collectedCount} jawaban
            </p>
          </div>
          <div className="getmath-card p-4">
            <p className="text-xs text-[#9CA3AF]">Tidak dijawab</p>
            <p className="mt-1 text-lg font-semibold text-[#111827]">
              {timeoutSummary.unansweredCount} soal
            </p>
          </div>
          <div className="getmath-card p-4">
            <p className="text-xs text-[#9CA3AF]">Status tes</p>
            <p className="mt-1 text-lg font-semibold text-[#111827]">
              Selesai
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled
            className="rounded-xl bg-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#9CA3AF]"
          >
            Lanjut mengerjakan
          </button>
          <button
            type="button"
            onClick={() =>
              router.replace(`/student/tka/${testId}/result`)
            }
            className="rounded-xl bg-lottie-teal px-5 py-2.5 text-sm font-semibold text-white"
          >
            Lihat ringkasan hasil
          </button>
        </div>
      </section>
    );
  }

  const questionInstruction =
    activeQuestion.questionType === "COMPLEX_TRUE_FALSE"
      ? "Pilih Benar atau Salah pada tiap baris pernyataan."
      : activeQuestion.questionType === "MCMA"
        ? "Pilih semua jawaban yang benar."
        : "Pilih satu jawaban yang paling tepat.";
  const currentEmotionLabel = emotion.currentEmotion?.label
    ? (TKA_EMOTION_LABEL[emotion.currentEmotion.label] ??
      emotion.currentEmotion.label)
    : "menunggu";

  return (
    <section className="w-full space-y-4 pb-10">
      <header className="getmath-card flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lottie-teal">
            TKA / Pengerjaan
          </p>
          <h1 className="mt-1 text-2xl font-semibold leading-tight text-[#111827]">
            {session.title}
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            {session.schoolName} · {session.schoolYear ?? "-"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-[#4B5563]">
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              {session.totalQuestions} soal
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              {session.durationMinutes} menit
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              Total 100
            </span>
            <span className="rounded-full bg-[#F8FAFC] px-3 py-1.5">
              {session.pointsPerQuestion} poin/soal
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700">
            Sisa waktu
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-amber-800">
            {formatDiagnosticTime(remainingSeconds)}
          </p>
          <p className="mt-0.5 text-[10px] text-amber-700">
            Waktu personalmu
          </p>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <article className="getmath-card space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111827]">
                Soal {activeQuestion.questionNumber} dari{" "}
                {session.totalQuestions} -{" "}
                {TKA_QUESTION_TYPE_LABEL[activeQuestion.questionType]}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-[#F8FAFC] px-3 py-1 text-[#4B5563]">
                  {session.pointsPerQuestion} poin
                </span>
                <span
                  className={cn(
                    "rounded-full px-3 py-1",
                    savingCount > 0
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-emerald-700",
                  )}
                >
                  {savingCount > 0 ? "Menyimpan..." : "Jawaban tersimpan"}
                </span>
                <span className="text-[10px] font-normal text-[#9CA3AF]">
                  {lastSavedAt
                    ? `Tersimpan ${lastSavedAt.toLocaleTimeString("id-ID")}`
                    : "Belum ada perubahan"}
                </span>
              </div>
            </div>
          </div>

          {emotion.error && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-800">
                Kamera terputus saat tes
              </p>
              <p className="mt-1 text-xs leading-5 text-amber-700">
                Kamera wajib aktif untuk deteksi emosi selama TKA. Pulihkan
                kamera untuk melanjutkan sesi. Jawaban tetap tersimpan.
              </p>
              <button
                type="button"
                onClick={() => {
                  void emotion.start().catch(() => undefined);
                }}
                className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Lanjutkan kamera
              </button>
            </div>
          )}

          <div className="rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm text-[#4B5563]">
            {questionInstruction}
          </div>

          <div className="text-[15px] font-medium leading-7 text-[#0F172A]">
            <MathText text={activeQuestion.questionText} />
          </div>

          {activeQuestion.questionType === "COMPLEX_TRUE_FALSE" ? (
            <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-[#F8FAFC] text-left text-xs uppercase tracking-wide text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Pernyataan</th>
                    <th className="w-20 px-3 py-2 text-center font-semibold">
                      Benar
                    </th>
                    <th className="w-20 px-3 py-2 text-center font-semibold">
                      Salah
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(activeQuestion.statements ?? []).map((statement) => (
                    <tr
                      key={statement.id}
                      className="border-t border-[#E5E7EB] align-top"
                    >
                      <td className="px-3 py-3 text-[#334155]">
                        <MathText text={statement.statementText} />
                      </td>
                      {[true, false].map((value) => (
                        <td
                          key={String(value)}
                          className="px-3 py-3 text-center"
                        >
                          <input
                            type="radio"
                            name={`statement-${activeQuestion.id}-${statement.id}`}
                            checked={
                              statementAnswers[activeQuestion.id]?.[
                                statement.id
                              ] === value
                            }
                            onChange={() =>
                              setStatement(
                                activeQuestion.id,
                                statement.id,
                                value,
                              )
                            }
                            className="h-4 w-4 accent-lottie-teal"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <ul className="space-y-2">
              {(activeQuestion.options ?? []).map((option) => {
                const selected = (
                  selectedOptions[activeQuestion.id] ?? []
                ).includes(option.id);
                return (
                  <li key={option.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition",
                        selected
                          ? "border-lottie-teal bg-lottie-teal/5"
                          : "border-[#E5E7EB] bg-white hover:bg-[#F8FAFC]",
                      )}
                    >
                      <input
                        type={
                          activeQuestion.questionType === "MCMA"
                            ? "checkbox"
                            : "radio"
                        }
                        name={`question-${activeQuestion.id}`}
                        checked={selected}
                        onChange={(event) =>
                          toggleOption(
                            activeQuestion,
                            option.id,
                            event.target.checked,
                          )
                        }
                        className="mt-1 h-4 w-4 accent-lottie-teal"
                      />
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-xs font-semibold text-[#475569]">
                        {option.label}
                      </span>
                      <span className="text-sm text-[#334155]">
                        <MathText text={option.optionText} />
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          <label className="flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 text-sm font-medium text-[#4B5563]">
            <input
              type="checkbox"
              checked={Boolean(doubtful[activeQuestion.id])}
              onChange={() => toggleDoubtful(activeQuestion.id)}
              className="h-4 w-4 accent-amber-500"
            />
            Tandai ragu-ragu
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4">
            <button
              type="button"
              onClick={() => goToQuestion(safeQuestionIndex - 1)}
              disabled={safeQuestionIndex === 0}
              className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goToQuestion(safeQuestionIndex + 1)}
                disabled={safeQuestionIndex === session.questions.length - 1}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Lewati
              </button>
              {safeQuestionIndex === session.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setReviewOpen(true)}
                  className="rounded-xl bg-lottie-teal px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Tinjau jawaban
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToQuestion(safeQuestionIndex + 1)}
                  className="rounded-xl bg-lottie-teal px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Berikutnya
                </button>
              )}
            </div>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            Jawaban soal disimpan otomatis di server selama mengerjakan.
          </p>
        </article>

        <aside className="space-y-3 xl:sticky xl:top-4">
          <nav className="getmath-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                Navigasi soal
              </p>
              <span className="text-[10px] text-[#94A3B8]">
                {answeredCount} terjawab · {unansweredCount} kosong
              </span>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {session.questions.map((question, index) => {
                const answered = isTkaQuestionAnswered(question, {
                  selectedOptions,
                  statementAnswers,
                });
                const isDoubtful = Boolean(doubtful[question.id]);
                const isActive = index === safeQuestionIndex;
                return (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => goToQuestion(index)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "inline-flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition",
                      isActive
                        ? "border-[#111827] bg-[#111827] text-white"
                        : isDoubtful
                          ? "border-amber-200 bg-amber-100 text-amber-700"
                          : answered
                            ? "border-[#D1D5DB] bg-[#E5E7EB] text-[#334155]"
                            : "border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8FAFC]",
                    )}
                    aria-label={`Soal ${question.questionNumber}`}
                  >
                    {question.questionNumber}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-[#64748B]">
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-[#E5E7EB]" /> Dijawab
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-amber-200" />{" "}
                Ragu-ragu
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm border border-[#E5E7EB] bg-white" />{" "}
                Kosong
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-semibold text-[#64748B]">
              <span>{answeredCount} dijawab</span>
              <span>·</span>
              <span>{doubtfulCount} ragu-ragu</span>
              <span>·</span>
              <span>{unansweredCount} belum dijawab</span>
            </div>
          </nav>

          <div className="getmath-card p-4">
            <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F1F5F9]">
              <video
                ref={emotion.videoRef}
                autoPlay
                playsInline
                muted
                className={cn(
                  "h-32 w-full object-cover",
                  !emotion.ready && "opacity-0",
                )}
              />
              {!emotion.ready && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-[#94A3B8]">
                  <VideoIcon className="h-7 w-7" />
                  <span className="text-[10px] font-semibold uppercase tracking-wide">
                    Preview kamera
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  emotion.ready ? "bg-emerald-500" : "bg-rose-500",
                )}
              />
              <p className="text-xs font-semibold text-[#111827]">
                {emotion.ready
                  ? "Kamera aktif"
                  : emotion.error
                    ? "Kamera terputus"
                    : "Kamera belum aktif"}
              </p>
            </div>
            <p className="mt-1 text-[11px] leading-5 text-[#9CA3AF]">
              {emotion.ready
                ? `Deteksi emosi berjalan di browser. Emosi saat ini: ${currentEmotionLabel}.`
                : emotion.error ??
                  "Kamera wajib aktif selama tes untuk deteksi emosi."}
            </p>
            {!emotion.ready && (
              <button
                type="button"
                onClick={() => {
                  void emotion.start().catch(() => undefined);
                }}
                className="mt-2 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-lottie-teal"
              >
                {emotion.error ? "Lanjutkan kamera" : "Aktifkan kamera"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setReviewOpen(true)}
              disabled={submitMutation.isPending}
              className="mt-3 w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#4B5563] transition hover:bg-[#F8FAFC] disabled:opacity-60"
            >
              Akhiri / tinjau jawaban
            </button>
          </div>
        </aside>
      </div>

      <Modal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Tinjauan dan konfirmasi pengumpulan"
        size="lg"
      >
        <div className="space-y-4 text-sm text-[#4B5563]">
          <div>
            <h3 className="text-lg font-semibold text-[#111827]">
              Tinjauan sebelum mengumpulkan
            </h3>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              {session.title} · {session.totalQuestions} soal ·{" "}
              {session.durationMinutes} menit
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
              <p className="text-xs text-[#9CA3AF]">Dijawab</p>
              <p className="mt-1 text-xl font-bold text-[#111827]">
                {answeredCount}/{session.totalQuestions}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
              <p className="text-xs text-[#9CA3AF]">Ragu-ragu</p>
              <p className="mt-1 text-xl font-bold text-[#111827]">
                {doubtfulCount} soal
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
              <p className="text-xs text-[#9CA3AF]">Belum dijawab</p>
              <p className="mt-1 text-xl font-bold text-[#111827]">
                {unansweredCount} soal
              </p>
            </div>
          </div>

          {unansweredCount > 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-800">
                Masih ada soal yang belum dijawab
              </p>
              <p className="mt-1 text-xs leading-5 text-amber-700">
                Kamu dapat kembali ke soal tertentu sebelum mengumpulkan.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {unansweredQuestions.map((question) => (
                  <button
                    key={question.id}
                    type="button"
                    onClick={() => {
                      const index = session.questions.findIndex(
                        (item) => item.id === question.id,
                      );
                      goToQuestion(index);
                    }}
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-800"
                  >
                    Soal {question.questionNumber}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Semua soal sudah dijawab.
            </div>
          )}

          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4">
            <p className="text-sm font-semibold text-[#111827]">
              Kumpulkan jawaban sekarang?
            </p>
            <p className="mt-1 text-xs leading-5 text-[#6B7280]">
              Jawaban yang sudah dikumpulkan tidak dapat diubah. Pastikan
              seluruh jawaban telah diperiksa.
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewOpen(false)}
              className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280]"
            >
              Kembali mengerjakan
            </button>
            <button
              type="button"
              onClick={() => submit(false)}
              disabled={submitMutation.isPending}
              className="rounded-xl bg-lottie-teal px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitMutation.isPending
                ? "Mengumpulkan..."
                : "Kumpulkan jawaban"}
            </button>
          </div>
        </div>
      </Modal>

      {session &&
        !isSubmitting &&
        !reviewOpen &&
        fullscreenSupported &&
        !isFullscreen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#09090B]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Kembali ke mode fullscreen"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
              <svg
                viewBox="0 0 24 24"
                className="h-8 w-8 text-amber-600"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 3H5a2 2 0 00-2 2v3m13-5h3a2 2 0 012 2v3M3 16v3a2 2 0 002 2h3m13-5v3a2 2 0 01-2 2h-3"
                />
              </svg>
            </div>
            <h2 className="mt-5 text-xl font-semibold text-[#111827]">
              Kembali ke Mode Fokus
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6B7280]">
              Pengerjaan soal dikunci sementara karena kamu keluar dari mode
              fullscreen. Waktu ujian tetap berjalan sampai kamu kembali.
            </p>
            {fullscreenError && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {fullscreenError}
              </p>
            )}
            <button
              type="button"
              onClick={async () => {
                setFullscreenError(null);
                try {
                  await enterFullscreen();
                } catch {
                  setFullscreenError(
                    "Browser menolak mode fullscreen. Izinkan fullscreen lalu coba lagi.",
                  );
                }
              }}
              className="mt-6 w-full rounded-2xl bg-lottie-teal px-4 py-3.5 text-sm font-semibold text-white"
            >
              Aktifkan Fullscreen
            </button>
            <p className="mt-3 text-xs text-[#94A3B8]">
              Gunakan tombol di atas, bukan tombol Esc.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
