"use client";

import {
  JANGKAUAN_ADMIN_NOTE,
  JANGKAUAN_MODULES,
} from "@/constant/jangkauanSistem";
import {
  JangkauanInfoNote,
  JangkauanPanel,
  JangkauanPlatformSection,
  JangkauanTestSummaryCard,
} from "@/components/molecules/jangkauanSistem/JangkauanSistemCards";
import {
  JangkauanDailyTable,
  JangkauanTrendChart,
} from "@/components/molecules/jangkauanSistem/JangkauanSistemCharts";
import {
  JangkauanModuleTabs,
  JangkauanPeriodFilter,
  JangkauanStatusBadge,
} from "@/components/molecules/jangkauanSistem/JangkauanSistemControls";
import { JangkauanStatePanel } from "@/components/molecules/jangkauanSistem/JangkauanSistemStates";
import { useJangkauanSistem } from "@/hooks/useJangkauanSistem";
import { getJangkauanPeriodLabel } from "@/mocks/jangkauanSistem";
import type {
  JangkauanMockScenario,
  JangkauanModuleKey,
  JangkauanStatus,
} from "@/types/jangkauanSistem";

function buildStatusLabel(
  status: JangkauanStatus,
  moduleKey: JangkauanModuleKey,
  periodLabel: string,
): string {
  if (status === "validation") return "Validasi · Belum diterapkan";
  if (status === "empty") return "Hasil kosong · Rentang terpilih";
  if (status === "error") return "Gagal memuat · Coba lagi";
  return moduleKey === "platform"
    ? "Utama · Data tersedia"
    : `Hasil · ${periodLabel}`;
}

function buildInfoNote(
  status: JangkauanStatus,
  moduleKey: JangkauanModuleKey,
): string {
  if (status === "error") {
    return "Tes dan game utama tetap berfungsi. Gangguan hanya memengaruhi laporan analytics, bukan pengerjaan atau penyelesaian tes siswa. Coba lagi beberapa saat kemudian.";
  }
  if (status === "empty") {
    return "Hasil kosong bukan kegagalan sistem. Laporan hanya menghitung siswa yang berhasil menyelesaikan tes, bukan akses atau upaya. Data agregat anonim, tanpa data pribadi.";
  }
  if (status === "validation") {
    return "Aturan Custom Date Range: kedua tanggal wajib diisi, gunakan format tanggal yang valid, dan Tanggal Mulai ≤ Tanggal Selesai. Rentang satu hari diperbolehkan.";
  }
  if (moduleKey === "platform") {
    return "Data ilustrasi · Sumber: Google Analytics 4 (GA4). Retention dan Demographics mengikuti periode terpilih; Realtime selalu menunjukkan kondisi saat ini. Data agregat anonim.";
  }
  return "Data agregat anonim, tanpa data pribadi siswa. Penghitungan berdasarkan tes yang berhasil diselesaikan, bukan akses, tes dimulai, sesi, atau upaya.";
}

