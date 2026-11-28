"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import CopyIcon from "@/components/atoms/icons/CopyIcon";
import EditIcon from "@/components/atoms/icons/EditIcon";
import EyeIcon from "@/components/atoms/icons/EyeIcon";
import PlusIcon from "@/components/atoms/icons/PlusIcon";
import SearchIcon from "@/components/atoms/icons/SearchIcon";
import TrashIcon from "@/components/atoms/icons/TrashIcon";
import SearchableInput from "@/components/atoms/SearchableInput";
import TkaSchoolPicker from "@/components/molecules/tka/TkaSchoolPicker";
import { Badge } from "@/components/atoms/Badge";
import {
  TKA_STATUS_BADGE,
  TKA_STATUS_LABEL,
} from "@/constant/tka";
import { FilterTabs } from "@/components/molecules/FilterTabs";
import { Modal } from "@/components/molecules/Modal";
import { TablePagination } from "@/components/molecules/table";
import { showToast } from "@/libs/toast";
import {
  useDebouncedValue,
  useDeleteTka,
  useDuplicateTka,
  useReleaseTkaEditLock,
  useTkaList,
} from "@/services";
import { useSchoolSearch } from "@/services/hooks/useSchool";
import type { TKAStatus, TKATestSummary } from "@/types/tka";
import { formatTkaDateTime } from "@/utils/tka";

type Role = "admin" | "teacher";

function ActionButton({
  label,
  ariaLabel,
  onClick,
  className,
  children,
}: {
  label: string;
  ariaLabel?: string;
  onClick: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel ?? label}
        className={className}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 whitespace-nowrap rounded-lg bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {label}
      </span>
    </div>
  );
}

