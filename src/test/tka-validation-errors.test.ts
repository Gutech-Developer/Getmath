import { describe, expect, it } from "vitest";
import type { TkaQuestionFieldErrors } from "@/utils/tka";
import {
  getTkaQuestionErrorsFromFieldMap,
  getTkaQuestionIndicesFromFieldMap,
  mergeTkaQuestionFieldErrors,
  parseTkaValidationErrors,
} from "@/utils/tkaValidationErrors";

describe("TKA validation error helpers", () => {
  it("parses indexed backend errors into per-question groups", () => {
    const parsed = parseTkaValidationErrors([
      { field: "title", message: "Judul TKA minimal 3 karakter." },
      {
        field: "questions[1].questionText",
        message: "Soal nomor 2: Konten soal wajib diisi.",
      },
      {
        field: "questions[1].options[1].optionText",
        message: "Soal nomor 2: Opsi jawaban B tidak boleh kosong.",
      },
      {
        field: "questions[2].statements[1].isTrue",
        message: "Soal nomor 3: Kunci Benar/Salah wajib dipilih.",
      },
    ]);

    expect(parsed.fieldMap["questions[1].questionText"]).toContain(
      "Konten soal wajib diisi",
    );
    expect(parsed.questionIndices).toEqual([1, 2]);
    expect(parsed.byQuestionIndex[1]).toHaveLength(2);
    expect(parsed.byQuestionIndex[2]).toHaveLength(1);
    expect(parsed.firstErrorField).toBe("title");
    expect(getTkaQuestionIndicesFromFieldMap(parsed.fieldMap)).toEqual([1, 2]);
  });

  it("maps backend paths to inline question field errors", () => {
    const fieldMap = {
      "questions[0].questionText": "Soal: Konten soal wajib diisi.",
      "questions[0].options": "Soal: Silakan pilih tepat 1 jawaban yang benar.",
      "questions[0].options[1].optionText":
        "Soal: Opsi jawaban B tidak boleh kosong.",
      "questions[0].statements[0].statementText":
        "Soal: Teks pernyataan tidak boleh kosong.",
      "questions[0].statements[1].isTrue":
        "Soal: Kunci Benar/Salah wajib dipilih.",
      "questions[0].questionNumber": "Soal: Nomor soal tidak boleh duplikat.",
    };

    const errors = getTkaQuestionErrorsFromFieldMap(fieldMap, 0);

    expect(errors.questionText).toContain("Konten soal wajib diisi");
    expect(errors.correctAnswer).toContain("tepat 1");
    expect(errors.options[1]).toContain("Opsi jawaban B");
    expect(errors.statements[0]?.text).toContain("Teks pernyataan");
    expect(errors.statements[1]?.answer).toContain("Kunci Benar/Salah");
    expect(errors.general).toContain("Nomor soal tidak boleh duplikat");
  });

  it("merges server errors over matching local errors", () => {
    const local: TkaQuestionFieldErrors = {
      options: { 0: "Opsi lokal kosong." },
      correctAnswer: "Pilih jawaban benar.",
      questionText: "Konten lokal kosong.",
      general: "Error lokal.",
      statements: { 0: { text: "Teks lokal kosong." } },
    };
    const server: TkaQuestionFieldErrors = {
      options: { 1: "Opsi server kosong." },
      correctAnswer: "Pilih tepat 1 jawaban benar.",
      questionText: "Konten server kosong.",
      general: "Error server.",
      statements: { 0: { answer: "Pilih Benar/Salah." } },
    };

    const merged = mergeTkaQuestionFieldErrors(server, local);

    expect(merged.questionText).toBe("Konten server kosong.");
    expect(merged.correctAnswer).toBe("Pilih tepat 1 jawaban benar.");
    expect(merged.options[0]).toBe("Opsi lokal kosong.");
    expect(merged.options[1]).toBe("Opsi server kosong.");
    expect(merged.statements[0]).toEqual({
      text: "Teks lokal kosong.",
      answer: "Pilih Benar/Salah.",
    });
    expect(merged.general).toContain("Error server.");
    expect(merged.general).toContain("Error lokal.");
  });
});
