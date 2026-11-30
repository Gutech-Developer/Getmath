"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ChevronLeftIcon from "@/components/atoms/icons/ChevronLeftIcon";
import PlusIcon from "@/components/atoms/icons/PlusIcon";
import TrashIcon from "@/components/atoms/icons/TrashIcon";
import { AlertBanner } from "@/components/molecules/AlertBanner";
import TkaLockConflictModal from "@/components/molecules/tka/TkaLockConflictModal";
import TkaSchoolPicker from "@/components/molecules/tka/TkaSchoolPicker";
import { TKA_STATUS_LABEL } from "@/constant/tka";
import { useTkaEditLock } from "@/hooks/useTkaEditLock";
import { getGsFieldErrors, GsApiError } from "@/libs/api";
import { showToast } from "@/libs/toast";
import {
  cn,
  latexTextToTiptapHtml,
  tiptapHtmlToLatexHtml,
} from "@/libs/utils";
import {
  useCreateTka,
  useRichTextUpload,
  useTkaAnalytics,
  useTkaDetail,
  useUpdateTka,
} from "@/services";
import type {
  CreateTKATestInput,
  TKAQuestion,
  TKAQuestionInput,
  TKAQuestionType,
  TKAStatus,
  UpdateTKATestInput,
} from "@/types/tka";
import {
  formatTkaDateTime,
  getTkaQuestionDraftStatus,
  getTkaQuestionFieldErrors,
  getTkaQuestionFirstErrorMessage,
  hasTkaQuestionFieldErrors,
  toDateTimeLocalValue,
  toIsoOrUndefined,
  validateTkaPublishGate,
  validateTkaQuestionDraft,
  type TkaQuestionDraftStatus,
} from "@/utils/tka";
import {
  getTkaQuestionErrorsFromFieldMap,
  getTkaQuestionIndicesFromFieldMap,
  mergeTkaQuestionFieldErrors,
  parseTkaValidationErrors,
  scrollToFirstTkaError,
} from "@/utils/tkaValidationErrors";

const MathEditor = dynamic(() => import("@/components/atoms/MathEditor"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[80px] rounded-2xl border border-[#D1D5DB] bg-[#F9FAFB]" />
  ),
});

type Role = "admin" | "teacher";

interface IOptionDraft {
  id?: string;
  optionText: string;
  isCorrect: boolean;
}

interface IStatementDraft {
  id?: string;
  statementText: string;
  isTrue: boolean | null;
}

interface IQuestionDraft {
  id: string;
  questionType: TKAQuestionType;
  questionText: string;
  options: IOptionDraft[];
  statements: IStatementDraft[];
}

const inputClass =
  "w-full rounded-2xl border border-[#D1D5DB] px-4 py-3 text-sm outline-none transition placeholder:text-[#9CA3AF] focus:border-lottie-teal focus:ring-2 focus:ring-lottie-mint-glow/50 disabled:cursor-not-allowed disabled:bg-[#F9FAFB] disabled:text-[#9CA3AF]";

const QUESTION_STATUS_LABEL: Record<TkaQuestionDraftStatus, string> = {
  empty: "Belum diisi",
  incomplete: "Belum lengkap",
  complete: "Terisi lengkap",
};

const QUESTION_STATUS_CHIP_CLASS: Record<TkaQuestionDraftStatus, string> = {
  empty: "border-[#E5E7EB] bg-[#F3F4F6] text-[#6B7280]",
  incomplete: "border-amber-200 bg-amber-50 text-amber-700",
  complete: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const QUESTION_STATUS_DOT_CLASS: Record<TkaQuestionDraftStatus, string> = {
  empty: "bg-[#9CA3AF]",
  incomplete: "bg-amber-500",
  complete: "bg-emerald-500",
};

function createOption(): IOptionDraft {
  return { optionText: "", isCorrect: false };
}

function createStatement(): IStatementDraft {
  return { statementText: "", isTrue: null };
}

function createQuestion(type: TKAQuestionType = "MULTIPLE_CHOICE"): IQuestionDraft {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    questionType: type,
    questionText: "",
    options:
      type === "COMPLEX_TRUE_FALSE"
        ? []
        : [createOption(), createOption()],
    statements:
      type === "COMPLEX_TRUE_FALSE" ? [createStatement()] : [],
  };
}

function hydrateQuestion(question: TKAQuestion): IQuestionDraft {
  return {
    id: question.id,
    questionType: question.questionType,
    questionText: latexTextToTiptapHtml(question.questionText ?? ""),
    options: (question.options ?? []).map((option) => ({
      id: option.id,
      optionText: latexTextToTiptapHtml(option.optionText ?? ""),
      isCorrect: option.isCorrect,
    })),
    statements: (question.statements ?? []).map((statement) => ({
      id: statement.id,
      statementText: latexTextToTiptapHtml(statement.statementText ?? ""),
      isTrue: statement.isTrue,
    })),
  };
}

function toQuestionInputs(questions: IQuestionDraft[]): TKAQuestionInput[] {
  return questions.map((question, index) => ({
    questionNumber: index + 1,
    questionType: question.questionType,
    questionText: tiptapHtmlToLatexHtml(question.questionText) || "",
    options:
      question.questionType === "COMPLEX_TRUE_FALSE"
        ? undefined
        : question.options.map((option) => ({
            id: option.id,
            optionText: tiptapHtmlToLatexHtml(option.optionText) || "",
            isCorrect: option.isCorrect,
          })),
    statements:
      question.questionType === "COMPLEX_TRUE_FALSE"
        ? question.statements.map((statement) => ({
            id: statement.id,
            statementText:
              tiptapHtmlToLatexHtml(statement.statementText) || "",
            isTrue: statement.isTrue === true,
          }))
        : undefined,
  }));
}

