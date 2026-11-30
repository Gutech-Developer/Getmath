import type { QuestionType } from "@/types/flexibleOption";

export const FLEXIBLE_QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: "Pilihan Ganda",
  MCMA: "MCMA",
  COMPLEX_TRUE_FALSE: "Benar/Salah Kompleks",
};

export const FLEXIBLE_QUESTION_TYPE_HINT: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: "Pilih tepat 1 jawaban benar.",
  MCMA: "Pilih minimal 1 jawaban benar.",
  COMPLEX_TRUE_FALSE: "Tentukan Benar atau Salah untuk tiap pernyataan.",
};
