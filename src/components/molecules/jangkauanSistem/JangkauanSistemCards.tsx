"use client";

import type { ReactNode } from "react";
import InfoCircleIcon from "@/components/atoms/icons/InfoCircleIcon";
import { cn } from "@/libs/utils";
import { formatJangkauanNumber } from "@/libs/jangkauanSistem";
import type {
  JangkauanBreakdownItem,
  JangkauanDemographics,
  JangkauanPlatformSnapshot,
  JangkauanRetention,
} from "@/types/jangkauanSistem";

export function JangkauanPanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("getmath-card", className)}
    >
      {children}
    </section>
  );
}

export function JangkauanRealtimeCard({
  activeUsers,
  updatedAtLabel,
}: {
  activeUsers: number;
  updatedAtLabel: string;
}) {
  return (
    <JangkauanPanel className="flex h-full flex-col p-5">
      <h2 className="text-base font-semibold text-[#111827]">
        Realtime · Saat ini
      </h2>
      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        GA4 · {updatedAtLabel}
      </p>

      <div className="mt-6 flex items-baseline gap-2">
        <span className="text-[44px] font-semibold leading-none tracking-tight text-lottie-teal">
          {formatJangkauanNumber(activeUsers)}
        </span>
        <span className="text-sm text-[#6B7280]">pengguna aktif</span>
      </div>

      <p className="mt-auto pt-6 text-xs leading-5 text-[#9CA3AF]">
        Aktif dalam 30 menit terakhir. Tidak mengikuti filter tanggal historis
        di atas.
      </p>
    </JangkauanPanel>
  );
}

export function JangkauanRetentionCard({
  retention,
  rangeLabel,
}: {
  retention: JangkauanRetention;
  rangeLabel: string;
}) {
  return (
    <JangkauanPanel className="h-full p-5">
      <h2 className="text-base font-semibold text-[#111827]">
        Retention · Pengunjung &amp; keterlibatan
      </h2>

      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        <RetentionMetric
          value={retention.totalVisitors}
          label="Total pengunjung"
        />
        <RetentionMetric
          value={retention.newVisitors}
          label="Pengunjung baru"
        />
        <RetentionMetric
          value={retention.returningVisitors}
          label="Pengunjung kembali"
        />
      </div>

      <div
        className="mt-5 flex h-2 w-full overflow-hidden rounded-full bg-lottie-mint-wash"
        aria-label={`Proporsi pengunjung baru ${retention.newSharePercentage}% dan kembali ${retention.returningSharePercentage}%`}
        role="img"
      >
        <span
          className="h-full bg-lottie-teal"
          style={{ width: `${retention.newSharePercentage}%` }}
        />
        <span
          className="h-full bg-lottie-mint-glow"
          style={{ width: `${retention.returningSharePercentage}%` }}
        />
      </div>

      <div className="mt-3 flex flex-col gap-1 text-xs text-[#4B5563] sm:flex-row sm:items-center sm:justify-between">
        <p>
          Tingkat keterlibatan{" "}
          <span className="font-semibold text-[#111827]">
            {retention.engagementRate}%
          </span>
        </p>
        <p>
          Rata-rata waktu keterlibatan{" "}
          <span className="font-semibold text-[#111827]">
            {retention.averageEngagementLabel}
          </span>
        </p>
      </div>

      <p className="mt-4 text-[11px] text-[#9CA3AF]">
        GA4 · {rangeLabel} · proporsi baru {retention.newSharePercentage}% /
        kembali {retention.returningSharePercentage}%
      </p>
    </JangkauanPanel>
  );
}

function RetentionMetric({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div>
      <p className="text-[30px] font-semibold leading-none text-lottie-teal">
        {formatJangkauanNumber(value)}
      </p>
      <p className="mt-1 text-xs text-[#9CA3AF]">{label}</p>
    </div>
  );
}