export default function TeacherCreateTKAContent({
  editId,
  role = "teacher",
}: {
  editId?: string;
  role?: Role;
}) {
  const router = useRouter();
  const listPath =
    role === "admin"
      ? "/admin/dashboard/manage-tka"
      : "/teacher/dashboard/manage-tka";

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
  } = useTkaDetail(editId ?? "", Boolean(editId));
  const { data: analytics, isLoading: isAnalyticsLoading } = useTkaAnalytics(
    editId ?? "",
    { limit: 1 },
    Boolean(editId),
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [schoolYear, setSchoolYear] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [status, setStatus] = useState<TKAStatus>("DRAFT");
  const [accessCode, setAccessCode] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [schoolLabel, setSchoolLabel] = useState("");
  const [questions, setQuestions] = useState<IQuestionDraft[]>([
    createQuestion(),
  ]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [questionsDirty, setQuestionsDirty] = useState(false);
  const [showQuestionErrors, setShowQuestionErrors] = useState(false);
  const [hydrated, setHydrated] = useState(!editId);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverFieldErrors, setServerFieldErrors] = useState<
    Record<string, string>
  >({});
  const accessCodeRef = useRef<HTMLInputElement | null>(null);
  const questionPanelRef = useRef<HTMLDivElement | null>(null);

  const createMutation = useCreateTka();
  const updateMutation = useUpdateTka(editId ?? "");
  const {
    onImageUpload: handleImageUpload,
    onImageDelete: handleImageDelete,
    isUploadingImage,
  } = useRichTextUpload();

  const isEditLockEnabled =
    Boolean(editId) && Boolean(detail) && detail?.status !== "COMPLETED";
  const editLock = useTkaEditLock({
    testId: editId ?? "",
    enabled: isEditLockEnabled,
    onIdleReleased: () => {
      showToast.warning("Sesi edit berakhir karena tidak ada aktivitas.");
      router.replace(listPath);
    },
    keepaliveReleaseUrl: editId ? `/api/tka/${editId}/edit-lock` : undefined,
  });

  const joinedCount = analytics?.overview.joinedCount ?? 0;
  const isCompleted = detail?.status === "COMPLETED";
  const isLocked =
    isCompleted || (Boolean(editId) && isAnalyticsLoading) || joinedCount > 0;
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isSaveBlockedByLock =
    isEditLockEnabled && (!editLock.isReady || Boolean(editLock.conflict));

  const questionInputs = useMemo(() => toQuestionInputs(questions), [questions]);
  const questionStatuses = useMemo(
    () => questions.map(getTkaQuestionDraftStatus),
    [questions],
  );
  const questionFieldErrors = useMemo(
    () => questions.map(getTkaQuestionFieldErrors),
    [questions],
  );
  const serverQuestionIndices = useMemo(
    () => getTkaQuestionIndicesFromFieldMap(serverFieldErrors),
    [serverFieldErrors],
  );
  const serverQuestionIndexSet = useMemo(
    () => new Set(serverQuestionIndices),
    [serverQuestionIndices],
  );
  const safeActiveIndex = Math.min(
    activeQuestionIndex,
    Math.max(questions.length - 1, 0),
  );
  const activeQuestionStatus = questionStatuses[safeActiveIndex] ?? "empty";
  const activeLocalQuestionErrors = questionFieldErrors[safeActiveIndex] ?? {
    options: {},
    statements: {},
  };
  const activeServerQuestionErrors = useMemo(
    () => getTkaQuestionErrorsFromFieldMap(serverFieldErrors, safeActiveIndex),
    [serverFieldErrors, safeActiveIndex],
  );
  const activeFieldErrors = mergeTkaQuestionFieldErrors(
    activeServerQuestionErrors,
    activeLocalQuestionErrors,
  );
  const showActiveQuestionErrors =
    (showQuestionErrors || serverQuestionIndexSet.has(safeActiveIndex)) &&
    hasTkaQuestionFieldErrors(activeFieldErrors);
  const hasAnyQuestionErrors =
    (showQuestionErrors &&
      questionFieldErrors.some(hasTkaQuestionFieldErrors)) ||
    serverQuestionIndices.length > 0;

  useEffect(() => {
    if (!editId || !detail || hydrated) return;
    setTitle(detail.title);
    setDescription(detail.description ?? "");
    setSchoolYear(detail.schoolYear ?? "");
    setDurationMinutes(String(detail.durationMinutes));
    setStatus(detail.status);
    setAccessCode("");
    setStartAt(toDateTimeLocalValue(detail.startAt));
    setEndAt(toDateTimeLocalValue(detail.endAt));
    setSchoolId(detail.schoolId);
    setSchoolLabel(detail.schoolName);
    setQuestions(
      detail.questions.length > 0
        ? detail.questions.map(hydrateQuestion)
        : [createQuestion()],
    );
    setActiveQuestionIndex(0);
    setQuestionsDirty(false);
    setHydrated(true);
  }, [detail, editId, hydrated]);

  const statusOptions = useMemo(() => {
    if (!editId) return ["DRAFT", "AVAILABLE"] as TKAStatus[];
    if (detail?.status === "DRAFT") return ["DRAFT", "AVAILABLE"] as TKAStatus[];
    if (detail?.status === "COMPLETED") return ["COMPLETED"] as TKAStatus[];
    return (
      isLocked ? ["AVAILABLE", "COMPLETED"] : ["DRAFT", "AVAILABLE", "COMPLETED"]
    ) as TKAStatus[];
  }, [detail?.status, editId, isLocked]);

  const clearFieldErrors = (
    predicate: (field: string) => boolean,
  ) => {
    const filterErrors = (current: Record<string, string>) => {
      const entries = Object.entries(current).filter(
        ([field]) => !predicate(field),
      );
      if (entries.length === Object.keys(current).length) return current;
      return Object.fromEntries(entries);
    };
    setFieldErrors(filterErrors);
    setServerFieldErrors(filterErrors);
  };

  const clearFieldError = (field: string) => {
    clearFieldErrors((current) => current === field);
  };

  const clearQuestionFieldErrors = (questionIndex: number) => {
    const prefix = `questions[${questionIndex}]`;
    clearFieldErrors(
      (field) => field === "questions" || field.startsWith(prefix),
    );
  };

  const clearAllQuestionFieldErrors = () => {
    clearFieldErrors(
      (field) => field === "questions" || field.startsWith("questions["),
    );
  };

  const updateQuestion = (
    questionId: string,
    updater: (question: IQuestionDraft) => IQuestionDraft,
  ) => {
    const questionIndex = questions.findIndex(
      (question) => question.id === questionId,
    );
    setQuestions((current) =>
      current.map((question) =>
        question.id === questionId ? updater(question) : question,
      ),
    );
    setQuestionsDirty(true);
    if (questionIndex >= 0) {
      clearQuestionFieldErrors(questionIndex);
    }
  };

  const updateQuestionType = (
    questionId: string,
    questionType: TKAQuestionType,
  ) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      questionType,
      options:
        questionType === "COMPLEX_TRUE_FALSE"
          ? []
          : question.options.length >= 2
            ? question.options
            : [createOption(), createOption()],
      statements:
        questionType === "COMPLEX_TRUE_FALSE"
          ? question.statements.length > 0
            ? question.statements
            : [createStatement()]
          : [],
    }));
  };

  const updateOption = (
    questionId: string,
    index: number,
    patch: Partial<IOptionDraft>,
  ) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      options: question.options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...patch } : option,
      ),
    }));
  };

  const updateStatement = (
    questionId: string,
    index: number,
    patch: Partial<IStatementDraft>,
  ) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      statements: question.statements.map((statement, statementIndex) =>
        statementIndex === index ? { ...statement, ...patch } : statement,
      ),
    }));
  };

  const addOption = (questionId: string) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      options: [...question.options, createOption()],
    }));
  };

  const removeOption = (questionId: string, index: number) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      options:
        question.options.length <= 2
          ? question.options
          : question.options.filter((_, optionIndex) => optionIndex !== index),
    }));
  };

  const addStatement = (questionId: string) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      statements: [...question.statements, createStatement()],
    }));
  };

  const removeStatement = (questionId: string, index: number) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      statements:
        question.statements.length <= 1
          ? question.statements
          : question.statements.filter(
              (_, statementIndex) => statementIndex !== index,
            ),
    }));
  };

  const scrollToQuestionPanel = () => {
    requestAnimationFrame(() => {
      questionPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const goToQuestion = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    if (nextIndex === safeActiveIndex) return;

    if (!isLocked && !isCompleted && activeQuestionStatus === "incomplete") {
      const error = validateTkaQuestionDraft(questions[safeActiveIndex]);
      showToast.warning(
        `Soal ${safeActiveIndex + 1} belum lengkap: ${
          error ?? "periksa kembali isian soal"
        }`,
      );
    }

    setActiveQuestionIndex(nextIndex);
    scrollToQuestionPanel();
  };

  const addQuestion = () => {
    setQuestions((current) => [...current, createQuestion()]);
    setQuestionsDirty(true);
    clearAllQuestionFieldErrors();
    setActiveQuestionIndex(questions.length);
    scrollToQuestionPanel();
  };

  const removeQuestion = (questionId: string) => {
    if (questions.length <= 1) return;
    const removeIndex = questions.findIndex(
      (question) => question.id === questionId,
    );
    setQuestions((current) =>
      current.filter((question) => question.id !== questionId),
    );
    setQuestionsDirty(true);
    clearAllQuestionFieldErrors();
    setActiveQuestionIndex((current) => {
      if (removeIndex < 0) return current;
      if (removeIndex < current) return current - 1;
      return Math.min(current, questions.length - 2);
    });
    scrollToQuestionPanel();
  };

  const validateForm = (questionInputs: TKAQuestionInput[]) => {
    const errors: Record<string, string> = {};

    if (title.trim().length < 3) {
      errors.title = "Judul minimal 3 karakter";
    }

    const duration = Number(durationMinutes);
    if (!Number.isInteger(duration) || duration < 1 || duration > 600) {
      errors.durationMinutes = "Durasi harus 1 sampai 600 menit";
    }

    if (role === "admin" && !editId && !schoolId) {
      errors.schoolId = "Pilih sekolah terlebih dahulu";
    }

    if (accessCode.trim() && accessCode.trim().length < 4) {
      errors.accessCode = "Kode akses minimal 4 karakter";
    }
    if (accessCode.trim().length > 50) {
      errors.accessCode = "Kode akses maksimal 50 karakter";
    }

    if ((startAt && !endAt) || (!startAt && endAt)) {
      errors.endAt = "Jadwal harus diisi berpasangan";
    }

    if (editId && detail?.startAt && (!startAt || !endAt)) {
      errors.endAt = "Jadwal yang sudah ada tidak dapat dikosongkan";
    }

    const startIso = toIsoOrUndefined(startAt);
    const endIso = toIsoOrUndefined(endAt);
    if (startIso && endIso && new Date(startIso) >= new Date(endIso)) {
      errors.endAt = "Waktu mulai harus lebih awal dari waktu selesai";
    }

    let firstInvalidQuestionIndex: number | null = null;

    for (let index = 0; index < questions.length; index++) {
      const questionError = validateTkaQuestionDraft(questions[index]);
      if (questionError) {
        errors.questions = `Lengkapi seluruh isian pada soal nomor ${
          index + 1
        }: ${questionError}`;
        firstInvalidQuestionIndex = index;
        break;
      }
    }

    setShowQuestionErrors(firstInvalidQuestionIndex !== null);

    if (firstInvalidQuestionIndex !== null) {
      setActiveQuestionIndex(firstInvalidQuestionIndex);
      scrollToQuestionPanel();
    }

    const publishError = validateTkaPublishGate({
      status,
      questions: questionInputs,
      startAt: startIso,
      endAt: endIso,
    });
    if (publishError) {
      errors.publish = publishError;
    }

    setFieldErrors(errors);
    return errors;
  };

  const persistTka = (keepEditing: boolean) => {
    if (isCompleted) return;

    if (isEditLockEnabled && !editLock.lockToken) {
      showToast.error(
        "Kunci edit belum diperoleh. Muat ulang halaman lalu coba lagi.",
      );
      return;
    }

    const errors = validateForm(questionInputs);
    if (Object.keys(errors).length > 0) {
      const questionMessages = questionFieldErrors.flatMap(
        (fieldErrors, index) => {
          const message = getTkaQuestionFirstErrorMessage(fieldErrors);
          return message ? [`Soal ${index + 1}: ${message}`] : [];
        },
      );
      const settingMessages = Object.entries(errors)
        .filter(([field]) => field !== "questions")
        .map(([, message]) => message);
      const messages = [...new Set([...questionMessages, ...settingMessages])];

      showToast.error(messages[0] ?? "Periksa kembali isian TKA", {
        description:
          messages.length > 1 ? messages.slice(1).join(" • ") : undefined,
      });
      return;
    }

    setServerFieldErrors({});

    if (isLocked && questionsDirty) {
      showToast.error(
        "Bank soal tidak dapat diubah karena sudah ada siswa yang mengerjakan",
      );
      return;
    }

    const startIso = toIsoOrUndefined(startAt);
    const endIso = toIsoOrUndefined(endAt);

    if (!editId) {
      const payload: CreateTKATestInput = {
        title: title.trim(),
        description: description.trim() || undefined,
        schoolYear: schoolYear.trim() || undefined,
        durationMinutes: Number(durationMinutes),
        status: status === "AVAILABLE" ? "AVAILABLE" : "DRAFT",
        accessCode: accessCode.trim() || undefined,
        startAt: startIso,
        endAt: endIso,
        questions: questionInputs.length > 0 ? questionInputs : undefined,
        ...(role === "admin"
          ? {
              schoolId,
            }
          : {}),
      };

      createMutation.mutate(payload, {
        onSuccess: () => {
          showToast.success("TKA berhasil dibuat");
          router.push(listPath);
        },
        onError: (error) => handleMutationError(error),
      });
      return;
    }

    const payload: UpdateTKATestInput = {
      title: title.trim(),
      description: description.trim() || null,
      schoolYear: schoolYear.trim() || null,
      status,
      accessCode: accessCode.trim() || undefined,
      startAt: startIso,
      endAt: endIso,
    };

    if (isEditLockEnabled && editLock.lockToken) {
      payload.lockToken = editLock.lockToken;
      if (editLock.editVersion !== undefined) {
        payload.expectedVersion = editLock.editVersion;
      }
      payload.keepLock = keepEditing;
    }

    if (!isLocked) {
      payload.durationMinutes = Number(durationMinutes);
      if (questionsDirty) {
        payload.questions = questionInputs;
      }
    }

    updateMutation.mutate(payload, {
      onSuccess: (updated) => {
        if (keepEditing && updated.status !== "COMPLETED") {
          editLock.syncEditVersion(updated.editVersion);
          editLock.continueEditing();
          setTitle(updated.title);
          setDescription(updated.description ?? "");
          setSchoolYear(updated.schoolYear ?? "");
          setDurationMinutes(String(updated.durationMinutes));
          setStatus(updated.status);
          setAccessCode("");
          setStartAt(toDateTimeLocalValue(updated.startAt));
          setEndAt(toDateTimeLocalValue(updated.endAt));
          setSchoolId(updated.schoolId);
          setSchoolLabel(updated.schoolName);
          setQuestions(
            updated.questions.length > 0
              ? updated.questions.map(hydrateQuestion)
              : [createQuestion()],
          );
          setActiveQuestionIndex((current) =>
            Math.min(current, Math.max(updated.questions.length - 1, 0)),
          );
          setQuestionsDirty(false);
          setFieldErrors({});
          setServerFieldErrors({});
          setShowQuestionErrors(false);
          showToast.success("TKA berhasil disimpan");
          return;
        }

        editLock.markReleasedAfterSave();
        showToast.success("TKA berhasil diperbarui");
        router.push(listPath);
      },
      onError: (error) => handleMutationError(error),
    });
  };

  const handleSave = () => persistTka(false);
  const handleSaveAndContinue = () => persistTka(true);

  const handleMutationError = (error: Error) => {
    if (error instanceof GsApiError) {
      if (editLock.reportLockConflict(error)) return;

      const apiFieldErrors = getGsFieldErrors(error.errors);
      const parsed = parseTkaValidationErrors(apiFieldErrors);
      const nextErrors: Record<string, string> = {};
      for (const fieldError of apiFieldErrors) {
        nextErrors[fieldError.field] = fieldError.message;
      }

      setServerFieldErrors(parsed.fieldMap);
      setShowQuestionErrors(parsed.questionIndices.length > 0);

      const firstQuestionIndex = parsed.questionIndices.find(
        (index) => index >= 0 && index < questions.length,
      );
      if (firstQuestionIndex !== undefined) {
        setActiveQuestionIndex(firstQuestionIndex);
      }

      if (
        error.status === 409 &&
        error.message.toLowerCase().includes("kode akses")
      ) {
        nextErrors.accessCode = error.message;
        accessCodeRef.current?.focus();
        accessCodeRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      } else if (parsed.firstErrorField) {
        const firstErrorField = parsed.firstErrorField;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            scrollToFirstTkaError(firstErrorField);
          });
        });
      }

      setFieldErrors(nextErrors);
    }
    showToast.error(error.message);
  };

  if (editId && isDetailLoading) {
    return (
      <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
        Memuat TKA...
      </div>
    );
  }

  if (editId && isDetailError) {
    return (
      <div className="getmath-card space-y-3 p-8 text-center text-sm text-rose-600">
        <p>{detailError.message}</p>
        <button
          type="button"
          onClick={() => router.push(listPath)}
          className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
        >
          Kembali ke daftar TKA
        </button>
      </div>
    );
  }

  return (
    <section className="w-full space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => router.push(listPath)}
            className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-lottie-teal"
          >
            <ChevronLeftIcon className="h-4 w-4" /> Kembali
          </button>
          <h1 className="text-xl font-semibold leading-tight text-[#111827]">
            {editId ? "Edit TKA" : "Buat TKA"}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {role === "admin"
              ? "Atur TKA untuk sekolah target"
              : "TKA akan otomatis terhubung ke sekolahmu"}
          </p>
        </div>

        {!isCompleted && (
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isSaveBlockedByLock}
            className="rounded-2xl bg-lottie-teal px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? "Menyimpan..." : "Simpan TKA"}
          </button>
        )}
      </header>

      {isLocked && (
        <AlertBanner variant="warning">
          {isCompleted
            ? "TKA sudah selesai dan tidak dapat diubah."
            : "Sudah ada siswa yang mengerjakan TKA ini. Bank soal, durasi, dan pengembalian ke Draft dikunci."}
        </AlertBanner>
      )}

      {isEditLockEnabled &&
        !editLock.conflict &&
        !editLock.isReady &&
        !editLock.acquisitionError && (
          <AlertBanner variant="info">
            Mengambil kunci edit TKA...
          </AlertBanner>
        )}

      {isEditLockEnabled &&
        !editLock.conflict &&
        !editLock.isReady &&
        editLock.acquisitionError && (
          <AlertBanner
            variant="error"
            action={{
              label: "Coba Lagi",
              onClick: () => {
                void editLock.retryAcquire();
              },
            }}
          >
            {editLock.acquisitionError}
          </AlertBanner>
        )}

      {editLock.idleWarningSecondsLeft !== null && (
        <AlertBanner
          variant="warning"
          action={{
            label: "Lanjutkan Mengedit",
            onClick: editLock.continueEditing,
          }}
        >
          Tidak ada aktivitas terdeteksi. Sesi edit akan berakhir dalam{" "}
          {editLock.idleWarningSecondsLeft} detik agar guru lain dapat mengedit.
        </AlertBanner>
      )}

      <section className="getmath-card space-y-4 p-5">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[#4B5563]">
            Judul TKA <span className="text-[#EF4444]">*</span>
          </label>
          <input
            value={title}
            data-error-field="title"
            onChange={(event) => {
              setTitle(event.target.value);
              clearFieldError("title");
            }}
            maxLength={255}
            disabled={isCompleted}
            className={cn(inputClass, fieldErrors.title && "border-rose-400")}
            placeholder="Contoh: Try Out TKA Matematika Semester Ganjil"
          />
          {fieldErrors.title && (
            <p className="text-xs text-rose-600">{fieldErrors.title}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[#4B5563]">
            Deskripsi
          </label>
          <textarea
            value={description}
            data-error-field="description"
            onChange={(event) => {
              setDescription(event.target.value);
              clearFieldError("description");
            }}
            maxLength={2000}
            rows={3}
            disabled={isCompleted}
            className={cn(
              inputClass,
              "resize-none",
              fieldErrors.description && "border-rose-400",
            )}
            placeholder="Deskripsi singkat TKA..."
          />
          {fieldErrors.description && (
            <p className="text-xs text-rose-600">{fieldErrors.description}</p>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#4B5563]">
              Tahun Ajaran
            </label>
            <input
              value={schoolYear}
              data-error-field="schoolYear"
              onChange={(event) => {
                setSchoolYear(event.target.value);
                clearFieldError("schoolYear");
              }}
              maxLength={50}
              disabled={isCompleted}
              className={cn(
                inputClass,
                fieldErrors.schoolYear && "border-rose-400",
              )}
              placeholder="2026/2027"
            />
            {fieldErrors.schoolYear && (
              <p className="text-xs text-rose-600">{fieldErrors.schoolYear}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#4B5563]">
              Durasi (menit) <span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="number"
              min={1}
              max={600}
              value={durationMinutes}
              data-error-field="durationMinutes"
              onChange={(event) => {
                setDurationMinutes(event.target.value);
                clearFieldError("durationMinutes");
              }}
              disabled={isCompleted || (isLocked && Boolean(editId))}
              className={cn(
                inputClass,
                fieldErrors.durationMinutes && "border-rose-400",
              )}
            />
            {fieldErrors.durationMinutes && (
              <p className="text-xs text-rose-600">
                {fieldErrors.durationMinutes}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#4B5563]">
              Status
            </label>
            <select
              value={status}
              data-error-field="status"
              onChange={(event) => {
                setStatus(event.target.value as TKAStatus);
                clearFieldError("status");
                clearFieldError("publish");
              }}
              disabled={isCompleted}
              className={cn(
                inputClass,
                fieldErrors.status && "border-rose-400",
              )}
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {TKA_STATUS_LABEL[option]}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <p className="text-xs text-rose-600">{fieldErrors.status}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#4B5563]">
              Kode Akses
            </label>
            <input
              ref={accessCodeRef}
              value={accessCode}
              data-error-field="accessCode"
              onChange={(event) => {
                setAccessCode(event.target.value);
                clearFieldError("accessCode");
              }}
              disabled={isCompleted}
              maxLength={50}
              className={cn(
                inputClass,
                fieldErrors.accessCode && "border-rose-400",
              )}
              placeholder={
                editId && detail?.accessCode
                  ? `Kode saat ini: ${detail.accessCode}`
                  : "Kosongkan untuk dibuat otomatis"
              }
            />
            {fieldErrors.accessCode && (
              <p className="text-xs text-rose-600">{fieldErrors.accessCode}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#4B5563]">
              Mulai
            </label>
            <input
              type="datetime-local"
              value={startAt}
              data-error-field="startAt"
              onChange={(event) => {
                setStartAt(event.target.value);
                clearFieldError("startAt");
                clearFieldError("publish");
              }}
              disabled={isCompleted}
              className={cn(
                inputClass,
                fieldErrors.startAt && "border-rose-400",
              )}
            />
            {fieldErrors.startAt && (
              <p className="text-xs text-rose-600">{fieldErrors.startAt}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-[#4B5563]">
              Selesai
            </label>
            <input
              type="datetime-local"
              value={endAt}
              data-error-field="endAt"
              onChange={(event) => {
                setEndAt(event.target.value);
                clearFieldError("endAt");
                clearFieldError("publish");
              }}
              disabled={isCompleted}
              className={cn(inputClass, fieldErrors.endAt && "border-rose-400")}
            />
            {fieldErrors.endAt && (
              <p className="text-xs text-rose-600">{fieldErrors.endAt}</p>
            )}
          </div>

          {role === "admin" && (
            <div className="space-y-1.5" data-error-field="schoolId">
              <label className="text-sm font-semibold text-[#4B5563]">
                Sekolah <span className="text-[#EF4444]">*</span>
              </label>
              {editId ? (
                <input
                  value={detail?.schoolName ?? ""}
                  disabled
                  className={inputClass}
                />
              ) : (
                <TkaSchoolPicker
                  valueLabel={schoolLabel}
                  onChange={(nextSchoolId, nextSchoolLabel) => {
                    setSchoolId(nextSchoolId);
                    setSchoolLabel(nextSchoolLabel);
                    clearFieldError("schoolId");
                  }}
                  required
                  disabled={isCompleted}
                />
              )}
              {fieldErrors.schoolId && (
                <p className="text-xs text-rose-600">{fieldErrors.schoolId}</p>
              )}
            </div>
          )}

          {editId && detail && (
            <div className="space-y-1.5 md:col-span-2">
              <p className="text-xs text-[#9CA3AF]">
                Dibuat {formatTkaDateTime(detail.createdAt)} · Diperbarui{" "}
                {formatTkaDateTime(detail.updatedAt)}
              </p>
            </div>
          )}
        </div>

        {fieldErrors.publish && (
          <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {fieldErrors.publish}
          </p>
        )}
        {fieldErrors.questions && (
          <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {fieldErrors.questions}
          </p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Bank Soal
            </h2>
            <p className="text-sm text-[#9CA3AF]">
              {questions.length} soal · bobot{" "}
              {questions.length > 0
                ? Math.round((100 / questions.length) * 100) / 100
                : 0}{" "}
              per soal
            </p>
          </div>
          <button
            type="button"
            onClick={addQuestion}
            disabled={isCompleted || isLocked}
            className="inline-flex items-center gap-2 rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            <PlusIcon className="h-4 w-4" /> Tambah Soal
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="getmath-card h-fit space-y-3 p-4 lg:sticky lg:top-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#111827]">
                Navigasi Soal
              </p>
              <span className="text-xs text-[#9CA3AF]">
                {questions.length} soal
              </span>
            </div>

            <div
              className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-4"
              role="group"
              aria-label="Navigasi soal"
            >
              {questions.map((question, questionIndex) => {
                const status = questionStatuses[questionIndex] ?? "empty";
                const isActive = questionIndex === safeActiveIndex;
                const hasErrors =
                  serverQuestionIndexSet.has(questionIndex) ||
                  (showQuestionErrors &&
                    hasTkaQuestionFieldErrors(
                      questionFieldErrors[questionIndex],
                    ));
                const statusLabel = hasErrors
                  ? "Perlu diperbaiki"
                  : QUESTION_STATUS_LABEL[status];
                return (
                  <button
                    key={question.id}
                    type="button"
                    aria-pressed={isActive}
                    aria-label={`Soal ${questionIndex + 1} - ${statusLabel}`}
                    title={`Soal ${questionIndex + 1} - ${statusLabel}`}
                    onClick={() => goToQuestion(questionIndex)}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-xl border text-sm font-semibold transition",
                      isActive
                        ? hasErrors
                          ? "border-rose-500 bg-lottie-teal text-white shadow-sm ring-2 ring-rose-300 ring-offset-1"
                          : "border-lottie-teal bg-lottie-teal text-white shadow-sm ring-2 ring-lottie-teal/30 ring-offset-1"
                        : hasErrors
                          ? "border-rose-300 bg-rose-50 text-rose-700 hover:border-rose-400"
                          : status === "complete"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300"
                            : status === "incomplete"
                              ? "border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-300"
                              : "border-[#E5E7EB] bg-white text-[#9CA3AF] hover:border-[#D1D5DB] hover:text-[#6B7280]",
                    )}
                  >
                    {questionIndex + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3">
              {(
                ["complete", "incomplete", "empty"] as TkaQuestionDraftStatus[]
              ).map((status) => (
                <p
                  key={status}
                  className="flex items-center gap-2 text-xs text-[#6B7280]"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      QUESTION_STATUS_DOT_CLASS[status],
                    )}
                  />
                  {QUESTION_STATUS_LABEL[status]}
                </p>
              ))}
              {hasAnyQuestionErrors && (
                <p className="flex items-center gap-2 text-xs text-[#6B7280]">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Perlu diperbaiki
                </p>
              )}
            </div>
          </aside>

          <div ref={questionPanelRef} className="scroll-mt-4">
            {questions.map((question, questionIndex) => {
              if (questionIndex !== safeActiveIndex) return null;
              return (
          <article key={question.id} className="getmath-card space-y-4 p-5" data-error-question={questionIndex}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lottie-teal text-sm font-semibold text-white">
                  {questionIndex + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#111827]">
                    Soal {questionIndex + 1} dari {questions.length}
                  </p>
                  <span
                    className={cn(
                      "mt-1 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
                      showActiveQuestionErrors
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : QUESTION_STATUS_CHIP_CLASS[activeQuestionStatus],
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        showActiveQuestionErrors
                          ? "bg-rose-500"
                          : QUESTION_STATUS_DOT_CLASS[activeQuestionStatus],
                      )}
                    />
                    {showActiveQuestionErrors
                      ? "Perlu diperbaiki"
                      : QUESTION_STATUS_LABEL[activeQuestionStatus]}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={question.questionType}
                  onChange={(event) =>
                    updateQuestionType(
                      question.id,
                      event.target.value as TKAQuestionType,
                    )
                  }
                  disabled={isCompleted || isLocked}
                  className="rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
                >
                  <option value="MULTIPLE_CHOICE">Pilihan Ganda</option>
                  <option value="MCMA">Pilihan Ganda Kompleks (MCMA)</option>
                  <option value="COMPLEX_TRUE_FALSE">Benar/Salah Kompleks</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeQuestion(question.id)}
                  disabled={isCompleted || isLocked || questions.length <= 1}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm font-semibold text-[#DC2626] disabled:opacity-40"
                >
                  <TrashIcon className="h-4 w-4" /> Hapus
                </button>
              </div>
            </div>

            {showActiveQuestionErrors && (
              <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                Lengkapi seluruh isian pada soal nomor {questionIndex + 1}.
                {activeFieldErrors.general
                  ? ` ${activeFieldErrors.general}`
                  : ""}
              </p>
            )}

            <div
              className="space-y-1.5"
              data-error-field={`questions[${questionIndex}].questionText`}
            >
              <label className="text-sm font-semibold text-[#4B5563]">
                Pertanyaan <span className="text-[#EF4444]">*</span>
              </label>
              <MathEditor
                key={`${question.id}-prompt`}
                value={question.questionText}
                onChange={(value) =>
                  updateQuestion(question.id, (current) => ({
                    ...current,
                    questionText: value,
                  }))
                }
                placeholder="Masukkan teks soal..."
                disabled={isCompleted || isLocked}
                isUploadingImage={isUploadingImage}
                onImageUpload={handleImageUpload}
                onImageDelete={handleImageDelete}
                className={cn(
                  showActiveQuestionErrors &&
                    activeFieldErrors.questionText &&
                    "ring-2 ring-rose-300",
                )}
              />
              {showActiveQuestionErrors && activeFieldErrors.questionText && (
                <p className="text-xs font-medium text-rose-600">
                  {activeFieldErrors.questionText}
                </p>
              )}
            </div>

            {question.questionType !== "COMPLEX_TRUE_FALSE" ? (
              <div
                className="space-y-3"
                data-error-field={`questions[${questionIndex}].options`}
              >
                <p className="text-sm font-semibold text-[#4B5563]">
                  Opsi Jawaban
                </p>
                {showActiveQuestionErrors && activeFieldErrors.correctAnswer && (
                  <p className="text-xs font-medium text-rose-600">
                    {activeFieldErrors.correctAnswer}
                  </p>
                )}
                {question.options.map((option, optionIndex) => (
                  <div
                    key={`${question.id}-option-${optionIndex}`}
                    className="flex items-start gap-2"
                  >
                    <input
                      type={
                        question.questionType === "MCMA"
                          ? "checkbox"
                          : "radio"
                      }
                      name={`correct-${question.id}`}
                      checked={option.isCorrect}
                      onChange={(event) =>
                        updateQuestion(question.id, (current) => ({
                          ...current,
                          options: current.options.map((item, index) => ({
                            ...item,
                            isCorrect:
                              index === optionIndex
                                ? event.target.checked
                                : question.questionType === "MCMA"
                                  ? item.isCorrect
                                  : false,
                          })),
                        }))
                      }
                      disabled={isCompleted || isLocked}
                      className={cn(
                        "mt-3 h-4 w-4 accent-lottie-teal",
                        showActiveQuestionErrors &&
                          activeFieldErrors.correctAnswer &&
                          "ring-2 ring-rose-300",
                      )}
                    />
                    <div
                      className="flex-1"
                      data-error-field={`questions[${questionIndex}].options[${optionIndex}].optionText`}
                    >
                      <MathEditor
                        key={`${question.id}-option-${optionIndex}-editor`}
                        value={option.optionText}
                        onChange={(value) =>
                          updateOption(question.id, optionIndex, {
                            optionText: value,
                          })
                        }
                        placeholder={`Opsi ${String.fromCharCode(65 + optionIndex)}`}
                        disabled={isCompleted || isLocked}
                        isUploadingImage={isUploadingImage}
                        onImageUpload={handleImageUpload}
                        onImageDelete={handleImageDelete}
                        className={cn(
                          showActiveQuestionErrors &&
                            activeFieldErrors.options[optionIndex] &&
                            "ring-2 ring-rose-300",
                        )}
                      />
                      {showActiveQuestionErrors &&
                        activeFieldErrors.options[optionIndex] && (
                          <p className="mt-1 text-xs font-medium text-rose-600">
                            {activeFieldErrors.options[optionIndex]}
                          </p>
                        )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeOption(question.id, optionIndex)}
                      disabled={
                        isCompleted ||
                        isLocked ||
                        question.options.length <= 2
                      }
                      className="mt-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 disabled:opacity-40"
                      aria-label={`Hapus opsi ${optionIndex + 1}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addOption(question.id)}
                  disabled={isCompleted || isLocked}
                  className="ml-6 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-lottie-teal/40 px-4 py-2 text-sm font-semibold text-lottie-teal disabled:opacity-40"
                >
                  <PlusIcon className="h-4 w-4" /> Tambah opsi
                </button>
              </div>
            ) : (
              <div
                className="space-y-3"
                data-error-field={`questions[${questionIndex}].statements`}
              >
                <p className="text-sm font-semibold text-[#4B5563]">
                  Pernyataan Benar/Salah
                </p>
                <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-[#F8FAFC] text-left text-xs uppercase tracking-wide text-[#64748B]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Pernyataan</th>
                        <th className="w-20 px-3 py-2 text-center font-semibold">
                          Benar
                        </th>
                        <th className="w-20 px-3 py-2 text-center font-semibold">
                          Salah
                        </th>
                        <th className="w-14 px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {question.statements.map((statement, statementIndex) => {
                        const statementError = showActiveQuestionErrors
                          ? activeFieldErrors.statements[statementIndex]
                          : undefined;
                        return (
                          <tr
                            key={`${question.id}-statement-${statementIndex}`}
                            className="border-t border-[#E5E7EB] align-top"
                          >
                            <td
                              className="min-w-[360px] p-3"
                              data-error-field={`questions[${questionIndex}].statements[${statementIndex}].statementText`}
                            >
                              <MathEditor
                                key={`${question.id}-statement-${statementIndex}-editor`}
                                value={statement.statementText}
                                onChange={(value) =>
                                  updateStatement(
                                    question.id,
                                    statementIndex,
                                    {
                                      statementText: value,
                                    },
                                  )
                                }
                                placeholder={`Pernyataan ${statementIndex + 1}`}
                                disabled={isCompleted || isLocked}
                                isUploadingImage={isUploadingImage}
                                onImageUpload={handleImageUpload}
                                onImageDelete={handleImageDelete}
                                className={cn(
                                  statementError?.text &&
                                    "ring-2 ring-rose-300",
                                )}
                              />
                              {statementError?.text && (
                                <p className="mt-1 text-xs font-medium text-rose-600">
                                  {statementError.text}
                                </p>
                              )}
                              {statementError?.answer && (
                                <p className="mt-1 text-xs font-medium text-rose-600">
                                  {statementError.answer}
                                </p>
                              )}
                            </td>
                            {[true, false].map((value) => (
                              <td
                                key={String(value)}
                                className="px-3 py-3 text-center"
                                data-error-field={
                                  value
                                    ? `questions[${questionIndex}].statements[${statementIndex}].isTrue`
                                    : undefined
                                }
                              >
                                <input
                                  type="radio"
                                  name={`statement-${question.id}-${statementIndex}`}
                                  checked={statement.isTrue === value}
                                  onChange={() =>
                                    updateStatement(
                                      question.id,
                                      statementIndex,
                                      {
                                        isTrue: value,
                                      },
                                    )
                                  }
                                  disabled={isCompleted || isLocked}
                                  className={cn(
                                    "h-4 w-4 accent-lottie-teal",
                                    statementError?.answer &&
                                      "ring-2 ring-rose-300",
                                  )}
                                />
                              </td>
                            ))}
                            <td className="px-3 py-3">
                              <button
                                type="button"
                                onClick={() =>
                                  removeStatement(question.id, statementIndex)
                                }
                                disabled={
                                  isCompleted ||
                                  isLocked ||
                                  question.statements.length <= 1
                                }
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 disabled:opacity-40"
                                aria-label={`Hapus pernyataan ${statementIndex + 1}`}
                              >
                                <TrashIcon className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  onClick={() => addStatement(question.id)}
                  disabled={isCompleted || isLocked}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-lottie-teal/40 px-4 py-2 text-sm font-semibold text-lottie-teal disabled:opacity-40"
                >
                  <PlusIcon className="h-4 w-4" /> Tambah pernyataan
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
              <button
                type="button"
                onClick={() => goToQuestion(questionIndex - 1)}
                disabled={questionIndex === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeftIcon className="h-4 w-4" /> Sebelumnya
              </button>
              <p
                className="text-xs font-medium text-[#9CA3AF]"
                aria-live="polite"
              >
                Soal {questionIndex + 1} dari {questions.length}
              </p>
              <button
                type="button"
                onClick={() => goToQuestion(questionIndex + 1)}
                disabled={questionIndex === questions.length - 1}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Selanjutnya <ChevronLeftIcon className="h-4 w-4 rotate-180" />
              </button>
            </div>
          </article>
              );
            })}

            <button
              type="button"
              onClick={addQuestion}
              disabled={isCompleted || isLocked}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-lottie-teal/40 px-6 py-3 text-sm font-semibold text-lottie-teal disabled:opacity-50"
            >
              <PlusIcon className="h-5 w-5" /> Tambah Soal
            </button>
          </div>
        </div>
      </section>

      {!isCompleted && (
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push(listPath)}
            className="rounded-2xl border border-[#E5E7EB] px-5 py-3 text-sm font-semibold text-[#6B7280]"
          >
            Batal
          </button>
          {editId && (
            <button
              type="button"
              onClick={handleSaveAndContinue}
              disabled={isSaving || isSaveBlockedByLock}
              className="rounded-2xl border border-lottie-teal/40 bg-white px-5 py-3 text-sm font-semibold text-lottie-teal disabled:opacity-60"
            >
              {isSaving ? "Menyimpan..." : "Simpan & Tetap Edit"}
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isSaveBlockedByLock}
            className="rounded-2xl bg-lottie-teal px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSaving ? "Menyimpan..." : "Simpan TKA"}
          </button>
        </div>
      )}

      <TkaLockConflictModal
        isOpen={Boolean(editLock.conflict)}
        conflict={editLock.conflict}
        isAdmin={role === "admin"}
        isWorking={editLock.isAcquiring}
        onClose={() => router.push(listPath)}
        onRetry={() => {
          void editLock.retryAcquire();
        }}
        onTakeover={() => {
          void editLock.takeoverMyLock();
        }}
        onForceUnlock={() => {
          void editLock.adminForceUnlockAndAcquire().catch((error) => {
            showToast.error(
              error instanceof Error
                ? error.message
                : "Gagal membuka kunci edit TKA.",
            );
          });
        }}
        onReload={() => window.location.reload()}
      />
    </section>
  );
}