export default function JangkauanSistemContent() {
  const {
    activeModule,
    selectModule,
    periods,
    draftPeriod,
    selectPeriod,
    draftCustomRange,
    updateCustomRange,
    applyFilters,
    resetFilters,
    errors,
    validationAttempted,
    status,
    snapshot,
    appliedRangeLabel,
    appliedPeriod,
    scenario,
    setScenario,
    retry,
  } = useJangkauanSistem();

  const moduleMeta =
    JANGKAUAN_MODULES.find((module) => module.key === activeModule) ??
    JANGKAUAN_MODULES[0];
  const periodLabel = getJangkauanPeriodLabel(appliedPeriod);
  const statusLabel = buildStatusLabel(status, activeModule, periodLabel);
  const contextLabel =
    activeModule === "platform"
      ? `Retention & Demographics: ${appliedRangeLabel}`
      : `Rentang terpilih: ${appliedRangeLabel}`;
  const rangeWithoutTimezone = appliedRangeLabel.replace(" · WIB", "");
  const isDev = process.env.NODE_ENV !== "production";
  const hasCustomRangeErrors = Object.keys(errors).length > 0;

  return (
    <section className="w-full space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs text-[#9CA3AF]">
            Jangkauan Sistem / {moduleMeta.breadcrumb}
          </p>
          <h1 className="mt-1 text-[32px] font-medium leading-tight tracking-[-0.02em] text-[#111827]">
            {moduleMeta.title}
          </h1>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <JangkauanStatusBadge
            status={status}
            label={statusLabel}
            onRetry={retry}
          />
          <p className="text-[11px] text-[#9CA3AF]">{JANGKAUAN_ADMIN_NOTE}</p>
          {isDev && (
            <label className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#9CA3AF]">
              <span>Mock</span>
              <select
                value={scenario}
                onChange={(event) =>
                  setScenario(event.target.value as JangkauanMockScenario)
                }
                className="rounded-md border border-[#E5E7EB] bg-white px-1.5 py-0.5 text-[10px] text-[#6B7280]"
              >
                <option value="default">Data</option>
                <option value="empty">Kosong</option>
                <option value="error">Gagal</option>
              </select>
            </label>
          )}
        </div>
      </header>

      <JangkauanModuleTabs
        modules={JANGKAUAN_MODULES}
        activeModule={activeModule}
        onSelect={selectModule}
      />

      <JangkauanPeriodFilter
        periods={periods}
        draftPeriod={draftPeriod}
        draftCustomRange={draftCustomRange}
        errors={errors}
        validationAttempted={validationAttempted}
        contextLabel={contextLabel}
        onSelectPeriod={selectPeriod}
        onChangeCustomRange={updateCustomRange}
        onApply={applyFilters}
        onReset={resetFilters}
      />

      <div aria-live="polite" className="space-y-5">
        {status === "validation" && (
          <JangkauanPanel className="p-5">
            <h2 className="text-base font-semibold text-[#111827]">
              Rentang tanggal belum valid
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6B7280]">
              {hasCustomRangeErrors
                ? "Perbaiki tanggal pada filter di atas, lalu tekan Terapkan. Hasil belum dimuat untuk rentang yang tidak valid; tidak ada data yang diubah dan admin hanya dapat membaca laporan."
                : "Tanggal sudah lengkap. Tekan Terapkan untuk memuat hasil rentang ini; data sebelumnya tetap tersimpan sampai Anda menerapkan filter baru."}
            </p>
          </JangkauanPanel>
        )}

        {status !== "validation" && activeModule === "platform" && (
          <>
            {status === "error" && (
              <JangkauanStatePanel
                variant="error"
                title="Data jangkauan belum dapat dimuat"
                description="Layanan analytics/kalkulasi pengunjung sedang tidak merespons. Ringkasan retensi dan demografi belum tersedia untuk periode ini."
                actionLabel="Coba lagi"
                onAction={retry}
                secondaryNote="Filter Anda tetap tersimpan. Tidak perlu memilih tanggal ulang."
              />
            )}
            {status === "empty" && (
              <JangkauanStatePanel
                variant="empty"
                title="Belum ada data jangkauan platform"
                description={`Tidak ada data pengunjung pada ${rangeWithoutTimezone}. Coba rentang lain untuk melihat retensi dan demografi.`}
                actionLabel="Reset ke 7 Hari Terakhir"
                onAction={resetFilters}
              />
            )}
            {status === "ready" && snapshot?.kind === "platform" && (
              <JangkauanPlatformSection snapshot={snapshot} />
            )}
          </>
        )}

        {status !== "validation" && activeModule !== "platform" && (
          <>
            <JangkauanTestSummaryCard
              moduleLabel={moduleMeta.completionLabel}
              totalStudents={
                snapshot?.kind === "test" ? snapshot.totalStudents : undefined
              }
              rangeLabel={appliedRangeLabel}
              isError={status === "error"}
              isIllustrative={status !== "error"}
            />

            {status === "error" && (
              <JangkauanStatePanel
                variant="error"
                title="Data jangkauan belum dapat dimuat"
                description="Layanan analytics/kalkulasi penyelesaian tes sedang tidak merespons. Jumlah siswa, tren, dan rincian tanggal belum tersedia untuk periode ini."
                actionLabel="Coba lagi"
                onAction={retry}
                secondaryNote="Filter Anda tetap tersimpan. Tidak perlu memilih tanggal ulang."
              />
            )}

            {status === "empty" && (
              <JangkauanStatePanel
                variant="empty"
                title="Belum ada siswa yang menyelesaikan tes"
                description={`Tidak ada penyelesaian ${moduleMeta.completionLabel} pada ${rangeWithoutTimezone}. Coba rentang lain untuk melihat tren dan rincian per tanggal.`}
                actionLabel="Reset ke 7 Hari Terakhir"
                onAction={resetFilters}
              />
            )}

            {status === "ready" && snapshot?.kind === "test" && (
              <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <JangkauanPanel className="p-5">
                  <h2 className="text-base font-semibold text-[#111827]">
                    Tren siswa selesai
                  </h2>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    Jumlah siswa · dikelompokkan menurut tanggal selesai pertama
                    dalam periode
                  </p>
                  <JangkauanTrendChart data={snapshot.daily} />
                  <p className="mt-2 text-[11px] text-[#9CA3AF]">
                    Data agregat anonim · bukan sesi atau jumlah upaya tes
                  </p>
                </JangkauanPanel>

                <JangkauanPanel className="p-5">
                  <h2 className="text-base font-semibold text-[#111827]">
                    Rincian per tanggal
                  </h2>
                  <div className="mt-3">
                    <JangkauanDailyTable
                      data={snapshot.daily}
                      total={snapshot.totalStudents}
                    />
                  </div>
                </JangkauanPanel>
              </div>
            )}
          </>
        )}
      </div>

      <JangkauanInfoNote>{buildInfoNote(status, activeModule)}</JangkauanInfoNote>

      <p className="text-[11px] text-[#9CA3AF]">
        Admin hanya baca · Data agregat anonim, tanpa data pribadi siswa
      </p>
    </section>
  );
}
