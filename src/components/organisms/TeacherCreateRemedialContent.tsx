"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ChevronLeftIcon from "@/components/atoms/icons/ChevronLeftIcon";
import PlusIcon from "@/components/atoms/icons/PlusIcon";
import TrashIcon from "@/components/atoms/icons/TrashIcon";
import { Modal } from "@/components/molecules/Modal";
import SearchableInput from "@/components/atoms/SearchableInput";
import { FLEXIBLE_QUESTION_TYPE_LABEL } from "@/constant/flexibleOption";
import { getGsFieldErrors, GsApiError } from "@/libs/api";
import { showToast } from "@/libs/toast";
import {
  cn,
  latexTextToTiptapHtml,
  tiptapHtmlToLatexHtml,
} from "@/libs/utils";
import {
  useGsAssignRemedialTestToTeacher,
  useGsCreateRemedialTest,
  useGsRemedialTestById,
  useGsUpdateRemedialTest,
  useRichTextUpload,
} from "@/services";
import { useSearchUser } from "@/services/hooks/useUser";
import type {
  GsRemedialTest,
  GsRemedialVariant,
} from "@/types/gs-remedial";
import type { PackageLabel, QuestionType } from "@/types/flexibleOption";
import { labelForOption } from "@/utils/flexibleOption";
import {
  getFlexibleQuestionErrorMessage,
  getFlexibleVariantErrors,
  parseFlexibleValidationErrors,
  type ParsedFlexibleValidationErrors,
} from "@/utils/flexibleOptionValidation";
import { scrollToFirstTkaError } from "@/utils/tkaValidationErrors";

const MathEditor = dynamic(() => import("@/components/atoms/MathEditor"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[80px] rounded-2xl border border-[#D1D5DB] bg-[#F9FAFB]" />
  ),
});

type VariantLabel = PackageLabel;
const VARIANT_LABELS: VariantLabel[] = ["A", "B", "C"];

interface IOptionDraft {
  key: string;
  id?: string;
  text: string;
  isCorrect: boolean;
}

interface IStatementDraft {
  key: string;
  id?: string;
  text: string;
  isTrue: boolean;
}

interface IVariantDraft {
  id?: string;
  questionType: QuestionType;
  prompt: string;
  options: IOptionDraft[];
  statements: IStatementDraft[];
  pembahasan: string;
  videoUrl: string;
}

interface IRemedialQuestionDraft {
  id: string;
  variants: Record<VariantLabel, IVariantDraft>;
}

const inputClass =
  "w-full rounded-2xl border border-[#D1D5DB] px-4 py-3 text-sm outline-none transition placeholder:text-[#9CA3AF] focus:border-lottie-teal focus:ring-2 focus:ring-lottie-mint-glow/50";