export function JangkauanDemographicsGrid({
  demographics,
  rangeLabel,
}: {
  demographics: JangkauanDemographics;
  rangeLabel: string;
}) {
  const cards: Array<{ title: string; items: JangkauanBreakdownItem[] }> = [
    { title: "Kota", items: demographics.city },
    { title: "Gender", items: demographics.gender },
    { title: "Usia", items: demographics.age },
    { title: "Bahasa", items: demographics.language },
  ];

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-base font-semibold text-[#111827]">
          Demographics
        </h2>
        <p className="text-[11px] text-[#9CA3AF]">GA4 · {rangeLabel}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <JangkauanPanel key={card.title} className="p-5">
            <h3 className="text-sm font-semibold text-[#111827]">
              {card.title}
            </h3>
            {card.items.length === 0 ? (
              <p className="mt-4 text-xs leading-5 text-[#9CA3AF]">
                Belum ada data demografi untuk periode ini.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {card.items.map((item) => (
                  <div
                    key={item.label}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-xs"
                  >
                    <span className="truncate text-[#4B5563]">
                      {item.label}
                    </span>
                    <span className="text-right font-medium text-[#4B5563]">
                      {formatJangkauanNumber(item.count)} · {item.percentage}%
                    </span>
                    <div className="col-span-2 h-1 overflow-hidden rounded-full bg-lottie-mint-wash">
                      <div
                        className="h-full rounded-full bg-lottie-teal/70"
                        style={{ width: `${Math.min(100, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </JangkauanPanel>
        ))}
      </div>
    </section>
  );
}

export function JangkauanPlatformSection({
  snapshot,
}: {
  snapshot: JangkauanPlatformSnapshot;
}) {
  const rangeLabel = snapshot.rangeLabel.replace(" · WIB", "");

  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)]">
        <JangkauanRealtimeCard
          activeUsers={snapshot.realtimeActiveUsers}
          updatedAtLabel={snapshot.realtimeUpdatedAtLabel}
        />
        <JangkauanRetentionCard
          retention={snapshot.retention}
          rangeLabel={rangeLabel}
        />
      </div>
      <JangkauanDemographicsGrid
        demographics={snapshot.demographics}
        rangeLabel={rangeLabel}
      />
    </div>
  );
}

export function JangkauanTestSummaryCard({
  moduleLabel,
  totalStudents,
  rangeLabel,
  isError = false,
}: {
  moduleLabel: string;
  totalStudents?: number;
  rangeLabel: string;
  isError?: boolean;
}) {
  return (
    <JangkauanPanel className="p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#111827]">
            Siswa berhasil menyelesaikan {moduleLabel}
          </h2>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-[40px] font-semibold leading-none tracking-tight text-lottie-teal">
              {isError
                ? "—"
                : formatJangkauanNumber(totalStudents ?? 0)}
            </span>
            {!isError && (
              <span className="text-sm text-[#6B7280]">siswa</span>
            )}
          </div>
        </div>

        <div className="max-w-xl lg:flex-1 lg:px-8">
          <p className="text-sm font-semibold text-[#111827]">
            {isError ? "Periode tidak tersedia" : `Periode hasil: ${rangeLabel}`}
          </p>
          <p className="mt-1 text-xs leading-5 text-[#6B7280]">
            {isError
              ? "Tidak tersedia · bukan berarti 0 siswa"
              : "Hanya siswa yang berhasil selesai. Setiap siswa dihitung satu kali dalam periode; pengulangan tes tidak menambah jumlah."}
          </p>
        </div>

      </div>
    </JangkauanPanel>
  );
}

export function JangkauanInfoNote({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl bg-lottie-teal/5 px-4 py-3 text-xs leading-5 text-[#4B5563]",
        className,
      )}
    >
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-lottie-teal/20 bg-white text-lottie-teal">
        <InfoCircleIcon className="h-3.5 w-3.5" />
      </span>
      <p>{children}</p>
    </div>
  );
}
