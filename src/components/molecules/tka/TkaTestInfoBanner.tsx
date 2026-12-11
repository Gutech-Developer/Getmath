import { cn } from "@/libs/utils";
import { formatTkaNumber } from "@/utils/tka";

interface TkaTestInfoBannerProps {
  title: string;
  schoolName?: string;
  schoolYear?: string;
  totalQuestions: number;
  durationMinutes?: number;
  pointsPerQuestion: number;
  className?: string;
}

export default function TkaTestInfoBanner({
  title,
  schoolName,
  schoolYear,
  totalQuestions,
  durationMinutes,
  pointsPerQuestion,
  className,
}: TkaTestInfoBannerProps) {
  const meta = [schoolName, schoolYear ? `Tahun ajaran ${schoolYear}` : null]
    .filter(Boolean)
    .join(" · ");
  const totalPoints = totalQuestions * pointsPerQuestion;

  return (
    <div
      className={cn(
        "getmath-card flex flex-wrap items-start justify-between gap-3 px-5 py-4",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-[#111827]">{title}</h2>
        {meta && <p className="mt-1 text-xs text-[#9CA3AF]">{meta}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#4B5563]">
        <span>{totalQuestions} soal</span>
        {durationMinutes !== undefined && (
          <>
            <span aria-hidden>·</span>
            <span>{durationMinutes} menit</span>
          </>
        )}
        <span aria-hidden>·</span>
        <span>Total {formatTkaNumber(totalPoints)}</span>
        <span aria-hidden>·</span>
        <span>{formatTkaNumber(pointsPerQuestion)} poin/soal</span>
      </div>
    </div>
  );
}