export default function TeacherManageTKAContent({ role = "teacher" }: { role?: Role }) {
  const router = useRouter();
  const basePath =
    role === "admin" ? "/admin/dashboard" : "/teacher/dashboard";

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [status, setStatus] = useState<TKAStatus | "">("");
  const [search, setSearch] = useState("");
  const [schoolQuery, setSchoolQuery] = useState("");
  const [schoolFilterId, setSchoolFilterId] = useState("");
  const [schoolFilterLabel, setSchoolFilterLabel] = useState("");

  const debouncedSearch = useDebouncedValue(search);

  const { schools: schoolOptions, isLoading: isSchoolLoading } =
    useSchoolSearch({ searchTerm: schoolQuery });

  const { data, isLoading, isError, error } = useTkaList({
    page,
    limit,
    search: debouncedSearch || undefined,
    status: status || undefined,
    schoolId: role === "admin" ? schoolFilterId || undefined : undefined,
  });

  const deleteMutation = useDeleteTka();
  const [deleteTarget, setDeleteTarget] = useState<TKATestSummary | null>(null);
  const [forceUnlockTarget, setForceUnlockTarget] =
    useState<TKATestSummary | null>(null);
  const [duplicateTarget, setDuplicateTarget] =
    useState<TKATestSummary | null>(null);
  const [duplicateResult, setDuplicateResult] = useState<
    TKATestSummary[] | null
  >(null);
  const [duplicateTargets, setDuplicateTargets] = useState<
    Array<{
      schoolId: string;
      schoolLabel: string;
    }>
  >([{ schoolId: "", schoolLabel: "" }]);

  const forceUnlockMutation = useReleaseTkaEditLock(
    forceUnlockTarget?.id ?? "",
  );
  const duplicateMutation = useDuplicateTka(duplicateTarget?.id ?? "");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, schoolFilterId, limit]);

  const counts = data?.counts;
  const tabs = useMemo(
    () => [
      { key: "", label: `Semua (${counts?.total ?? 0})` },
      { key: "AVAILABLE", label: `Tersedia (${counts?.available ?? 0})` },
      { key: "DRAFT", label: `Draft (${counts?.draft ?? 0})` },
      { key: "COMPLETED", label: `Selesai (${counts?.completed ?? 0})` },
    ],
    [counts],
  );

  const schoolFilterOptions = useMemo(
    () =>
      schoolOptions.map((school) => ({
        value: school.id,
        label: school.name,
      })),
    [schoolOptions],
  );

  const copyAccessCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast.success("Kode akses disalin");
    } catch {
      showToast.error("Gagal menyalin kode akses");
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        showToast.success("TKA berhasil dihapus");
        setDeleteTarget(null);
      },
      onError: (mutationError) => {
        showToast.error(mutationError.message);
      },
    });
  };

  const handleForceUnlock = () => {
    if (!forceUnlockTarget) return;
    forceUnlockMutation.mutate(
      { force: true },
      {
        onSuccess: () => {
          showToast.success("Kunci edit TKA berhasil dilepas");
          setForceUnlockTarget(null);
        },
        onError: (mutationError) => {
          showToast.error(mutationError.message);
        },
      },
    );
  };

  const openDuplicate = (test: TKATestSummary) => {
    setDuplicateTarget(test);
    setDuplicateResult(null);
    setDuplicateTargets([{ schoolId: "", schoolLabel: "" }]);
  };

  const handleDuplicate = () => {
    if (!duplicateTarget) return;
    const targets = duplicateTargets
      .filter((target) => Boolean(target.schoolId))
      .map((target) => ({ schoolId: target.schoolId }));
    if (targets.length === 0) {
      showToast.error("Pilih minimal 1 sekolah tujuan");
      return;
    }
    duplicateMutation.mutate(
      { targets },
      {
        onSuccess: (created) => {
          showToast.success(`${created.length} TKA berhasil diduplikasi`);
          setDuplicateTarget(null);
          setDuplicateResult(created);
        },
        onError: (mutationError) => {
          showToast.error(mutationError.message);
        },
      },
    );
  };

  return (
    <section className="w-full space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold leading-tight text-[#111827]">
            Kelola TKA
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {counts?.total ?? 0} TKA ·{" "}
            {role === "admin"
              ? "Seluruh TKA lintas sekolah"
              : "TKA milik sekolahmu"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push(`${basePath}/manage-tka/create`)}
          className="inline-flex items-center gap-2.5 rounded-2xl bg-lottie-teal px-5 py-3 text-sm font-semibold text-white duration-200 hover:bg-lottie-teal/90"
        >
          <PlusIcon className="h-5 w-5" />
          <span>Tambah TKA</span>
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul TKA..."
            className="h-11 w-full rounded-2xl border border-[#E5E7EB] bg-white pl-9 pr-4 text-sm outline-none transition focus:border-lottie-teal focus:ring-2 focus:ring-lottie-mint-glow/50"
          />
        </div>

        {role === "admin" && (
          <div className="min-w-[220px]">
            <SearchableInput
              value={schoolFilterLabel}
              onChange={(value, option) => {
                setSchoolFilterLabel(value);
                setSchoolQuery(value);
                setSchoolFilterId(option?.value ?? "");
              }}
              options={schoolFilterOptions}
              isLoading={isSchoolLoading}
              placeholder="Filter sekolah..."
            />
          </div>
        )}

        <FilterTabs
          tabs={tabs}
          activeTab={status}
          onTabChange={(key) => setStatus(key as TKAStatus | "")}
        />
      </div>

      {isLoading && (
        <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
          Memuat TKA...
        </div>
      )}

      {!isLoading && isError && (
        <div className="getmath-card p-8 text-center text-sm text-rose-600">
          {error.message}
        </div>
      )}

      {!isLoading && !isError && (data?.tests.length ?? 0) === 0 && (
        <div className="getmath-card p-8 text-center text-sm text-[#9CA3AF]">
          Belum ada TKA yang cocok dengan filter.
        </div>
      )}

      {!isLoading && !isError && (data?.tests.length ?? 0) > 0 && (
        <ul className="space-y-3">
          {data?.tests.map((test) => (
            <li
              key={test.id}
              className="getmath-card flex flex-wrap items-start gap-4 px-5 py-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-semibold leading-tight text-[#111827]">
                    {test.title}
                  </h2>
                  <Badge variant={TKA_STATUS_BADGE[test.status]}>
                    {TKA_STATUS_LABEL[test.status]}
                  </Badge>
                  {test.editLock && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                        test.editLock.isMine
                          ? "bg-sky-100 text-sky-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          test.editLock.isMine
                            ? "bg-sky-500"
                            : "bg-amber-500"
                        }`}
                      />
                      {test.editLock.isMine
                        ? "Sedang Anda edit di sesi lain"
                        : `Sedang diedit oleh ${test.editLock.lockedByName}`}
                    </span>
                  )}
                  {role === "admin" && test.editLock && (
                    <button
                      type="button"
                      onClick={() => setForceUnlockTarget(test)}
                      className="text-xs font-semibold text-rose-600 underline-offset-2 hover:underline"
                    >
                      Paksa Buka Kunci
                    </button>
                  )}
                </div>
                <p className="mt-1 truncate text-sm text-[#6B7280]">
                  {test.schoolName}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                  <span>{test.totalQuestions} soal</span>
                  <span>·</span>
                  <span>{test.durationMinutes} menit</span>
                  <span>·</span>
                  <span>{test.pointsPerQuestion} poin/soal</span>
                  <span>·</span>
                  <span>
                    {test.startAt && test.endAt
                      ? `${formatTkaDateTime(test.startAt)} - ${formatTkaDateTime(test.endAt)}`
                      : "Jadwal belum diatur"}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="rounded-full bg-lottie-teal/10 px-3 py-1 font-mono text-xs font-semibold text-lottie-teal">
                    {test.accessCode}
                  </span>
                  <ActionButton
                    label="Salin kode akses"
                    ariaLabel={`Salin kode akses ${test.title}`}
                    onClick={() => copyAccessCode(test.accessCode)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-lottie-teal transition hover:bg-lottie-teal/10"
                  >
                    <CopyIcon className="h-4 w-4" />
                  </ActionButton>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ActionButton
                  label="Preview TKA"
                  ariaLabel={`Preview ${test.title}`}
                  onClick={() =>
                    router.push(`${basePath}/manage-tka/${test.id}/analytics`)
                  }
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-lottie-teal/5 text-lottie-teal transition hover:bg-lottie-teal/10"
                >
                  <EyeIcon className="h-5 w-5" />
                </ActionButton>
                <ActionButton
                  label="Edit TKA"
                  ariaLabel={`Edit ${test.title}`}
                  onClick={() =>
                    router.push(`${basePath}/manage-tka/${test.id}/edit`)
                  }
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-lottie-teal/5 text-lottie-teal transition hover:bg-lottie-teal/10"
                >
                  <EditIcon className="h-5 w-5" />
                </ActionButton>
                {role === "admin" && (
                  <ActionButton
                    label="Salin TKA"
                    ariaLabel={`Salin ${test.title}`}
                    onClick={() => openDuplicate(test)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100"
                  >
                    <CopyIcon className="h-5 w-5" />
                  </ActionButton>
                )}
                <ActionButton
                  label="Hapus TKA"
                  ariaLabel={`Hapus ${test.title}`}
                  onClick={() => setDeleteTarget(test)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#EF4444] transition hover:bg-[#FEE2E2]"
                >
                  <TrashIcon className="h-5 w-5" />
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data?.pagination && data.pagination.totalItems > 0 && (
        <TablePagination
          currentPage={data.pagination.currentPage}
          totalPages={data.pagination.totalPages}
          onPageChange={setPage}
          itemsPerPage={limit}
          onItemsPerPageChange={setLimit}
        />
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus TKA"
        size="sm"
      >
        <p className="text-sm text-[#4B5563]">
          Hapus TKA <strong>{deleteTarget?.title}</strong>? Tindakan ini tidak
          dapat dibatalkan.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#6B7280]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(forceUnlockTarget)}
        onClose={() => setForceUnlockTarget(null)}
        title="Paksa Buka Kunci Edit"
        size="sm"
      >
        <p className="text-sm text-[#4B5563]">
          Lepas kunci edit TKA <strong>{forceUnlockTarget?.title}</strong>?
          Pengguna yang sedang mengedit akan kehilangan sesi edit dan harus
          memperoleh kunci baru.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setForceUnlockTarget(null)}
            className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#6B7280]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleForceUnlock}
            disabled={forceUnlockMutation.isPending}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {forceUnlockMutation.isPending
              ? "Melepaskan..."
              : "Paksa Buka Kunci"}
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(duplicateTarget)}
        onClose={() => setDuplicateTarget(null)}
        title="Duplikat TKA"
        size="md"
      >
        <p className="text-sm text-[#4B5563]">
          Salin <strong>{duplicateTarget?.title}</strong> ke sekolah tujuan.
          Hasil duplikat berstatus Draft dengan kode akses baru.
        </p>
        <div className="mt-4 max-h-[50vh] space-y-3 overflow-y-auto pr-1">
          {duplicateTargets.map((target, index) => {
            return (
              <div
                key={`duplicate-${index}`}
                className="rounded-2xl border border-[#E5E7EB] p-3"
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <TkaSchoolPicker
                      label=""
                      valueLabel={target.schoolLabel}
                      onChange={(schoolId, schoolLabel) => {
                        const next = [...duplicateTargets];
                        next[index] = {
                          ...next[index],
                          schoolId,
                          schoolLabel,
                        };
                        setDuplicateTargets(next);
                      }}
                    />
                  </div>
                  {duplicateTargets.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDuplicateTargets(
                          duplicateTargets.filter(
                            (_, itemIndex) => itemIndex !== index,
                          ),
                        )
                      }
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600"
                      aria-label="Hapus target"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {duplicateTargets.length < 50 && (
            <button
              type="button"
              onClick={() =>
                setDuplicateTargets([
                  ...duplicateTargets,
                  {
                    schoolId: "",
                    schoolLabel: "",
                  },
                ])
              }
              className="inline-flex items-center gap-2 rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm font-medium text-[#4B5563]"
            >
              <PlusIcon className="h-4 w-4" /> Tambah sekolah
            </button>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDuplicateTarget(null)}
            className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-[#6B7280]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDuplicate}
            disabled={duplicateMutation.isPending}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {duplicateMutation.isPending ? "Menduplikasi..." : "Duplikat"}
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(duplicateResult)}
        onClose={() => setDuplicateResult(null)}
        title="Hasil Duplikasi TKA"
        size="md"
      >
        <p className="text-sm text-[#4B5563]">
          {duplicateResult?.length ?? 0} TKA berhasil dibuat sebagai Draft.
          Bagikan kode akses berikut ke sekolah tujuan.
        </p>
        <ul className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto pr-1">
          {duplicateResult?.map((copy) => (
            <li
              key={copy.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111827]">
                  {copy.schoolName}
                </p>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">
                  {TKA_STATUS_LABEL[copy.status]} · {copy.totalQuestions} soal
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-lottie-teal/10 px-3 py-1 font-mono text-xs font-semibold text-lottie-teal">
                  {copy.accessCode}
                </span>
                <ActionButton
                  label="Salin kode akses"
                  ariaLabel={`Salin kode akses ${copy.schoolName}`}
                  onClick={() => copyAccessCode(copy.accessCode)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-lottie-teal transition hover:bg-lottie-teal/10"
                >
                  <CopyIcon className="h-4 w-4" />
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => setDuplicateResult(null)}
            className="rounded-xl bg-lottie-teal px-4 py-2 text-sm font-semibold text-white"
          >
            Selesai
          </button>
        </div>
      </Modal>
    </section>
  );
}