function draftKey(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createOption(): IOptionDraft {
  return { key: draftKey("o"), text: "", isCorrect: false };
}

function createStatement(): IStatementDraft {
  return { key: draftKey("s"), text: "", isTrue: true };
}

function createVariant(): IVariantDraft {
  return {
    questionType: "MULTIPLE_CHOICE",
    prompt: "",
    options: [createOption(), createOption()],
    statements: [],
    pembahasan: "",
    videoUrl: "",
  };
}

function createQuestion(): IRemedialQuestionDraft {
  return {
    id: draftKey("q"),
    variants: {
      A: createVariant(),
      B: createVariant(),
      C: createVariant(),
    },
  };
}

function hydrateVariant(
  variant?: GsRemedialVariant,
): IVariantDraft {
  if (!variant) return createVariant();
  const questionType = variant.questionType ?? "MULTIPLE_CHOICE";
  const options = [...(variant.options ?? [])].sort(
    (left, right) => (left.orderNumber ?? 0) - (right.orderNumber ?? 0),
  );
  const statements = [...(variant.statements ?? [])].sort(
    (left, right) => (left.orderNumber ?? 0) - (right.orderNumber ?? 0),
  );
  return {
    id: variant.id,
    questionType,
    prompt: latexTextToTiptapHtml(variant.textQuestion ?? ""),
    options:
      options.length > 0
        ? options.map((option) => ({
            key: option.id,
            id: option.id,
            text: latexTextToTiptapHtml(option.textAnswer ?? ""),
            isCorrect: option.isCorrect,
          }))
        : questionType === "COMPLEX_TRUE_FALSE"
          ? []
          : [createOption(), createOption()],
    statements:
      statements.length > 0
        ? statements.map((statement) => ({
            key: statement.id,
            id: statement.id,
            text: latexTextToTiptapHtml(statement.statementText),
            isTrue: statement.isTrue,
          }))
        : questionType === "COMPLEX_TRUE_FALSE"
          ? [createStatement()]
          : [],
    pembahasan: latexTextToTiptapHtml(variant.discussionText ?? ""),
    videoUrl: variant.discussionVideoUrl ?? "",
  };
}

function prefillQuestions(test: GsRemedialTest): IRemedialQuestionDraft[] {
  return test.questions?.length
    ? test.questions.map((question) => ({
        id: question.id,
        variants: {
          A: hydrateVariant(
            question.variants.find((variant) => variant.packageLabel === "A"),
          ),
          B: hydrateVariant(
            question.variants.find((variant) => variant.packageLabel === "B"),
          ),
          C: hydrateVariant(
            question.variants.find((variant) => variant.packageLabel === "C"),
          ),
        },
      }))
    : [createQuestion()];
}

function buildPayload(
  questions: IRemedialQuestionDraft[],
  isUpsert: boolean,
) {
  return questions.map((question, questionIndex) => ({
    ...(isUpsert && !question.id.startsWith("q-") ? { id: question.id } : {}),
    questionNumber: questionIndex + 1,
    variants: VARIANT_LABELS.map((label) => {
      const variant = question.variants[label];
      const discussionText = tiptapHtmlToLatexHtml(variant.pembahasan);
      return {
        ...(isUpsert && variant.id ? { id: variant.id } : {}),
        packageLabel: label,
        questionType: variant.questionType,
        textQuestion:
          tiptapHtmlToLatexHtml(variant.prompt) ||
          `Soal ${label} ${questionIndex + 1}`,
        ...(discussionText ? { discussionText } : {}),
        ...(variant.videoUrl.trim()
          ? { discussionVideoUrl: variant.videoUrl.trim() }
          : {}),
        ...(variant.questionType === "COMPLEX_TRUE_FALSE"
          ? {
              statements: variant.statements.map((statement) => ({
                ...(isUpsert && statement.id ? { id: statement.id } : {}),
                statementText:
                  tiptapHtmlToLatexHtml(statement.text) || "-",
                isTrue: statement.isTrue,
              })),
            }
          : {
              options: variant.options.map((option) => ({
                ...(isUpsert && option.id ? { id: option.id } : {}),
                textAnswer:
                  tiptapHtmlToLatexHtml(option.text) || "-",
                isCorrect: option.isCorrect,
              })),
            }),
      };
    }),
  }));
}


type RemedialDraftStatus = "complete" | "incomplete" | "empty";

function getRemedialVariantStatus(
  variant: IVariantDraft,
): RemedialDraftStatus {
  const hasPrompt = Boolean(tiptapHtmlToLatexHtml(variant.prompt).trim());
  const hasAnyContent =
    hasPrompt ||
    variant.options.some((option) =>
      Boolean(tiptapHtmlToLatexHtml(option.text).trim()),
    ) ||
    variant.statements.some((statement) =>
      Boolean(tiptapHtmlToLatexHtml(statement.text).trim()),
    );

  if (!hasAnyContent) return "empty";
  if (!hasPrompt) return "incomplete";

  if (variant.questionType === "COMPLEX_TRUE_FALSE") {
    return variant.statements.length >= 1 &&
      variant.statements.every((statement) =>
        Boolean(tiptapHtmlToLatexHtml(statement.text).trim()),
      )
      ? "complete"
      : "incomplete";
  }

  const correctCount = variant.options.filter((option) => option.isCorrect).length;
  const optionsValid =
    variant.options.length >= 2 &&
    variant.options.every((option) =>
      Boolean(tiptapHtmlToLatexHtml(option.text).trim()),
    );
  const keyValid =
    variant.questionType === "MULTIPLE_CHOICE"
      ? correctCount === 1
      : correctCount >= 1;
  return optionsValid && keyValid ? "complete" : "incomplete";
}

const REMEDIAL_STATUS_LABEL: Record<RemedialDraftStatus, string> = {
  complete: "Terisi lengkap",
  incomplete: "Belum lengkap",
  empty: "Belum diisi",
};

const REMEDIAL_STATUS_DOT: Record<RemedialDraftStatus, string> = {
  complete: "bg-emerald-500",
  incomplete: "bg-amber-500",
  empty: "bg-[#9CA3AF]",
};

interface IProps {
  editId?: string;
  role?: "admin" | "teacher";
}

export default function TeacherCreateRemedialContent({
  editId,
  role = "teacher",
}: IProps) {
  const basePath =
    role === "admin" ? "/admin/dashboard" : "/teacher/dashboard";
  const router = useRouter();
  const isEditing = Boolean(editId);
  const { data: existingTest, isLoading: loadingExisting } =
    useGsRemedialTestById(editId ?? "");
  const createMutation = useGsCreateRemedialTest();
  const updateMutation = useGsUpdateRemedialTest();
  const assignMutation = useGsAssignRemedialTestToTeacher();
  const { onImageUpload, onImageDelete, deleteImage, isUploadingImage } =
    useRichTextUpload();

  const [testTitle, setTestTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [kkm, setKkm] = useState(75);
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<IRemedialQuestionDraft[]>(() => [
    createQuestion(),
  ]);
  const [activePackage, setActivePackage] = useState<VariantLabel>("A");
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [questionsDirty, setQuestionsDirty] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [serverErrors, setServerErrors] =
    useState<ParsedFlexibleValidationErrors | null>(null);
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  const [teacherId, setTeacherId] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const [debounceQuery, setDebounceQuery] = useState("");

  const { data: teachers, isPending } = useSearchUser({
    role: "teacher",
    limit: 10,
    search: debounceQuery,
  });

  const teacherOptions = useMemo(
    () =>
      teachers?.users?.map((user) => ({
        value: user.profileId,
        label: `${user.fullName} (${user.schoolName ?? "Tanpa Sekolah"})`,
      })) ?? [],
    [teachers],
  );

  useEffect(() => {
    if (!isEditing || !existingTest || hydrated) return;
    setTestTitle(existingTest.testName);
    setDurationMinutes(String(existingTest.durationMinutes));
    setKkm(existingTest.passingScore);
    setDescription(existingTest.description ?? "");
    const initial = prefillQuestions(existingTest);
    setQuestions(initial);
    setTeacherId(existingTest.teacherId);
    if (existingTest.teacherName) {
      setTeacherName(existingTest.teacherName);
      setDebounceQuery(existingTest.teacherName);
    }
    setQuestionsDirty(false);
    setHydrated(true);
  }, [existingTest, hydrated, isEditing]);

  useEffect(() => {
    if (!isEditing || !teacherId || !teachers?.users || teacherName) return;
    const current = teachers.users.find(
      (user) => user.profileId === teacherId,
    );
    if (current) {
      setTeacherName(current.fullName);
      setDebounceQuery(current.fullName);
    }
  }, [isEditing, teacherId, teacherName, teachers]);

  useEffect(() => {
    if (isEditing && teacherName === existingTest?.teacherName) return;
    const timer = window.setTimeout(() => setDebounceQuery(teacherName), 600);
    return () => window.clearTimeout(timer);
  }, [existingTest?.teacherName, isEditing, teacherName]);

  const updateQuestion = (
    questionId: string,
    updater: (question: IRemedialQuestionDraft) => IRemedialQuestionDraft,
  ) => {
    setQuestions((current) =>
      current.map((question) =>
        question.id === questionId ? updater(question) : question,
      ),
    );
    setQuestionsDirty(true);
    setServerErrors(null);
  };

  const updateVariant = (
    questionId: string,
    updater: (variant: IVariantDraft) => IVariantDraft,
  ) => {
    updateQuestion(questionId, (question) => ({
      ...question,
      variants: {
        ...question.variants,
        [activePackage]: updater(question.variants[activePackage]),
      },
    }));
  };

  const updateOption = (
    questionId: string,
    optionKey: string,
    patch: Partial<IOptionDraft>,
  ) => {
    updateVariant(questionId, (variant) => ({
      ...variant,
      options: variant.options.map((option) =>
        option.key === optionKey ? { ...option, ...patch } : option,
      ),
    }));
  };

  const toggleCorrect = (questionId: string, optionKey: string) => {
    updateVariant(questionId, (variant) => {
      if (variant.questionType === "MCMA") {
        return {
          ...variant,
          options: variant.options.map((option) =>
            option.key === optionKey
              ? { ...option, isCorrect: !option.isCorrect }
              : option,
          ),
        };
      }
      return {
        ...variant,
        options: variant.options.map((option) => ({
          ...option,
          isCorrect: option.key === optionKey,
        })),
      };
    });
  };

  const addOption = (questionId: string) => {
    updateVariant(questionId, (variant) => ({
      ...variant,
      options: [...variant.options, createOption()],
    }));
  };

  const removeOption = (questionId: string, optionKey: string) => {
    updateVariant(questionId, (variant) => {
      if (variant.options.length <= 2) {
        showToast.warning("Minimal 2 opsi jawaban.");
        return variant;
      }
      return {
        ...variant,
        options: variant.options.filter(
          (option) => option.key !== optionKey,
        ),
      };
    });
  };

  const updateQuestionType = (
    questionId: string,
    nextType: QuestionType,
  ) => {
    const current = questions.find((question) => question.id === questionId);
    if (!current) return;
    const variant = current.variants[activePackage];
    if (variant.questionType === nextType) return;
    if (
      (variant.questionType === "COMPLEX_TRUE_FALSE") !==
      (nextType === "COMPLEX_TRUE_FALSE")
    ) {
      const confirmed = window.confirm(
        nextType === "COMPLEX_TRUE_FALSE"
          ? `Ganti Paket ${activePackage} ke Benar/Salah Kompleks? Opsi jawaban paket ini akan dikosongkan.`
          : `Ganti Paket ${activePackage} ke pilihan ganda? Pernyataan paket ini akan dikosongkan.`,
      );
      if (!confirmed) return;
    }
    if (
      variant.questionType === "MCMA" &&
      nextType === "MULTIPLE_CHOICE" &&
      variant.options.filter((option) => option.isCorrect).length > 1
    ) {
      showToast.info("Kunci paket direset. Pilih ulang tepat satu jawaban benar.");
    }

    updateVariant(questionId, (currentVariant) => {
      if (nextType === "COMPLEX_TRUE_FALSE") {
        return {
          ...currentVariant,
          questionType: nextType,
          options: [],
          statements:
            currentVariant.statements.length > 0
              ? currentVariant.statements
              : [createStatement()],
        };
      }
      const options =
        currentVariant.options.length >= 2
          ? currentVariant.options
          : [createOption(), createOption()];
      const correctCount = options.filter((option) => option.isCorrect).length;
      return {
        ...currentVariant,
        questionType: nextType,
        options:
          nextType === "MULTIPLE_CHOICE" && correctCount > 1
            ? options.map((option, index) => ({
                ...option,
                isCorrect:
                  index === options.findIndex((item) => item.isCorrect),
              }))
            : options,
        statements: [],
      };
    });
  };

  const addStatement = (questionId: string) => {
    updateVariant(questionId, (variant) => ({
      ...variant,
      statements: [...variant.statements, createStatement()],
    }));
  };

  const updateStatement = (
    questionId: string,
    statementKey: string,
    patch: Partial<IStatementDraft>,
  ) => {
    updateVariant(questionId, (variant) => ({
      ...variant,
      statements: variant.statements.map((statement) =>
        statement.key === statementKey
          ? { ...statement, ...patch }
          : statement,
      ),
    }));
  };

  const removeStatement = (questionId: string, statementKey: string) => {
    updateVariant(questionId, (variant) => {
      if (variant.statements.length <= 1) {
        showToast.warning("Minimal 1 pernyataan.");
        return variant;
      }
      return {
        ...variant,
        statements: variant.statements.filter(
          (statement) => statement.key !== statementKey,
        ),
      };
    });
  };

  const addQuestion = () => {
    const question = createQuestion();
    setQuestions((current) => [...current, question]);
    setActiveQuestionIndex(questions.length);
    setQuestionsDirty(true);
  };

  const removeQuestion = (id: string) => {
    const target = questions.find((question) => question.id === id);
    if (target) {
      const urls: string[] = [];
      const imageRegex = /https?:\/\/[^\s"'>]+\/uploads\/images\/[^\s"'>]+/g;
      const collect = (html: string) => {
        const matches = html.match(imageRegex);
        if (matches) urls.push(...matches);
      };
      VARIANT_LABELS.forEach((label) => {
        const variant = target.variants[label];
        collect(variant.prompt);
        collect(variant.pembahasan);
        variant.options.forEach((option) => collect(option.text));
        variant.statements.forEach((statement) => collect(statement.text));
      });
      urls.forEach((url) => {
        void deleteImage(url).catch(() => undefined);
      });
    }
    const removeIndex = questions.findIndex((question) => question.id === id);
    setQuestions((current) => {
      const next = current.filter((question) => question.id !== id);
      return next.length > 0 ? next : [createQuestion()];
    });
    setActiveQuestionIndex((current) => {
      if (removeIndex < 0) return current;
      if (removeIndex < current) return current - 1;
      return Math.min(current, Math.max(questions.length - 2, 0));
    });
    setQuestionsDirty(true);
  };

  const validate = () => {
    if (testTitle.trim().length < 3 || testTitle.trim().length > 255) {
      showToast.error("Judul tes harus 3–255 karakter.");
      return false;
    }
    if (description.length > 2000) {
      showToast.error("Deskripsi maksimal 2000 karakter.");
      return false;
    }
    if (Number(durationMinutes) < 1) {
      showToast.error("Durasi minimal 1 menit.");
      return false;
    }
    if (kkm < 0 || kkm > 100) {
      showToast.error("KKM harus 0–100.");
      return false;
    }
    if (role === "admin" && !teacherId) {
      showToast.error("Silakan pilih guru pengampu terlebih dahulu.");
      return false;
    }

    for (let questionIndex = 0; questionIndex < questions.length; questionIndex++) {
      const question = questions[questionIndex];
      for (const label of VARIANT_LABELS) {
        const variant = question.variants[label];
        const errorLabel = `Paket ${label}, Soal ${questionIndex + 1}`;
        if (!tiptapHtmlToLatexHtml(variant.prompt).trim()) {
          showToast.error(`${errorLabel}: pertanyaan wajib diisi.`);
          setActivePackage(label);
          return false;
        }
        if (variant.videoUrl.trim()) {
          try {
            new URL(variant.videoUrl.trim());
          } catch {
            showToast.error(`${errorLabel}: URL video tidak valid.`);
            setActivePackage(label);
            return false;
          }
        }
        if (variant.questionType === "COMPLEX_TRUE_FALSE") {
          if (variant.statements.length < 1) {
            showToast.error(`${errorLabel}: minimal 1 pernyataan.`);
            return false;
          }
          for (const statement of variant.statements) {
            if (!tiptapHtmlToLatexHtml(statement.text).trim()) {
              showToast.error(`${errorLabel}: teks pernyataan wajib diisi.`);
              setActivePackage(label);
              return false;
            }
          }
          continue;
        }
        if (variant.options.length < 2) {
          showToast.error(`${errorLabel}: minimal 2 opsi jawaban.`);
          return false;
        }
        if (
          variant.options.some(
            (option) => !tiptapHtmlToLatexHtml(option.text).trim(),
          )
        ) {
          showToast.error(`${errorLabel}: teks opsi wajib diisi.`);
          setActivePackage(label);
          return false;
        }
        const correctCount = variant.options.filter(
          (option) => option.isCorrect,
        ).length;
        if (variant.questionType === "MULTIPLE_CHOICE" && correctCount !== 1) {
          showToast.error(`${errorLabel}: pilih tepat 1 jawaban benar.`);
          setActivePackage(label);
          return false;
        }
        if (variant.questionType === "MCMA" && correctCount < 1) {
          showToast.error(`${errorLabel}: pilih minimal 1 jawaban benar.`);
          setActivePackage(label);
          return false;
        }
      }
    }
    return true;
  };

  const handleMutationError = (error: Error) => {
    if (error instanceof GsApiError && error.status === 409) {
      setLockMessage(error.message);
      return;
    }
    if (error instanceof GsApiError && error.status === 400) {
      const fieldErrors = getGsFieldErrors(error.errors);
      if (fieldErrors.length > 0) {
        const parsed = parseFlexibleValidationErrors(fieldErrors);
        setServerErrors(parsed);
        const firstIndex = parsed.questionIndices[0] ?? 0;
        setActivePackage(
          VARIANT_LABELS[
            Math.min(
              2,
              Number(
                Object.keys(parsed.byVariantIndex[firstIndex] ?? {})[0] ?? 0,
              ),
            )
          ],
        );
        const question = questions[firstIndex];
        if (question) {
        }
        window.setTimeout(
          () => scrollToFirstTkaError(parsed.firstErrorField),
          50,
        );
      }
    }
    showToast.error(error.message || "Gagal menyimpan tes remedial.");
  };

  const saveMetadataOnly = () => {
    if (!editId) return;
    updateMutation.mutate(
      {
        id: editId,
        data: {
          testName: testTitle,
          description: description || null,
          passingScore: kkm,
        },
      },
      {
        onSuccess: () => {
          setLockMessage(null);
          showToast.success("Metadata tes remedial berhasil disimpan.");
          router.push(`${basePath}/manage-remedial`);
        },
        onError: (error) => showToast.error(error.message),
      },
    );
  };

  const handleSave = () => {
    if (!validate()) return;
    setServerErrors(null);

    if (isEditing && editId) {
      const shouldAssignTeacher =
        role === "admin" &&
        teacherId &&
        teacherId !== existingTest?.teacherId;
      const duration = Number(durationMinutes) || 60;
      updateMutation.mutate(
        {
          id: editId,
          data: {
            testName: testTitle,
            description: description || null,
            passingScore: kkm,
            teacherId: teacherId || undefined,
            ...(duration !== existingTest?.durationMinutes
              ? { durationMinutes: duration }
              : {}),
            ...(questionsDirty
              ? { questions: buildPayload(questions, true) }
              : {}),
          },
        },
        {
          onSuccess: () => {
            if (shouldAssignTeacher) {
              assignMutation.mutate(
                { remedialTestId: editId, teacherId },
                {
                  onSuccess: () => {
                    showToast.success("Tes remedial berhasil diperbarui.");
                    router.push(`${basePath}/manage-remedial`);
                  },
                  onError: (error) => {
                    showToast.error(
                      error.message ??
                        "Tes diperbarui, tetapi gagal mengubah guru pengampu.",
                    );
                    router.push(`${basePath}/manage-remedial`);
                  },
                },
              );
              return;
            }
            showToast.success("Tes remedial berhasil diperbarui.");
            router.push(`${basePath}/manage-remedial`);
          },
          onError: handleMutationError,
        },
      );
      return;
    }

    createMutation.mutate(
      {
        testName: testTitle,
        description: description || null,
        durationMinutes: Number(durationMinutes) || 60,
        passingScore: kkm,
        teacherId: teacherId || undefined,
        questions: buildPayload(questions, false),
      },
      {
        onSuccess: (data) => {
          showToast.success("Tes remedial berhasil dibuat.");
          router.push(
            data?.id
              ? `${basePath}/manage-remedial/${data.id}`
              : `${basePath}/manage-remedial`,
          );
        },
        onError: handleMutationError,
      },
    );
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (isEditing && loadingExisting) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-[#9CA3AF]">
        Memuat data…
      </div>
    );
  }

  const safeActiveIndex = Math.min(
    activeQuestionIndex,
    Math.max(questions.length - 1, 0),
  );
  const goToQuestion = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    setActiveQuestionIndex(nextIndex);
  };

  return (
    <div className="w-full space-y-6 pb-16">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push(`${basePath}/manage-remedial`)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-lottie-teal/10 bg-white text-lottie-teal transition hover:bg-lottie-teal/5"
          aria-label="Kembali"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-semibold text-[#111827]">
            {isEditing ? "Edit Tes Remedial" : "Buat Tes Remedial Baru"}
          </h1>
          <p className="text-sm text-[#9CA3AF]">
            Tiap paket A/B/C dapat memakai tipe soal berbeda.
          </p>
        </div>
      </div>

      <section className="space-y-4 getmath-card px-6 py-5">
        <p className="text-sm font-semibold text-[#374151]">Informasi Tes</p>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#374151]">
            Judul Tes <span className="text-[#EF4444]">*</span>
          </label>
          <input
            type="text"
            value={testTitle}
            onChange={(event) => setTestTitle(event.target.value)}
            placeholder="Misal: Remedial Aljabar Dasar"
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#374151]">
              Durasi (menit)
            </label>
            <input
              type="number"
              min={1}
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#374151]">
              Nilai KKM (0–100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={kkm}
              onChange={(event) => setKkm(Number(event.target.value))}
              className={inputClass}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-[#374151]">
            Deskripsi (opsional)
          </label>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            className={cn(inputClass, "resize-none")}
            placeholder="Deskripsi singkat..."
          />
        </div>
        {role === "admin" && (
          <SearchableInput
            label="Guru (Pembuat Tes)"
            placeholder="Cari guru..."
            value={teacherName}
            onChange={(label, option) => {
              setTeacherName(label);
              setTeacherId(option?.value ?? "");
            }}
            options={teacherOptions}
            isLoading={isPending}
            required
          />
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111827]">
              Bank Soal
            </h2>
            <p className="text-sm text-[#9CA3AF]">
              {questions.length} soal · satu soal ditampilkan per halaman
            </p>
          </div>
          <button
            type="button"
            onClick={addQuestion}
            className="inline-flex items-center gap-2 rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
          >
            <PlusIcon className="h-4 w-4" /> Tambah Soal
          </button>
        </div>

        <div className="getmath-card overflow-hidden">
          <div className="flex items-center overflow-x-auto border-b border-[#E5E7EB] bg-lottie-teal/5">
            {VARIANT_LABELS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setActivePackage(label)}
                className={cn(
                  "relative flex-1 whitespace-nowrap px-5 py-3 text-sm font-semibold transition",
                  activePackage === label
                    ? "border-b-2 border-lottie-teal bg-white text-lottie-teal"
                    : "text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#374151]",
                )}
              >
                Paket {label}
              </button>
            ))}
          </div>
          <p className="px-5 py-3 text-xs text-[#6B7280]">
            Navigasi soal dan status di bawah mengikuti Paket {activePackage}.
          </p>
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
                const status = getRemedialVariantStatus(
                  question.variants[activePackage],
                );
                const isActive = questionIndex === safeActiveIndex;
                const hasErrors =
                  (serverErrors?.byQuestionIndex[questionIndex]?.length ?? 0) >
                  0;
                return (
                  <button
                    key={question.id}
                    type="button"
                    aria-pressed={isActive}
                    title={`Soal ${questionIndex + 1} - ${
                      hasErrors ? "Perlu diperbaiki" : REMEDIAL_STATUS_LABEL[status]
                    }`}
                    onClick={() => goToQuestion(questionIndex)}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-xl border text-sm font-semibold transition",
                      isActive
                        ? "border-lottie-teal bg-lottie-teal text-white shadow-sm"
                        : hasErrors
                          ? "border-rose-300 bg-rose-50 text-rose-700"
                          : status === "complete"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : status === "incomplete"
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-[#E5E7EB] bg-white text-[#9CA3AF]",
                    )}
                  >
                    {questionIndex + 1}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3">
              {(["complete", "incomplete", "empty"] as RemedialDraftStatus[]).map(
                (status) => (
                  <p key={status} className="flex items-center gap-2 text-xs text-[#6B7280]">
                    <span className={cn("h-2 w-2 rounded-full", REMEDIAL_STATUS_DOT[status])} />
                    {REMEDIAL_STATUS_LABEL[status]}
                  </p>
                ),
              )}
            </div>
          </aside>

          <div className="space-y-3">
            {questions.map((question, questionIndex) => {
              if (questionIndex !== safeActiveIndex) return null;
              const variant = question.variants[activePackage];
              const variantIndex = VARIANT_LABELS.indexOf(activePackage);
              const errors = serverErrors
                ? getFlexibleVariantErrors(
                    serverErrors,
                    questionIndex,
                    variantIndex,
                  )
                : null;
              const serverErrorCount =
                serverErrors?.byQuestionIndex[questionIndex]?.length ?? 0;
              const status = getRemedialVariantStatus(variant);

              return (
                <article
                  key={question.id}
                  data-error-question={questionIndex}
                  className={cn(
                    "getmath-card space-y-4 p-5",
                    serverErrorCount > 0 && "border-rose-300",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7EB] pb-4">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lottie-teal text-sm font-semibold text-white">
                        {questionIndex + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#111827]">
                          Soal {questionIndex + 1} dari {questions.length} · Paket{" "}
                          {activePackage}
                        </p>
                        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#4B5563]">
                          <span className={cn("h-1.5 w-1.5 rounded-full", REMEDIAL_STATUS_DOT[status])} />
                          {serverErrorCount > 0
                            ? `${serverErrorCount} error`
                            : REMEDIAL_STATUS_LABEL[status]}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={variant.questionType}
                        onChange={(event) =>
                          updateQuestionType(
                            question.id,
                            event.target.value as QuestionType,
                          )
                        }
                        className="rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
                      >
                        {Object.entries(FLEXIBLE_QUESTION_TYPE_LABEL).map(
                          ([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ),
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeQuestion(question.id)}
                        disabled={questions.length <= 1}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm font-semibold text-[#DC2626] disabled:opacity-40"
                      >
                        <TrashIcon className="h-4 w-4" /> Hapus
                      </button>
                    </div>
                  </div>

                  {serverErrorCount > 0 && errors?.general ? (
                    <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                      {errors.general}
                    </p>
                  ) : null}
                  {errors?.correctAnswer ? (
                    <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                      {errors.correctAnswer}
                    </p>
                  ) : null}

                    <div
                      className="space-y-1.5"
                      data-error-field={`questions[${questionIndex}].variants[${variantIndex}].textQuestion`}
                    >
                      <label className="block text-sm font-semibold text-[#4B5563]">
                        Pertanyaan <span className="text-[#EF4444]">*</span>
                      </label>
                      <MathEditor
                        key={`${question.id}-${activePackage}-prompt`}
                        value={variant.prompt}
                        onChange={(value) =>
                          updateVariant(question.id, (current) => ({
                            ...current,
                            prompt: value,
                          }))
                        }
                        placeholder="Masukkan teks soal…"
                        isUploadingImage={isUploadingImage}
                        onImageUpload={onImageUpload}
                        onImageDelete={onImageDelete}
                      />
                      {errors?.textQuestion ? (
                        <p className="text-xs font-medium text-rose-600">
                          {errors.textQuestion}
                        </p>
                      ) : null}
                    </div>

                    {variant.questionType === "COMPLEX_TRUE_FALSE" ? (
                      <div
                        className="space-y-2"
                        data-error-field={`questions[${questionIndex}].variants[${variantIndex}].statements`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#4B5563]">
                            Pernyataan Benar/Salah
                          </p>
                          <button
                            type="button"
                            onClick={() => addStatement(question.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-lottie-teal/20 bg-lottie-teal/5 px-3 py-1.5 text-xs font-semibold text-lottie-teal"
                          >
                            <PlusIcon className="h-3.5 w-3.5" /> Tambah
                          </button>
                        </div>
                        {variant.statements.map((statement, statementIndex) => {
                          const statementError =
                            errors?.statements[statementIndex];
                          return (
                            <div
                              key={statement.key}
                              data-error-field={`questions[${questionIndex}].variants[${variantIndex}].statements[${statementIndex}].statementText`}
                              className="space-y-2 rounded-2xl border border-[#E5E7EB] p-3"
                            >
                              <div className="flex items-start gap-2">
                                <span className="mt-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-xs font-semibold text-[#475569]">
                                  P{statementIndex + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <MathEditor
                                    key={`${question.id}-${activePackage}-statement-${statement.key}`}
                                    value={statement.text}
                                    onChange={(value) =>
                                      updateStatement(question.id, statement.key, {
                                        text: value,
                                      })
                                    }
                                    placeholder={`Pernyataan ${statementIndex + 1}…`}
                                    isUploadingImage={isUploadingImage}
                                    onImageUpload={onImageUpload}
                                    onImageDelete={onImageDelete}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeStatement(question.id, statement.key)
                                  }
                                  disabled={variant.statements.length <= 1}
                                  className="mt-2 text-rose-500 disabled:cursor-not-allowed disabled:opacity-30"
                                  aria-label="Hapus pernyataan"
                                >
                                  <TrashIcon className="h-4 w-4" />
                                </button>
                              </div>
                              <div
                                className="flex flex-wrap items-center gap-2"
                                data-error-field={`questions[${questionIndex}].variants[${variantIndex}].statements[${statementIndex}].isTrue`}
                              >
                                <span className="text-xs text-[#6B7280]">
                                  Kunci:
                                </span>
                                {[true, false].map((value) => (
                                  <button
                                    key={String(value)}
                                    type="button"
                                    onClick={() =>
                                      updateStatement(question.id, statement.key, {
                                        isTrue: value,
                                      })
                                    }
                                    className={cn(
                                      "rounded-lg border px-3 py-1 text-xs font-semibold",
                                      statement.isTrue === value
                                        ? "border-lottie-teal bg-lottie-teal text-white"
                                        : "border-[#D1D5DB] bg-white text-[#4B5563]",
                                    )}
                                  >
                                    {value ? "Benar" : "Salah"}
                                  </button>
                                ))}
                              </div>
                              {statementError?.text ? (
                                <p className="text-xs font-medium text-rose-600">
                                  {statementError.text}
                                </p>
                              ) : null}
                              {statementError?.answer ? (
                                <p className="text-xs font-medium text-rose-600">
                                  {statementError.answer}
                                </p>
                              ) : null}
                            </div>
                          );
                        })}
                        {errors?.general ? (
                          <p className="text-xs font-medium text-rose-600">
                            {errors.general}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <div
                        className="space-y-2"
                        data-error-field={`questions[${questionIndex}].variants[${variantIndex}].options`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#4B5563]">
                            Pilihan Jawaban (min. 2)
                          </p>
                          <button
                            type="button"
                            onClick={() => addOption(question.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-lottie-teal/20 bg-lottie-teal/5 px-3 py-1.5 text-xs font-semibold text-lottie-teal"
                          >
                            <PlusIcon className="h-3.5 w-3.5" /> Tambah opsi
                          </button>
                        </div>
                        {variant.options.map((option, optionIndex) => {
                          const optionError = errors?.options[optionIndex];
                          return (
                            <div
                              key={option.key}
                              data-error-field={`questions[${questionIndex}].variants[${variantIndex}].options[${optionIndex}].textAnswer`}
                              className={cn(
                                "flex items-start gap-3 rounded-2xl border p-3",
                                option.isCorrect
                                  ? "border-lottie-teal bg-lottie-teal/5"
                                  : "border-[#E5E7EB] bg-white",
                              )}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  toggleCorrect(question.id, option.key)
                                }
                                className={cn(
                                  "mt-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                                  option.isCorrect
                                    ? "border-lottie-teal bg-lottie-teal text-white"
                                    : "border-[#D1D5DB] text-[#9CA3AF]",
                                )}
                                aria-label={`Tandai jawaban ${labelForOption(optionIndex)}`}
                              >
                                {option.isCorrect
                                  ? "✓"
                                  : labelForOption(optionIndex)}
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="mb-1 text-xs font-semibold text-[#6B7280]">
                                  Opsi {labelForOption(optionIndex)}
                                </div>
                                <MathEditor
                                  key={`${question.id}-${activePackage}-option-${option.key}`}
                                  value={option.text}
                                  onChange={(value) =>
                                    updateOption(question.id, option.key, {
                                      text: value,
                                    })
                                  }
                                  placeholder={`Jawaban ${labelForOption(optionIndex)}…`}
                                  isUploadingImage={isUploadingImage}
                                  onImageUpload={onImageUpload}
                                  onImageDelete={onImageDelete}
                                />
                                {optionError ? (
                                  <p className="mt-1 text-xs font-medium text-rose-600">
                                    {optionError}
                                  </p>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  removeOption(question.id, option.key)
                                }
                                disabled={variant.options.length <= 2}
                                className="mt-2 text-rose-500 disabled:cursor-not-allowed disabled:opacity-30"
                                aria-label="Hapus opsi"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                        {errors?.general ? (
                          <p className="text-xs font-medium text-rose-600">
                            {errors.general}
                          </p>
                        ) : null}
                      </div>
                    )}

                    {(activePackage === "A" || activePackage === "B") && (
                      <>
                        <div className="space-y-1.5">
                          <label className="block text-sm font-semibold text-[#4B5563]">
                            Pembahasan
                          </label>
                          <MathEditor
                            key={`${question.id}-${activePackage}-pembahasan`}
                            value={variant.pembahasan}
                            onChange={(value) =>
                              updateVariant(question.id, (current) => ({
                                ...current,
                                pembahasan: value,
                              }))
                            }
                            placeholder="Tuliskan pembahasan…"
                            isUploadingImage={isUploadingImage}
                            onImageUpload={onImageUpload}
                            onImageDelete={onImageDelete}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-sm font-semibold text-[#4B5563]">
                            Video Pembahasan (URL)
                          </label>
                          <input
                            type="url"
                            value={variant.videoUrl}
                            onChange={(event) =>
                              updateVariant(question.id, (current) => ({
                                ...current,
                                videoUrl: event.target.value,
                              }))
                            }
                            placeholder="https://youtube.com/watch?v=..."
                            className={inputClass}
                          />
                        </div>
                      </>
                    )}


                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
                    <button
                      type="button"
                      onClick={() => goToQuestion(questionIndex - 1)}
                      disabled={questionIndex === 0}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280] disabled:opacity-40"
                    >
                      <ChevronLeftIcon className="h-4 w-4" /> Sebelumnya
                    </button>
                    <p className="text-xs font-medium text-[#9CA3AF]">
                      Soal {questionIndex + 1} dari {questions.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => goToQuestion(questionIndex + 1)}
                      disabled={questionIndex === questions.length - 1}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#6B7280] disabled:opacity-40"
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
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-lottie-teal/40 px-6 py-3 text-sm font-semibold text-lottie-teal"
            >
              <PlusIcon className="h-5 w-5" /> Tambah Soal Baru
            </button>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3 getmath-card px-6 py-4">
        <button
          type="button"
          onClick={() => router.push(`${basePath}/manage-remedial`)}
          className="rounded-2xl px-8 py-2.5 text-sm font-semibold btn-secondary-subtle"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="rounded-2xl bg-lottie-teal px-8 py-2.5 text-sm font-semibold text-white transition hover:bg-lottie-teal/90 disabled:opacity-60"
        >
          {isSaving
            ? "Menyimpan…"
            : isEditing
              ? "Simpan Perubahan"
              : "Simpan & Lihat Preview"}
        </button>
      </div>

      <Modal
        isOpen={Boolean(lockMessage)}
        onClose={() => setLockMessage(null)}
        title="Struktur Tes Terkunci"
        size="sm"
      >
        <p className="text-sm leading-6 text-[#4B5563]">{lockMessage}</p>
        <p className="mt-2 text-xs leading-5 text-[#6B7280]">
          Soal dan durasi tidak dapat diubah karena sudah ada siswa yang
          mengerjakan. Metadata seperti judul, deskripsi, dan KKM masih dapat
          disimpan.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setLockMessage(null)}
            className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#6B7280]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={saveMetadataOnly}
            disabled={updateMutation.isPending}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Simpan Metadata Saja
          </button>
        </div>
      </Modal>
    </div>
  );
}
