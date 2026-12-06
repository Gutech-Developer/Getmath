"use client";

import AlertIcon from "@/components/atoms/icons/AlertIcon";
import RefreshIcon from "@/components/atoms/icons/RefreshIcon";
import { cn } from "@/libs/utils";

type JangkauanStateVariant = "empty" | "error";

interface IJangkauanStatePanelProps {
  variant: JangkauanStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryNote?: string;
  className?: string;
}

export function JangkauanStatePanel({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  secondaryNote,
  className,
}: IJangkauanStatePanelProps) {
  return (
    <div
      className={cn(
        "getmath-card flex min-h-[320px] flex-col items-center justify-center px-6 py-10 text-center",
        className,
      )}
      role="status"
    >
      {variant === "empty" ? (
        <EmptyBarsIcon />
      ) : (
        <AlertIcon className="h-8 w-8 text-rose-500" />
      )}
      <h3 className="mt-4 text-base font-semibold text-[#111827]">{title}</h3>
      <p className="mt-2 max-w-xl text-sm leading-6 text-[#6B7280]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={cn(
            "mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition",
            variant === "error"
              ? "bg-lottie-teal text-white hover:bg-lottie-teal/90"
              : "border border-lottie-teal/20 bg-white text-lottie-teal hover:bg-lottie-teal/5",
          )}
        >
          {variant === "error" && <RefreshIcon className="h-3.5 w-3.5" />}
          {actionLabel}
        </button>
      )}
      {secondaryNote && (
        <p className="mt-3 text-[11px] text-[#9CA3AF]">{secondaryNote}</p>
      )}
    </div>
  );
}

export function JangkauanLoadingSkeleton({
  variant,
}: {
  variant: "platform" | "test";
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Memuat data jangkauan sistem...</span>
      {variant === "platform" ? (
        <>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)]">
            <SkeletonPanel className="h-[230px]" />
            <SkeletonPanel className="h-[230px]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonPanel key={index} className="h-[190px]" />
            ))}
          </div>
        </>
      ) : (
        <>
          <SkeletonPanel className="h-[128px]" />
          <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <SkeletonPanel className="h-[380px]" />
            <SkeletonPanel className="h-[380px]" />
          </div>
        </>
      )}
    </div>
  );
}

function SkeletonPanel({ className }: { className?: string }) {
  return (
    <div className={cn("getmath-card animate-pulse p-5", className)}>
      <div className="h-4 w-1/3 rounded-full bg-[#E5E7EB]" />
      <div className="mt-4 h-9 w-1/2 rounded-full bg-[#EEF2F7]" />
      <div className="mt-6 space-y-2">
        <div className="h-3 w-full rounded-full bg-[#F1F5F9]" />
        <div className="h-3 w-2/3 rounded-full bg-[#F1F5F9]" />
      </div>
    </div>
  );
}

function EmptyBarsIcon() {
  return (
    <span className="flex items-end gap-1" aria-hidden>
      <span className="h-5 w-1 rounded-full bg-lottie-mint-glow" />
      <span className="h-8 w-1 rounded-full bg-lottie-teal" />
      <span className="h-6 w-1 rounded-full bg-lottie-mint-glow" />
    </span>
  );
}
