"use client";

import DashboardIcon from "@/components/atoms/icons/DashboardIcon";
import ClipboardIcon from "@/components/atoms/icons/ClipboardIcon";
import DownloadIcon from "@/components/atoms/icons/DownloadIcon";
import EyeIcon from "@/components/atoms/icons/EyeIcon";
import FilterIcon from "@/components/atoms/icons/FilterIcon";
import NotebookIcon from "@/components/atoms/icons/NotebookIcon";
import SearchIcon from "@/components/atoms/icons/SearchIcon";
import TrendUpIcon from "@/components/atoms/icons/TrendUpIcon";
import ThreeUserGroupIcon from "@/components/atoms/icons/ThreeUserGroupIcon";
import AlertIcon from "@/components/atoms/icons/AlertIcon";
import CheckCircleIcon from "@/components/atoms/icons/CheckCircleIcon";
import PlusIcon from "@/components/atoms/icons/PlusIcon";
import TrashIcon from "@/components/atoms/icons/TrashIcon";
import ChatIcon from "@/components/atoms/icons/ChatIcon";
import DocumentIcon from "@/components/atoms/icons/DocumentIcon";
import VideoIcon from "@/components/atoms/icons/VideoIcon";
import InfoCircleIcon from "@/components/atoms/icons/InfoCircleIcon";
import CalendarIcon from "@/components/atoms/icons/CalendarIcon";
import { MathSymbolAvatar } from "@/components/atoms/MathSymbolAvatar";
import { WelcomeBanner } from "@/components/molecules/cards/WelcomeBanner";
import { DonutChart } from "@/components/molecules/charts/DonutChart";
import { MateriModuleDetailModal } from "@/components/organisms/learningAnalytics/MateriModuleDetailModal";
import { Modal } from "@/components/molecules/Modal";
import { TablePagination } from "@/components/molecules/table";
import {
  DiagnosticPreviewBody,
  MateriSequenceItemCard,
  MaterialPreviewPanel,
} from "@/components/organisms/learningAnalytics/ClassAnalyticsSequenceComponents";
import InitTemplate from "@/components/templates/init/InitTemplate";
import { showErrorToast, showToast } from "@/libs/toast";
import { cn, formatBirthDate } from "@/libs/utils";
import {
  useGsCreateCourseModule,
  useGsDeleteCourseModule,
  useGsDiagnosticTestById,
  useGsModuleById,
  useGsModulesByCourse,
  useGsMyDiagnosticTests,
  useGsDiagnosticTestsByTeacher,
  useGsMySubjects,
  useGsSubjectsByTeacher,
  useGsReorderCourseModules,
  useGsUpdateCourseModule,
  useDownloadAnalytics,
  useDownloadModuleAnalytics,
  useGsCourseBySlug,
} from "@/services";
import {
  useGsRemedialTestById,
  useGsMyRemedialTests,
  useGsRemedialTestsByTeacher,
} from "@/services/hooks/useGsRemedialTest";
import {
  useGsDiagnosticScores,
  useGsRemedialScores,
} from "@/services/hooks/useGsProgress";
import {
  useActivityLogs,
  useExportActivityLogs,
} from "@/services/hooks/useLAD";
import type { GsCourseModule } from "@/types/gs-course";
import Link from "next/link";
import { useCallback } from "react";
import type { ComponentType, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/libs/api";
function saveBase64Download(data: {
  base64: string;
  contentType: string;
  filename: string;
}) {
  const byteCharacters = atob(data.base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let index = 0; index < byteCharacters.length; index++) {
    byteNumbers[index] = byteCharacters.charCodeAt(index);
  }
  const url = window.URL.createObjectURL(
    new Blob([new Uint8Array(byteNumbers)], { type: data.contentType }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = data.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

import type {
  ClassAnalyticsViewType,
  IClassAnalyticsReportSummaryCard,
  ILearningAnalyticsDiagnosticOption,
  IMateriAssetItem,
  IMateriSequenceItem,
  ILearningAnalyticsELKPDItem,
  ILearningAnalyticsEmotionSegment,
  ILearningAnalyticsHeaderCardData,
  ILearningAnalyticsMaterialItem,
  ILearningAnalyticsScoreBucket,
  ILearningAnalyticsStudentListItem,
  MateriAssetKind,
  ITeacherClassLearningAnalyticsDetail,
} from "@/types/learningAnalytics";
import { LADDonutChart } from "../classroom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
} from "recharts";
import {
  useEmotionDistributionOverall,
  useDiagnosticTestDistribution,
  useRemedialTestDistribution,
  useWordCloudForum,
} from "@/services/hooks/useLAD";
import { useListDiscussionsByCourse } from "@/services/hooks/useGsDiscussions";
import { mapDistributionToSegments } from "@/components/templates/pages/classroom/ClassLADPageTemplate";
import ClassInfoDetailRow from "@/components/molecules/classroom/info/ClassInfoDetailRow";
import ClassProgressStatItem from "@/components/molecules/classroom/info/ClassProgressStatItem";
import ClassQuestionnaireCard from "@/components/molecules/classroom/info/ClassQuestionnaireCard";
import { formatClassTitleFromSlug } from "@/components/templates/pages/classroom/ClassPageShellTemplate";
import { getClassInfoDetailItems } from "@/constant/classInfo";

interface ITeacherOverviewSectionProps {
  classDetail: ITeacherClassLearningAnalyticsDetail;
  materials: ILearningAnalyticsMaterialItem[];
}

interface ILearningAnalyticsViewSwitcherProps {
  activeType: ClassAnalyticsViewType;
  onChange: (nextType: ClassAnalyticsViewType) => void;
  badgeByType?: Partial<Record<ClassAnalyticsViewType, number>>;
}

interface ILearningAnalyticsClassHeaderCardProps {
  data: ILearningAnalyticsHeaderCardData;
  actionNode?: ReactNode;
}

interface IBaseBerandaSectionProps {
  reportSummaryCards: IClassAnalyticsReportSummaryCard[];
  materials: ILearningAnalyticsMaterialItem[];
  students: ILearningAnalyticsStudentListItem[];
}

interface IBaseSiswaSectionProps {
  students: ILearningAnalyticsStudentListItem[];
  buildStudentDetailHref?: (studentId: string, studentName: string) => string;
  onKickStudent?: (student: ILearningAnalyticsStudentListItem) => void;
  isKickingStudent?: boolean;
}

export interface IBaseMateriSectionProps {
  materials: ILearningAnalyticsMaterialItem[];
  courseId?: string;
  teacherId?: string;
  sequenceItems?: IMateriSequenceItem[];
  assetOptions?: IMateriAssetItem[];
  diagnosticOptions?: ILearningAnalyticsDiagnosticOption[];
  students?: ILearningAnalyticsStudentListItem[];
  onCreateModuleFromAsset?: (assetId: string) => void;
  onCreateDiagnosticFromOption?: (diagnosticId: string) => void;
  onMoveSequenceItem?: (itemId: string, direction: -1 | 1) => void;
  onDeleteSequenceItem?: (itemId: string) => void;
  onViewSequenceItem?: (itemId: string) => void;
}

interface IBaseKelolaELKPDSectionProps {
  elkpdItems: ILearningAnalyticsELKPDItem[];
  buildELKPDScoreHref?: (elkpdId: string) => string;
}

interface IBaseLaporanSectionProps {
  reportSummaryCards: IClassAnalyticsReportSummaryCard[];
  scoreBuckets: ILearningAnalyticsScoreBucket[];
  emotionSegments: ILearningAnalyticsEmotionSegment[];
  students: ILearningAnalyticsStudentListItem[];
  classId: string;
  buildStudentDetailHref?: (studentId: string, studentName: string) => string;
}

interface IBaseInitSectionProps {
  title: string;
  description: string;
}

export interface IBaseInfoKelasSectionProps {
  classDetail: ITeacherClassLearningAnalyticsDetail;
}

const VIEW_ITEMS: Array<{
  type: ClassAnalyticsViewType;
  icon: ComponentType<{ className?: string }>;
}> = [
  { type: "Beranda", icon: DashboardIcon },
  { type: "Siswa", icon: ThreeUserGroupIcon },
  { type: "Materi", icon: NotebookIcon },
  { type: "Nilai E-LKPD", icon: ClipboardIcon },
  { type: "Nilai Test", icon: ClipboardIcon },
  { type: "Laporan", icon: TrendUpIcon },
  { type: "Forum", icon: ChatIcon },
  { type: "Info Kelas", icon: InfoCircleIcon },
];

const REPORT_MODES = ["Analisis Nilai & Emosi", "Word Cloud Forum"] as const;

type ReportMode = (typeof REPORT_MODES)[number];
type StudentStatusFilter =
  | "Semua"
  | ILearningAnalyticsStudentListItem["status"];

const STUDENT_AVATAR_ACCENTS = [
  "bg-[#CA8A04]",
  "bg-[#94A3B8]",
  "bg-[#22C55E]",
  "bg-[#64748B]",
  "bg-[#0EA5E9]",
  "bg-[#A855F7]",
  "bg-[#84CC16]",
  "bg-[#EC4899]",
] as const;

function inferStudentProgress(
  student: ILearningAnalyticsStudentListItem,
  index: number,
): number {
  const statusBias = student.status === "Lulus" ? 6 : -8;
  const indexVariance = ((index % 5) - 2) * 5;
  const score = Math.round(student.score + statusBias + indexVariance);

  return Math.max(10, Math.min(100, score));
}

function inferStudentEmotion(
  student: ILearningAnalyticsStudentListItem,
): "Fokus" | "Senang" | "Bingung" | "Tegang" | "Netral" {
  if (student.score >= 85) {
    return "Senang";
  }

  if (student.score >= 75) {
    return "Fokus";
  }

  if (student.score >= 65) {
    return "Netral";
  }

  if (student.score >= 50) {
    return "Bingung";
  }

  return "Tegang";
}

function inferStudentOnlineState(
  student: ILearningAnalyticsStudentListItem,
  index: number,
): boolean {
  return (student.fullname.length + index) % 3 !== 1;
}

const MODULE_ASSET_OPTIONS: IMateriAssetItem[] = [
  {
    id: "asset-pdf-pk",
    kind: "PDF",
    label: "Persamaan Kuadrat",
  },
  {
    id: "asset-video-fk",
    kind: "Video",
    label: "Fungsi Kuadrat",
  },
  {
    id: "asset-elkpd-pk",
    kind: "E-LKPD",
    label: "E-LKPD Persamaan",
  },
  {
    id: "asset-elkpd-aljabar",
    kind: "E-LKPD",
    label: "E-LKPD Aljabar",
  },
  {
    id: "asset-pdf-spl",
    kind: "PDF",
    label: "Sistem Persamaan Linear",
  },
];

const DIAGNOSTIC_TEST_OPTIONS: ILearningAnalyticsDiagnosticOption[] = [
  {
    id: "diagnostic-1",
    title: "Tes Diagnostik 1 - Persamaan Kuadrat",
    questionCount: 2,
    durationMinutes: 60,
    totalQuestions: 0,
  },
  {
    id: "diagnostic-2",
    title: "Tes Diagnostik 2 - Fungsi Kuadrat",
    questionCount: 1,
    durationMinutes: 45,
    totalQuestions: 0,
  },
];

const MATERI_ASSET_GROUPS = [
  [0, 1, 2, 3],
  [0, 2],
  [0, 1, 4],
] as const;

function getAssetIconComponent(
  kind: MateriAssetKind,
): ComponentType<{ className?: string }> {
  if (kind === "PDF") {
    return DocumentIcon;
  }

  if (kind === "Video") {
    return VideoIcon;
  }

  return NotebookIcon;
}

function getAssetTextClassName(kind: MateriAssetKind): string {
  if (kind === "PDF") {
    return "text-[#1F2375]";
  }

  if (kind === "Video") {
    return "text-[#16A34A]";
  }

  return "text-[#EA580C]";
}

function buildModuleDescription(title: string): string {
  return `Kumpulan materi tentang ${title.toLowerCase()} dan terapannya`;
}

function buildDiagnosticDescription(title: string): string {
  const topic = title.split("-").slice(1).join("-").trim() || title;
  return `Tes untuk mengukur pemahaman siswa tentang ${topic.toLowerCase()}`;
}

function formatCourseModuleDateLabel(input?: string | null): string {
  if (!input) {
    return "-";
  }

  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function toDateInputValue(input?: string | null): string {
  if (!input) {
    return "";
  }

  const date = new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildCourseModuleAssets(
  module: GsCourseModule,
  index: number,
): IMateriAssetItem[] {
  if (module.type !== "SUBJECT") {
    return [];
  }

  const assets: IMateriAssetItem[] = [];
  const subjectName = module.subject?.subjectName ?? `Modul ${index + 1}`;

  if (module.subject?.subjectFileUrl) {
    assets.push({
      id: `${module.id}-pdf`,
      kind: "PDF",
      label: subjectName,
    });
  }

  if (module.subject?.videoUrl) {
    assets.push({
      id: `${module.id}-video`,
      kind: "Video",
      label: `${subjectName} (Video)`,
    });
  }

  if (assets.length === 0) {
    assets.push({
      id: `${module.id}-default`,
      kind: "PDF",
      label: subjectName,
    });
  }

  return assets;
}

function buildCourseModuleSequenceItems(
  modules: GsCourseModule[],
): IMateriSequenceItem[] {
  return modules.map((module, index) => {
    const deadlineLabel = module.deadline
      ? `Deadline: ${formatCourseModuleDateLabel(module.deadline)}`
      : "Tanpa deadline";

    if (module.type === "DIAGNOSTIC_TEST") {
      const diagnosticTitle = module.testName ?? `Tes Diagnostik ${index + 1}`;
      const diagnosticDescription = module.description?.trim();

      return {
        id: module.id,
        type: "Tes Diagnostik",
        title: diagnosticTitle,
        description: diagnosticDescription
          ? `${diagnosticDescription} · ${deadlineLabel}`
          : deadlineLabel,
        assets: [],
        durationMinutes:
          module.diagnosticTest?.durationMinutes ?? module.durationMinutes,
        passingScore:
          module.diagnosticTest?.passingScore ?? module.passingScore,
        questionCount: (module.diagnosticTest as any)?.totalQuestions ?? 5,
      } satisfies IMateriSequenceItem;
    }

    if (module.type === "REMEDIAL") {
      const remedialTitle = module.testName ?? `Tes Remedial ${index + 1}`;
      const remedialDescription = module.description?.trim();

      return {
        id: module.id,
        type: "Tes Remedial",
        title: remedialTitle,
        description: remedialDescription
          ? `${remedialDescription} · ${deadlineLabel}`
          : deadlineLabel,
        assets: [],
        durationMinutes:
          module.remedialTest?.durationMinutes ?? module.durationMinutes,
        passingScore: module.remedialTest?.passingScore ?? module.passingScore,
        questionCount: (module.remedialTest as any)?.totalQuestions ?? 5,
      } satisfies IMateriSequenceItem;
    }

    const subjectTitle = module.subject?.subjectName ?? `Modul ${index + 1}`;
    const subjectDescription = module.subject?.description?.trim();
    const assets = buildCourseModuleAssets(module, index);

    return {
      id: module.id,
      type: "Modul",
      title: subjectTitle,
      description: subjectDescription
        ? `${subjectDescription} · ${deadlineLabel}`
        : deadlineLabel,
      formatLabel: assets[0]?.kind,
      assets,
    } satisfies IMateriSequenceItem;
  });
}

function buildInitialMateriSequence(
  materials: ILearningAnalyticsMaterialItem[],
): IMateriSequenceItem[] {
  if (materials.length === 0) {
    return [
      {
        id: "materi-sequence-modul-1",
        type: "Modul",
        title: "Modul Aljabar",
        description: "Kumpulan materi tentang aljabar dasar dan terapannya",
        formatLabel: "PDF",
        assets: MODULE_ASSET_OPTIONS.slice(0, 4),
      },
      {
        id: "materi-sequence-test-1",
        type: "Tes Diagnostik",
        title: "Tes Diagnostik 1 - Persamaan Kuadrat",
        description:
          "Tes untuk mengukur pemahaman siswa tentang persamaan kuadrat",
        assets: [],
        questionCount: 5,
        durationMinutes: 80,
      },
    ];
  }

  return materials.map((material, index) => {
    if (material.type === "Tes") {
      return {
        id: `materi-sequence-${material.id}`,
        type: "Tes Diagnostik",
        title: material.title,
        description: buildDiagnosticDescription(material.title),
        assets: [],
        questionCount: 4 + (index % 3),
        durationMinutes: 60 + (index % 2) * 20,
      } satisfies IMateriSequenceItem;
    }

    const assetIndexes =
      MATERI_ASSET_GROUPS[index % MATERI_ASSET_GROUPS.length];
    const assets = assetIndexes.map((assetIndex) => {
      const option = MODULE_ASSET_OPTIONS[assetIndex];

      return {
        ...option,
        id: `${material.id}-${option.id}`,
      };
    });

    return {
      id: `materi-sequence-${material.id}`,
      type: "Modul",
      title: material.title,
      description: buildModuleDescription(material.title),
      formatLabel: material.type === "Video" ? "Video" : "PDF",
      assets,
    } satisfies IMateriSequenceItem;
  });
}

export function LearningAnalyticsClassHeaderCard({
  data,
  actionNode,
}: ILearningAnalyticsClassHeaderCardProps) {
  return (
    <WelcomeBanner
      role="teacher"
      name={data.className}
      showGreeting={false}
      leadingIcon={
        <MathSymbolAvatar
          symbol={data.symbol ?? "Σ"}
          color="bg-white/20 text-white"
          size="sm"
        />
      }
      metadata={data.metadata}
      chips={[
        { label: `Kode: ${data.classCode}` },
        { label: `Mata Pelajaran: ${data.subjectLabel}` },
      ]}
      actionNode={actionNode}
    />
  );
}

export function LearningAnalyticsViewSwitcher({
  activeType,
  onChange,
  badgeByType,
}: ILearningAnalyticsViewSwitcherProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {VIEW_ITEMS.map((item) => {
        const isActive = item.type === activeType;
        const badgeCount = badgeByType?.[item.type];

        return (
          <button
            key={item.type}
            type="button"
            onClick={() => onChange(item.type)}
            className={cn(
              "border border-lottie-teal/20 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition",
              isActive
                ? "bg-lottie-teal hover:bg-lottie-teal/90 duration-200 text-white font-semibold"
                : " bg-white text-[#475569] hover:bg-[#F8FAFC]",
            )}
          >
            <item.icon className="h-4 w-4" />
            <span>
              {item.type}
              {typeof badgeCount === "number" ? ` (${badgeCount})` : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function BaseInitSection({ title, description }: IBaseInitSectionProps) {
  return <InitTemplate title={title} description={description} />;
}

export function BaseLogSection({ courseId }: { courseId: string }) {
  const [page, setPage] = useState(1);
  const limit = 15;
  const { data, isLoading } = useActivityLogs(courseId, undefined, page, limit);

  const exportMutation = useExportActivityLogs();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = useCallback(
    async (format: "excel" | "csv") => {
      setIsExporting(true);
      try {
        const { base64, contentType, filename } =
          await exportMutation.mutateAsync({
            courseId,
            format,
          });

        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: contentType });

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);

        showToast.success(
          `Log aktivitas berhasil diunduh (${format.toUpperCase()})`,
        );
      } catch {
        showToast.error("Gagal mengunduh log aktivitas.");
      } finally {
        setIsExporting(false);
      }
    },
    [courseId, exportMutation],
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-lg font-bold text-[#1E293B]">Log Aktivitas</h3>
        <button
          onClick={() => handleExport("csv")}
          disabled={isExporting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-500/15 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExporting ? (
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-transparent" />
          ) : (
            <DownloadIcon className="h-4 w-4" />
          )}
          {isExporting ? "Mengunduh..." : "Ekspor CSV"}
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="min-w-full divide-y divide-[#E5E7EB]">
          <thead className="bg-[#F8FAFC]">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Waktu
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Siswa
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Aksi
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Materi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {isLoading ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-8 text-center text-sm text-[#64748B]"
                >
                  Memuat log aktivitas...
                </td>
              </tr>
            ) : !data || data.logs.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-8 text-center text-sm text-[#64748B]"
                >
                  Tidak ada log aktivitas untuk ditampilkan.
                </td>
              </tr>
            ) : (
              data.logs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-[#F8FAFC]/50 transition-colors"
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-[#475569]">
                    {new Date(log.createdAt).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-semibold text-[#1E293B]">
                      {log.studentName || log.studentId}
                    </div>
                    {log.nis && (
                      <div className="text-xs text-[#64748B]">
                        NIS: {log.nis}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-[#1F2375]">
                    {log.action}
                  </td>
                  <td className="px-6 py-4 text-sm text-[#64748B]">
                    {log.moduleName || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {data && data.pagination && data.pagination.totalPages > 1 && (
          <TablePagination
            currentPage={page}
            totalPages={data.pagination.totalPages}
            onPageChange={(p) => setPage(p)}
            itemsPerPage={limit}
            className="px-6 py-4 border-t border-[#E5E7EB]"
          />
        )}
      </div>
    </section>
  );
}

export function BaseInfoKelasSection({
  classDetail,
}: IBaseInfoKelasSectionProps) {
  const classTitle =
    classDetail.className || formatClassTitleFromSlug(classDetail.slug);
  const { data: course } = useGsCourseBySlug(classDetail.slug);

  const teacherName =
    classDetail.teacherName || course?.teacher?.fullName || "Guru Kelas";
  const totalStudents =
    classDetail.studentCount ||
    course?.enrolledCount ||
    classDetail.students?.length ||
    0;

  const detailItems = getClassInfoDetailItems(classTitle, {
    teacherName,
    totalStudents,
  });

  const progressPercent = course?.progressPercent ?? classDetail.progress ?? 0;
  const subjectCount =
    course?.subjectCount ??
    classDetail.materials?.filter((m) => m.type !== "Tes").length ??
    0;
  const diagnosticTestCount =
    course?.diagnosticTestCount ??
    classDetail.materials?.filter((m) => m.type === "Tes").length ??
    0;

  const studentList = classDetail.students?.length
    ? classDetail.students.map((s) => ({
        fullName: s.fullname,
      }))
    : [];

  return (
    <section className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className="rounded-3xl border border-lottie-mist bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-normal text-lottie-midnight">
              Informasi Kelas
            </h2>
          </div>

          <div className="mt-5">
            {detailItems.map((item, index) => (
              <ClassInfoDetailRow
                key={item.label}
                label={item.label}
                value={item.value}
                isLast={index === detailItems.length - 1}
              />
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-lottie-mist bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-normal text-lottie-midnight">
              Progres Belajar
            </h2>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between gap-3">
              <p className="text-base text-lottie-zinc-500">
                Progress Keseluruhan
              </p>
              <p className="text-lg font-bold text-lottie-teal">
                {progressPercent}%
              </p>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-lottie-mist">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lottie-teal to-lottie-teal/80"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {subjectCount > 0 && (
              <ClassProgressStatItem
                label={"Jumlah Materi"}
                value={subjectCount}
                tone={"neutral"}
              />
            )}
            {diagnosticTestCount > 0 && (
              <ClassProgressStatItem
                label={"Jumlah Tes Diagnostik"}
                value={diagnosticTestCount}
                tone={"neutral"}
              />
            )}
          </div>
        </section>
      </div>

      <ClassQuestionnaireCard url="https://docs.google.com/forms/d/e/1FAIpQLSe26os1aklIBoXw89m3LYrixJx3HjXH_NP0puYR0ejYPAaNJg/viewform?usp=sharing&ouid=105865115273377729120" />

      <section className="rounded-3xl border border-lottie-mist bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-normal text-lottie-midnight">
              Daftar Siswa
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {studentList &&
            studentList.length > 0 &&
            studentList.map((student, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-2 rounded-xl hover:bg-lottie-pearl transition-colors"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-lottie-teal/20 bg-lottie-teal/10 text-sm font-semibold text-lottie-teal">
                  {student.fullName?.charAt(0).toUpperCase()}
                </div>

                <div className="flex flex-col">
                  <p className="text-sm font-medium text-lottie-midnight">
                    {student.fullName}
                  </p>
                  <p className="text-xs text-lottie-zinc-400">Siswa</p>
                </div>
              </div>
            ))}
        </div>
      </section>
    </section>
  );
}

export function BaseBerandaSection({
  reportSummaryCards,
  materials,
  students,
}: IBaseBerandaSectionProps) {
  return (
    <section className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {reportSummaryCards.map((card) => (
          <article
            key={card.label}
            className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3.5"
          >
            <p
              className={cn(
                "text-2xl font-extrabold leading-none text-[#1F2375]",
                card.valueClassName,
              )}
            >
              {card.value}
            </p>
            <p className="mt-2 text-xs font-medium text-[#9CA3AF]">
              {card.label}
            </p>
            {card.hint && (
              <p className="mt-1 text-xs text-[#9CA3AF]">{card.hint}</p>
            )}
          </article>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-sm font-semibold text-[#111827]">
            Materi Terbaru
          </h2>
          <div className="mt-3 space-y-2">
            {materials.slice(0, 4).map((material) => (
              <div
                key={material.id}
                className="flex items-center justify-between rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    {material.title}
                  </p>
                  <p className="text-xs text-[#94A3B8]">{material.updatedAt}</p>
                </div>
                <span className="rounded-full bg-[#E0E7FF] px-2.5 py-1 text-xs font-semibold text-[#1F2375]">
                  {material.type}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <h2 className="text-sm font-semibold text-[#111827]">
            Ringkasan Siswa
          </h2>
          <div className="mt-3 space-y-2">
            {students.slice(0, 5).map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    {student.fullname}
                  </p>
                  <p className="text-xs text-[#94A3B8]">NIS: {student.nis}</p>
                </div>
                <p className="text-sm font-semibold text-[#1F2375]">
                  {student.score}
                </p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

export function BaseSiswaSection({
  students,
  buildStudentDetailHref,
  onKickStudent,
  isKickingStudent = false,
}: IBaseSiswaSectionProps) {
  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StudentStatusFilter>("Semua");
  const [pendingKickStudent, setPendingKickStudent] =
    useState<ILearningAnalyticsStudentListItem | null>(null);

  const studentRows = useMemo(
    () =>
      students.map((student, index) => ({
        ...student,
        avatarTone:
          STUDENT_AVATAR_ACCENTS[index % STUDENT_AVATAR_ACCENTS.length],
        initial: student.fullname.trim().charAt(0).toUpperCase() || "?",
        progress: student.progress ?? inferStudentProgress(student, index),
        emotion: inferStudentEmotion(student),
        isOnline: inferStudentOnlineState(student, index),
      })),
    [students],
  );

  const filteredStudents = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();

    return studentRows.filter((student) => {
      if (statusFilter !== "Semua" && student.status !== statusFilter) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      return (
        student.fullname.toLowerCase().includes(normalizedSearch) ||
        student.nis.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [searchValue, statusFilter, studentRows]);

  return (
    <section className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white">
      <div className="flex flex-col gap-2.5 border-b border-[#E5E7EB] bg-[#FCFCFD] p-3 md:flex-row md:items-center md:justify-between md:p-4">
        <label className="relative block w-full ">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Cari nama atau NIS..."
            className="h-11 w-full rounded-2xl border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm text-[#334155] outline-none transition placeholder:text-[#9CA3AF] focus:border-lottie-teal/20 focus:ring-2 focus:ring-[#DBEAFE]"
            aria-label="Cari siswa"
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[980px] w-full border-collapse">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#FCFCFD]">
              <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.03em] text-[#94A3B8]">
                Nama Siswa
              </th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.03em] text-[#94A3B8]">
                NIS
              </th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.03em] text-[#94A3B8]">
                Tanggal Lahir
              </th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.03em] text-[#94A3B8]">
                Jenis Kelamin
              </th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.03em] text-[#94A3B8]">
                Progress
              </th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.03em] text-[#94A3B8]">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                >
                  Tidak ada data siswa yang sesuai dengan pencarian atau filter.
                </td>
              </tr>
            ) : (
              filteredStudents.map((student) => (
                <tr
                  key={student.id}
                  className="border-b border-[#E5E7EB] transition-colors hover:bg-[#F8FAFC]"
                >
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
                          student.avatarTone,
                        )}
                      >
                        {student.initial}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-[#1F2937]">
                          {student.fullname}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-sm text-[#94A3B8]">
                    {student.nis}
                  </td>

                  <td className="px-4 py-3 text-sm text-[#94A3B8]">
                    {formatBirthDate(student.birthDate)}
                  </td>

                  <td className="px-4 py-3 text-sm text-[#94A3B8]">
                    {student.gender ?? "-"}
                  </td>

                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-[88px] rounded-full bg-[#E5E7EB]">
                        <div
                          className="h-full rounded-full bg-[#1F2375]"
                          style={{ width: `${student.progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#64748B]">
                        {student.progress}%
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      {/* {buildStudentDetailHref ? (
                        <Link
                          href={buildStudentDetailHref(student.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-[#9CA3AF] transition hover:bg-[#F1F5F9]"
                          aria-label={`Lihat detail ${student.fullname}`}
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Link>
                      ) : (
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] text-[#9CA3AF]">
                          <EyeIcon className="h-4 w-4" />
                        </span>
                      )} */}

                      {onKickStudent ? (
                        <button
                          type="button"
                          onClick={() => setPendingKickStudent(student)}
                          disabled={isKickingStudent}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] transition hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={`Keluarkan ${student.fullname} dari kelas`}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={!!pendingKickStudent}
        onClose={() => setPendingKickStudent(null)}
        title="Keluarkan Siswa"
        size="md"
      >
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
            <p className="text-sm font-semibold text-[#991B1B]">
              Yakin ingin mengeluarkan siswa ini dari kelas?
            </p>
            <p className="mt-1 text-sm text-[#B91C1C]">
              {pendingKickStudent?.fullname} · NIS {pendingKickStudent?.nis}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setPendingKickStudent(null)}
              className="h-12 flex-1 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-5 text-sm font-semibold text-[#64748B] transition hover:bg-[#F1F5F9]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                if (!pendingKickStudent) {
                  return;
                }

                onKickStudent?.(pendingKickStudent);
                setPendingKickStudent(null);
              }}
              disabled={!pendingKickStudent || isKickingStudent}
              className="h-12 flex-1 rounded-2xl bg-[#DC2626] px-5 text-sm font-semibold text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isKickingStudent ? "Memproses..." : "Keluarkan"}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

export function BaseMateriSection({
  materials,
  courseId,
  teacherId,
  sequenceItems: sequenceItemsProp,
  assetOptions,
  diagnosticOptions,
  students = [],
  onCreateModuleFromAsset,
  onCreateDiagnosticFromOption,
  onMoveSequenceItem: onMoveSequenceItemProp,
  onDeleteSequenceItem: onDeleteSequenceItemProp,
  onViewSequenceItem,
}: IBaseMateriSectionProps) {
  const isApiMode = Boolean(courseId);
  const queryClient = useQueryClient();
  const [localApiModules, setLocalApiModules] = useState<GsCourseModule[]>([]);

  const isControlled = !isApiMode && Array.isArray(sequenceItemsProp);
  const [localSequenceItems, setLocalSequenceItems] = useState<
    IMateriSequenceItem[]
  >(() => buildInitialMateriSequence(materials));
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailModuleId, setDetailModuleId] = useState("");
  const [moduleToDelete, setModuleToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [deadlineDraft, setDeadlineDraft] = useState("");
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [diagnosticPage, setDiagnosticPage] = useState(1);
  const [diagnosticItemsPerPage, setDiagnosticItemsPerPage] = useState(10);

  const {
    data: courseModules,
    isLoading: isCourseModulesLoading,
    error: courseModulesError,
  } = useGsModulesByCourse(courseId ?? "");

  useEffect(() => {
    if (courseModules) {
      setLocalApiModules(
        [...courseModules].sort((a, b) => {
          const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
          const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
          return orderA - orderB;
        }),
      );
    }
  }, [courseModules]);

  const { data: mySubjectsData, isLoading: isMySubjectsLoading } =
    useGsMySubjects({ limit: 200 }, { enabled: isApiMode && !teacherId });
  const { data: teacherSubjectsData, isLoading: isTeacherSubjectsLoading } =
    useGsSubjectsByTeacher(teacherId ?? "", { limit: 200 });
  const subjectsData = teacherId ? teacherSubjectsData : mySubjectsData;
  const isSubjectsLoading = teacherId
    ? isTeacherSubjectsLoading
    : isMySubjectsLoading;

  const { data: myDiagnosticTestsData, isLoading: isMyDiagnosticTestsLoading } =
    useGsMyDiagnosticTests(
      { page: diagnosticPage, limit: diagnosticItemsPerPage },
      { enabled: isApiMode && !teacherId },
    );
  const {
    data: teacherDiagnosticTestsData,
    isLoading: isTeacherDiagnosticTestsLoading,
  } = useGsDiagnosticTestsByTeacher(teacherId ?? "", {
    page: diagnosticPage,
    limit: diagnosticItemsPerPage,
  });
  const diagnosticTestsData = teacherId
    ? teacherDiagnosticTestsData
    : myDiagnosticTestsData;
  const isDiagnosticTestsLoading = teacherId
    ? isTeacherDiagnosticTestsLoading
    : isMyDiagnosticTestsLoading;

  const { data: myRemedialTestsData, isLoading: isMyRemedialTestsLoading } =
    useGsMyRemedialTests(
      { page: 1, limit: 100 },
      { enabled: isApiMode && !teacherId },
    );
  const {
    data: teacherRemedialTestsData,
    isLoading: isTeacherRemedialTestsLoading,
  } = useGsRemedialTestsByTeacher(teacherId ?? "", { page: 1, limit: 100 });
  const remedialTestsData = teacherId
    ? teacherRemedialTestsData
    : myRemedialTestsData;
  const isRemedialTestsLoading = teacherId
    ? isTeacherRemedialTestsLoading
    : isMyRemedialTestsLoading;

  const [selectedDiagnosticForPairing, setSelectedDiagnosticForPairing] =
    useState<ILearningAnalyticsDiagnosticOption | null>(null);

  const createCourseModuleMutation = useGsCreateCourseModule();
  const updateCourseModuleMutation = useGsUpdateCourseModule();
  const reorderCourseModulesMutation = useGsReorderCourseModules();
  const deleteCourseModuleMutation = useGsDeleteCourseModule();
  const {
    data: selectedModule,
    isLoading: isSelectedModuleLoading,
    error: selectedModuleError,
  } = useGsModuleById(isApiMode ? detailModuleId : "");

  const orderedCourseModules = useMemo(
    () => [...localApiModules],
    [localApiModules],
  );

  const selectedModuleFromCourseModules = useMemo(
    () => orderedCourseModules.find((module) => module.id === detailModuleId),
    [detailModuleId, orderedCourseModules],
  );

  const resolvedSelectedModule = useMemo(() => {
    if (!selectedModule && !selectedModuleFromCourseModules) {
      return undefined;
    }

    if (!selectedModule) {
      return selectedModuleFromCourseModules;
    }

    if (!selectedModuleFromCourseModules) {
      return selectedModule;
    }

    return {
      ...selectedModuleFromCourseModules,
      ...selectedModule,
      subject:
        selectedModule.subject ?? selectedModuleFromCourseModules.subject,
      diagnosticTest:
        selectedModule.diagnosticTest ??
        selectedModuleFromCourseModules.diagnosticTest,
      remedialTest:
        selectedModule.remedialTest ??
        selectedModuleFromCourseModules.remedialTest,
    };
  }, [selectedModule, selectedModuleFromCourseModules]);

  const {
    data: selectedDiagnosticTest,
    isLoading: isSelectedDiagnosticTestLoading,
  } = useGsDiagnosticTestById(resolvedSelectedModule?.diagnosticTestId ?? "");
  const {
    data: selectedRemedialTest,
    isLoading: isSelectedRemedialTestLoading,
  } = useGsRemedialTestById(resolvedSelectedModule?.remedialTestId ?? "");

  const nextOrder = useMemo(() => {
    if (orderedCourseModules.length === 0) return 1;
    const maxOrder = Math.max(...orderedCourseModules.map((m) => m.order ?? 0));
    return maxOrder + 1;
  }, [orderedCourseModules]);

  const apiSequenceItems = useMemo(
    () => buildCourseModuleSequenceItems(orderedCourseModules),
    [orderedCourseModules],
  );

  const apiAssetOptions = useMemo<IMateriAssetItem[]>(
    () =>
      (subjectsData?.subjects ?? []).map((subject) => ({
        id: subject.id,
        kind: subject.videoUrl ? "Video" : "PDF",
        label: subject.subjectName,
      })),
    [subjectsData],
  );

  const apiDiagnosticOptions = useMemo<ILearningAnalyticsDiagnosticOption[]>(
    () =>
      (diagnosticTestsData?.diagnosticTests ?? []).map((test) => ({
        id: test.id,
        title: test.testName,
        questionCount: test.totalQuestions ?? 0,
        totalQuestions: test.totalQuestions ?? 0,
        durationMinutes: test.durationMinutes,
      })),
    [diagnosticTestsData],
  );

  const apiRemedialOptions = useMemo(
    () =>
      (remedialTestsData?.remedialTests ?? []).map((test) => ({
        id: test.id,
        title: test.testName,
        questionCount: test.questions?.length ?? test.totalQuestions ?? 0,
        durationMinutes: test.durationMinutes,
      })),
    [remedialTestsData],
  );

  const diagnosticPagination = diagnosticTestsData?.pagination;
  const diagnosticTotalPages = diagnosticPagination?.totalPages ?? 1;

  const usedSubjectIds = useMemo(
    () =>
      new Set(
        orderedCourseModules
          .filter((module) => module.type === "SUBJECT" && module.subjectId)
          .map((module) => module.subjectId as string),
      ),
    [orderedCourseModules],
  );

  const usedDiagnosticIds = useMemo(
    () =>
      new Set(
        orderedCourseModules
          .filter(
            (module) =>
              module.type === "DIAGNOSTIC_TEST" && module.diagnosticTestId,
          )
          .map((module) => module.diagnosticTestId as string),
      ),
    [orderedCourseModules],
  );

  const resolvedAssetOptions = isApiMode
    ? apiAssetOptions
    : (assetOptions ?? MODULE_ASSET_OPTIONS);
  const resolvedDiagnosticOptions = isApiMode
    ? apiDiagnosticOptions
    : (diagnosticOptions ?? DIAGNOSTIC_TEST_OPTIONS);
  const sequenceItems = isApiMode
    ? apiSequenceItems
    : (sequenceItemsProp ?? localSequenceItems);
  const selectedAssetId = selectedAssetIds[0] ?? "";
  const selectedAssetCount = selectedAssetIds.filter(Boolean).length;
  const availableSubjectCount = resolvedAssetOptions.filter(
    (asset) => !usedSubjectIds.has(asset.id),
  ).length;
  const isMutatingCourseModules =
    createCourseModuleMutation.isPending ||
    updateCourseModuleMutation.isPending ||
    reorderCourseModulesMutation.isPending ||
    deleteCourseModuleMutation.isPending;

  const hasOpenPopup = isModuleModalOpen || isDiagnosticModalOpen;

  useEffect(() => {
    if (!isDiagnosticModalOpen) {
      return;
    }

    setDiagnosticPage(1);
  }, [isDiagnosticModalOpen]);

  useEffect(() => {
    if (!diagnosticPagination) {
      return;
    }

    if (diagnosticPage > diagnosticPagination.totalPages) {
      setDiagnosticPage(diagnosticPagination.totalPages || 1);
    }
  }, [diagnosticPage, diagnosticPagination]);

  useEffect(() => {
    if (!hasOpenPopup) {
      return undefined;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModuleModalOpen(false);
        setIsDiagnosticModalOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [hasOpenPopup]);

  useEffect(() => {
    if (!selectedModuleError || !isDetailModalOpen) {
      return;
    }

    showErrorToast(selectedModuleError);
  }, [isDetailModalOpen, selectedModuleError]);

  useEffect(() => {
    if (!resolvedSelectedModule) {
      setDeadlineDraft("");
      return;
    }

    setDeadlineDraft(toDateInputValue(resolvedSelectedModule.deadline));
  }, [resolvedSelectedModule]);

  useEffect(() => {
    if (!isModuleModalOpen) {
      return;
    }

    const validSelectedAssetIds = selectedAssetIds.filter(
      (assetId) =>
        resolvedAssetOptions.some((asset) => asset.id === assetId) &&
        (!isApiMode || !usedSubjectIds.has(assetId)),
    );

    if (validSelectedAssetIds.length > 0) {
      return;
    }

    if (isApiMode) {
      const nextAvailableSubject = resolvedAssetOptions.find(
        (asset) => !usedSubjectIds.has(asset.id),
      );

      setSelectedAssetIds(
        nextAvailableSubject ? [nextAvailableSubject.id] : [],
      );
      return;
    }

    setSelectedAssetIds(
      resolvedAssetOptions[0]?.id ? [resolvedAssetOptions[0].id] : [],
    );
  }, [
    isApiMode,
    isModuleModalOpen,
    resolvedAssetOptions,
    selectedAssetIds,
    usedSubjectIds,
  ]);

  const resetModuleForm = () => {
    setModuleTitle("");
    setModuleDescription("");

    if (isApiMode) {
      const nextAvailableSubject = resolvedAssetOptions.find(
        (asset) => !usedSubjectIds.has(asset.id),
      );

      setSelectedAssetIds(
        nextAvailableSubject ? [nextAvailableSubject.id] : [],
      );
      return;
    }

    setSelectedAssetIds(
      resolvedAssetOptions[0]?.id ? [resolvedAssetOptions[0].id] : [],
    );
  };

  const closeModuleModal = () => {
    setIsModuleModalOpen(false);
    resetModuleForm();
  };

  const closeDiagnosticModal = () => {
    setIsDiagnosticModalOpen(false);
  };

  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setDetailModuleId("");
    setDeadlineDraft("");
  };

  const toggleAssetSelection = (assetId: string) => {
    if (isApiMode || isControlled || onCreateModuleFromAsset) {
      setSelectedAssetIds([assetId]);
      return;
    }

    setSelectedAssetIds((previousAssetIds) =>
      previousAssetIds.includes(assetId)
        ? previousAssetIds.filter((id) => id !== assetId)
        : [...previousAssetIds, assetId],
    );
  };

  const originalOrderIds = useMemo(() => {
    return [...(courseModules ?? [])]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((m) => m.id);
  }, [courseModules]);

  const currentOrderIds = useMemo(() => {
    return localApiModules.map((m) => m.id);
  }, [localApiModules]);

  const hasOrderChanged = useMemo(() => {
    if (originalOrderIds.length !== currentOrderIds.length) return false;
    return originalOrderIds.some((id, index) => id !== currentOrderIds[index]);
  }, [originalOrderIds, currentOrderIds]);

  const handleSaveReorder = async () => {
    if (!courseId) return;
    try {
      await reorderCourseModulesMutation.mutateAsync({
        courseId,
        data: {
          modules: localApiModules.map((module, index) => ({
            id: module.id,
            order: index + 1,
          })),
        },
      });
      showToast.success("Urutan materi berhasil diperbarui");
    } catch (error) {
      showErrorToast(error);
      // On error/failure, force a refetch to correct positions
      queryClient.invalidateQueries({
        queryKey: queryKeys.gsCourseModules.byCourse(courseId),
      });
    }
  };

  const handleCancelReorder = () => {
    if (courseModules) {
      setLocalApiModules(
        [...courseModules].sort((a, b) => {
          const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
          const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
          return orderA - orderB;
        }),
      );
    }
  };

  const moveSequenceItem = async (itemIndex: number, direction: -1 | 1) => {
    const sourceItem = sequenceItems[itemIndex];
    if (!sourceItem) {
      return;
    }

    if (isApiMode && courseId) {
      const currentIndex = localApiModules.findIndex(
        (module) => module.id === sourceItem.id,
      );
      const targetIndex = currentIndex + direction;

      if (
        currentIndex < 0 ||
        targetIndex < 0 ||
        targetIndex >= localApiModules.length
      ) {
        return;
      }

      const reorderedModules = [...localApiModules];
      const currentModule = reorderedModules[currentIndex];
      reorderedModules[currentIndex] = reorderedModules[targetIndex];
      reorderedModules[targetIndex] = currentModule;

      // Update local state immediately for instant feedback
      setLocalApiModules(reorderedModules);

      // Auto save the new order in backend
      try {
        await reorderCourseModulesMutation.mutateAsync({
          courseId,
          data: {
            modules: reorderedModules.map((module, index) => ({
              id: module.id,
              order: index + 1,
            })),
          },
        });
      } catch (error) {
        showErrorToast(error);
        // Force refetch to rollback to original order in case of failure
        queryClient.invalidateQueries({
          queryKey: queryKeys.gsCourseModules.byCourse(courseId),
        });
      }
      return;
    }

    if (onMoveSequenceItemProp) {
      onMoveSequenceItemProp(sourceItem.id, direction);
      return;
    }

    const targetIndex = itemIndex + direction;

    if (targetIndex < 0 || targetIndex >= sequenceItems.length) {
      return;
    }

    setLocalSequenceItems((previousItems) => {
      const nextItems = [...previousItems];
      const currentItem = nextItems[itemIndex];

      nextItems[itemIndex] = nextItems[targetIndex];
      nextItems[targetIndex] = currentItem;

      return nextItems;
    });
  };

  const handleTriggerDelete = (itemId: string) => {
    const item = sequenceItems.find((i) => i.id === itemId);
    if (item) {
      setModuleToDelete({ id: itemId, title: item.title });
    }
  };

  const deleteSequenceItem = async () => {
    if (!moduleToDelete) return;
    const itemId = moduleToDelete.id;

    if (isApiMode && courseId) {
      try {
        await deleteCourseModuleMutation.mutateAsync({
          id: itemId,
          courseId,
        });
        showToast.success("Modul berhasil dihapus");
        setModuleToDelete(null);
        if (isDetailModalOpen) setIsDetailModalOpen(false);
      } catch (error) {
        showErrorToast(error);
      }

      return;
    }

    if (onDeleteSequenceItemProp) {
      onDeleteSequenceItemProp(itemId);
      setModuleToDelete(null);
      return;
    }

    setLocalSequenceItems((previousItems) =>
      previousItems.filter((item) => item.id !== itemId),
    );
    setModuleToDelete(null);
  };

  const saveNewModule = async () => {
    if (isApiMode && courseId) {
      if (!selectedAssetId) {
        return;
      }

      try {
        await createCourseModuleMutation.mutateAsync({
          courseId,
          data: {
            order: nextOrder,
            type: "SUBJECT",
            subjectId: selectedAssetId,
          },
        });
        showToast.success("Modul materi berhasil ditambahkan");
        closeModuleModal();
      } catch (error) {
        showErrorToast(error);
      }

      return;
    }

    const trimmedTitle = moduleTitle.trim();

    if (!onCreateModuleFromAsset && !trimmedTitle) {
      return;
    }

    const selectedAssets = resolvedAssetOptions
      .filter((asset) => selectedAssetIds.includes(asset.id))
      .map((asset) => ({
        ...asset,
        id: `module-${Date.now()}-${asset.id}`,
      }));

    if (onCreateModuleFromAsset) {
      const selectedAssetId = selectedAssetIds[0];
      if (!selectedAssetId) {
        return;
      }

      onCreateModuleFromAsset(selectedAssetId);
      closeModuleModal();
      return;
    }

    const moduleItem: IMateriSequenceItem = {
      id: `materi-sequence-module-${Date.now()}`,
      type: "Modul",
      title: trimmedTitle,
      description:
        moduleDescription.trim() || buildModuleDescription(trimmedTitle),
      formatLabel: selectedAssets[0]?.kind ?? "PDF",
      assets: selectedAssets,
    };

    setLocalSequenceItems((previousItems) => [...previousItems, moduleItem]);
    closeModuleModal();
  };

  const confirmPairingAndSave = async (remedialId: string) => {
    if (!selectedDiagnosticForPairing || !courseId) return;
    try {
      await createCourseModuleMutation.mutateAsync({
        courseId,
        data: {
          order: nextOrder,
          type: "DIAGNOSTIC_TEST",
          diagnosticTestId: selectedDiagnosticForPairing.id,
          remedialTestId: remedialId,
        },
      });
      showToast.success("Tes diagnostik dan remedial berhasil dipasangkan!");
      setSelectedDiagnosticForPairing(null);
      closeDiagnosticModal();
    } catch (error) {
      showErrorToast(error);
    }
  };

  const selectDiagnosticTest = (option: ILearningAnalyticsDiagnosticOption) => {
    if (isApiMode && courseId) {
      if (usedDiagnosticIds.has(option.id)) {
        return;
      }
      setSelectedDiagnosticForPairing(option);
      return;
    }

    if (onCreateDiagnosticFromOption) {
      onCreateDiagnosticFromOption(option.id);
      closeDiagnosticModal();
      return;
    }

    setLocalSequenceItems((previousItems) => {
      const isAlreadyExist = previousItems.some(
        (item) => item.type === "Tes Diagnostik" && item.title === option.title,
      );

      if (isAlreadyExist) {
        return previousItems;
      }

      const testItem: IMateriSequenceItem = {
        id: `materi-sequence-${option.id}-${Date.now()}`,
        type: "Tes Diagnostik",
        title: option.title,
        description: buildDiagnosticDescription(option.title),
        assets: [],
        questionCount: option.questionCount,
        durationMinutes: option.durationMinutes,
      };

      return [...previousItems, testItem];
    });

    closeDiagnosticModal();
  };

  const openSequenceItemDetail = (itemId: string) => {
    if (onViewSequenceItem) {
      onViewSequenceItem(itemId);
      return;
    }

    if (!isApiMode) {
      return;
    }

    setDetailModuleId(itemId);
    setIsDetailModalOpen(true);
  };

  const saveModuleDeadline = async () => {
    if (!courseId || !resolvedSelectedModule) {
      return;
    }

    try {
      await updateCourseModuleMutation.mutateAsync({
        id: resolvedSelectedModule.id,
        courseId,
        data: {
          deadline: deadlineDraft
            ? new Date(`${deadlineDraft}T00:00:00`).toISOString()
            : null,
        },
      });
      showToast.success("Deadline modul berhasil diperbarui");
      closeDetailModal();
    } catch (error) {
      showErrorToast(error);
    }
  };

  const isModuleSaveDisabled = isApiMode
    ? !selectedAssetId || createCourseModuleMutation.isPending
    : onCreateModuleFromAsset
      ? !selectedAssetId
      : !moduleTitle.trim();

  return (
    <section className="space-y-3">
      <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4 md:p-5">
        <h2 className="text-xl font-bold text-[#1F2937]">
          Susun Urutan Materi & Tes Diagnostik
        </h2>
        <p className="mt-1 text-xs text-[#94A3B8] md:text-sm">
          Setiap modul dapat mencakup PDF, Video, dan E-LKPD. Tes Diagnostik
          dapat memiliki remedial terpasang di dalamnya. Anda dapat memindahkan
          modul naik/turun untuk merubah urutan.
        </p>

        <div className="mt-4 space-y-2.5">
          {courseModulesError ? (
            <article className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-4 text-sm text-[#B91C1C]">
              Gagal memuat urutan modul kelas: {courseModulesError.message}
            </article>
          ) : isApiMode && isCourseModulesLoading ? (
            <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-6 text-center text-sm text-[#94A3B8]">
              Memuat urutan materi kelas...
            </article>
          ) : sequenceItems.length === 0 ? (
            <article className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center text-sm text-[#64748B]">
              Belum ada modul atau tes diagnostik. Tambahkan subject atau tes
              untuk mulai menyusun urutan belajar kelas.
            </article>
          ) : (
            sequenceItems.map((item, index) => (
              <MateriSequenceItemCard
                key={item.id}
                item={item}
                index={index}
                totalItems={sequenceItems.length}
                isMutating={isMutatingCourseModules}
                onMove={moveSequenceItem}
                onView={openSequenceItemDetail}
                onDelete={handleTriggerDelete}
              />
            ))
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsModuleModalOpen(true)}
            disabled={isMutatingCourseModules}
            className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#1F2375] px-4 text-sm font-semibold text-white transition hover:bg-[#171B5C]"
          >
            <PlusIcon className="h-4 w-4" />
            Tambah Modul
          </button>

          <button
            type="button"
            onClick={() => setIsDiagnosticModalOpen(true)}
            disabled={isMutatingCourseModules}
            className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#C4B5FD] bg-[#F5F3FF] px-4 text-sm font-semibold text-[#5B21B6] transition hover:bg-[#EDE9FE]"
          >
            <PlusIcon className="h-4 w-4" />
            Tambah Tes Diagnostik
          </button>
        </div>
      </article>

      {isModuleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4">
          <button
            type="button"
            onClick={closeModuleModal}
            className="absolute inset-0 bg-[#0F172A]/45"
            aria-label="Tutup tambah modul"
          />

          <section className="relative z-10 w-full max-w-[540px] rounded-3xl bg-white p-5 shadow-[0_24px_48px_rgba(15,23,42,0.24)] md:p-6">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-4xl font-bold leading-none text-[#1F2937]">
                {isApiMode ? "Tambah Modul dari Subject" : "Tambah Modul Baru"}
              </h3>
              <button
                type="button"
                onClick={closeModuleModal}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-[#F8FAFC] hover:text-[#64748B]"
                aria-label="Tutup popup"
              >
                <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <path
                    d="M5 5L15 15M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {!isApiMode ? (
                <>
                  <div>
                    <label
                      htmlFor="materi-module-title"
                      className="mb-1.5 block text-sm font-semibold text-[#334155]"
                    >
                      Nama Modul
                    </label>
                    <input
                      id="materi-module-title"
                      type="text"
                      value={moduleTitle}
                      onChange={(event) => setModuleTitle(event.target.value)}
                      placeholder="Contoh: Modul Aljabar"
                      className="h-11 w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 text-sm text-[#334155] outline-none transition placeholder:text-[#9CA3AF] focus:border-lottie-teal/20 focus:ring-2 focus:ring-[#DBEAFE]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="materi-module-description"
                      className="mb-1.5 block text-sm font-semibold text-[#334155]"
                    >
                      Deskripsi
                    </label>
                    <textarea
                      id="materi-module-description"
                      value={moduleDescription}
                      onChange={(event) =>
                        setModuleDescription(event.target.value)
                      }
                      placeholder="Deskripsi modul"
                      rows={3}
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#334155] outline-none transition placeholder:text-[#9CA3AF] focus:border-lottie-teal/20 focus:ring-2 focus:ring-[#DBEAFE]"
                    />
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-[#DBEAFE] bg-[#E0E7FF] px-4 py-3 text-sm text-[#171B5C]">
                  Subject yang tampil di bawah ini diambil dari data materi yang
                  sudah Anda buat. Pilih satu subject untuk dijadikan modul
                  berikutnya di urutan kelas.
                </div>
              )}

              <div>
                <p className="mb-1.5 text-sm font-semibold text-[#334155]">
                  {isApiMode ? "Pilih Subject Materi" : "Pilih Aset Materi"}
                </p>
                <div className="rounded-2xl border border-[#E5E7EB] bg-[#FCFCFD] p-2">
                  {isApiMode && isSubjectsLoading ? (
                    <div className="rounded-xl bg-white px-3 py-8 text-center text-sm text-[#94A3B8]">
                      Memuat subject materi...
                    </div>
                  ) : resolvedAssetOptions.length === 0 ? (
                    <div className="rounded-xl bg-white px-3 py-8 text-center text-sm text-[#94A3B8]">
                      Belum ada subject yang tersedia. Buat subject terlebih
                      dahulu agar bisa ditambahkan ke urutan kelas.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {resolvedAssetOptions.map((asset) => {
                        const isSelected = selectedAssetIds.includes(asset.id);
                        const isAlreadyAdded =
                          isApiMode && usedSubjectIds.has(asset.id);
                        const AssetIcon = getAssetIconComponent(asset.kind);
                        const textClassName = getAssetTextClassName(asset.kind);

                        return (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() => toggleAssetSelection(asset.id)}
                            disabled={isAlreadyAdded}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition",
                              isSelected
                                ? "border-lottie-teal/20 bg-[#E0E7FF]"
                                : "border-transparent bg-transparent hover:bg-[#F8FAFC]",
                              isAlreadyAdded &&
                                "cursor-not-allowed border-[#E5E7EB] bg-[#F8FAFC] opacity-60",
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <AssetIcon
                                className={cn("h-4 w-4", textClassName)}
                              />
                              <span
                                className={cn(
                                  "text-sm font-semibold",
                                  textClassName,
                                )}
                              >
                                {asset.kind}
                              </span>
                              <span className="text-sm font-semibold text-[#334155]">
                                {asset.label}
                              </span>
                            </div>

                            {isAlreadyAdded ? (
                              <span className="rounded-full bg-[#E0E7FF] px-2.5 py-1 text-xs font-semibold text-[#1F2375]">
                                Sudah ditambahkan
                              </span>
                            ) : isSelected ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1F2375] text-white">
                                <svg
                                  viewBox="0 0 20 20"
                                  fill="none"
                                  className="h-3.5 w-3.5"
                                >
                                  <path
                                    d="M5 10.5L8.5 14L15 7.5"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <p className="mt-1.5 text-xs font-semibold text-[#94A3B8]">
                  {isApiMode
                    ? `${availableSubjectCount} subject belum dimasukkan ke kelas`
                    : `${selectedAssetCount} aset dipilih`}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={closeModuleModal}
                className="h-11 rounded-2xl border border-[#E5E7EB] bg-white text-sm font-semibold text-[#64748B] transition hover:bg-[#F8FAFC]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void saveNewModule()}
                disabled={isModuleSaveDisabled}
                className="h-11 rounded-2xl bg-[#1F2375] text-sm font-semibold text-white transition hover:bg-[#171B5C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createCourseModuleMutation.isPending
                  ? "Menyimpan..."
                  : "Simpan Modul"}
              </button>
            </div>
          </section>
        </div>
      )}

      {isDiagnosticModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4">
          <button
            type="button"
            onClick={closeDiagnosticModal}
            className="absolute inset-0 bg-[#0F172A]/45"
            aria-label="Tutup pilih tes"
          />

          <section className="relative z-10 w-full max-w-[670px] rounded-3xl bg-white p-4 shadow-[0_24px_48px_rgba(15,23,42,0.24)] md:p-5">
            <div className="mb-3 flex items-center justify-between gap-4 px-1">
              <h3 className="text-2xl font-bold leading-none text-[#1F2937]">
                Pilih Tes Diagnostik
              </h3>
              <button
                type="button"
                onClick={closeDiagnosticModal}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-[#F8FAFC] hover:text-[#64748B]"
                aria-label="Tutup popup"
              >
                <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <path
                    d="M5 5L15 15M15 5L5 15"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="space-y-2">
              {isApiMode && isDiagnosticTestsLoading ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-8 text-center text-sm text-[#94A3B8]">
                  Memuat tes diagnostik...
                </div>
              ) : resolvedDiagnosticOptions.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-8 text-center text-sm text-[#94A3B8]">
                  Belum ada tes diagnostik yang tersedia.
                </div>
              ) : (
                resolvedDiagnosticOptions.map((option) => {
                  const alreadyAdded = isApiMode
                    ? usedDiagnosticIds.has(option.id)
                    : sequenceItems.some(
                        (item) =>
                          item.type === "Tes Diagnostik" &&
                          item.title === option.title,
                      );

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => void selectDiagnosticTest(option)}
                      disabled={
                        alreadyAdded || createCourseModuleMutation.isPending
                      }
                      className={cn(
                        "flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition",
                        alreadyAdded
                          ? "cursor-not-allowed border-[#E5E7EB] bg-[#F8FAFC] opacity-60"
                          : "border-[#E5E7EB] bg-white hover:border-[#C4B5FD] hover:bg-[#FAF5FF]",
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#7C3AED]">
                          <NotebookIcon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-lg font-bold text-[#1F2937]">
                            {option.title}
                          </p>
                          <p className="text-sm text-[#94A3B8]">
                            {/* error */}
                            {option.totalQuestions} soal ·
                            {option.durationMinutes} menit
                          </p>
                        </div>
                      </div>

                      {alreadyAdded && (
                        <span className="rounded-full bg-[#E0E7FF] px-2.5 py-1 text-xs font-semibold text-[#1F2375]">
                          Sudah ditambahkan
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {isApiMode && diagnosticTotalPages > 1 && (
              <div className="mt-4 border-t border-[#E5E7EB] pt-3">
                <TablePagination
                  currentPage={diagnosticPage}
                  totalPages={diagnosticTotalPages}
                  itemsPerPage={diagnosticItemsPerPage}
                  onPageChange={setDiagnosticPage}
                  onItemsPerPageChange={(items) => {
                    setDiagnosticItemsPerPage(items);
                    setDiagnosticPage(1);
                  }}
                  className="py-0"
                />
              </div>
            )}
          </section>
        </div>
      )}

      {selectedDiagnosticForPairing && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedDiagnosticForPairing(null)}
          title="Pasangkan dengan Tes Remedial"
          size="md"
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E0E7FF] bg-[#E0E7FF] p-4 text-sm text-[#1E40AF]">
              <p className="font-semibold text-xs text-[#1F2375] uppercase tracking-wider">
                Tes Diagnostik Terpilih
              </p>
              <p className="mt-1 font-bold text-base text-[#1E3A8A] leading-snug">
                {selectedDiagnosticForPairing.title}
              </p>
              <p className="mt-1 text-xs text-[#1F2375] font-medium">
                {selectedDiagnosticForPairing.questionCount} Soal ·{" "}
                {selectedDiagnosticForPairing.durationMinutes} Menit
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-[#374151]">
                Pilih Tes Remedial Pasangan{" "}
                <span className="text-[#EF4444]">*</span>
              </label>
              <p className="text-xs text-[#6B7280]">
                Siswa yang tidak mencapai KKM pada tes diagnostik ini akan
                secara otomatis diarahkan untuk mengerjakan kuis remedial
                terpilih.
              </p>

              {isRemedialTestsLoading ? (
                <div className="py-6 text-center text-sm text-[#9CA3AF]">
                  Memuat daftar tes remedial...
                </div>
              ) : apiRemedialOptions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F9FAFB] p-6 text-center">
                  <p className="text-sm text-[#9CA3AF]">
                    Belum ada bank soal tes remedial.
                  </p>
                  <a
                    href="/teacher/dashboard/manage-remedial/create"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-[#1F2375] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#171B5C]"
                  >
                    Buat Tes Remedial Baru
                  </a>
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1 thinnest-scrollbar">
                  {apiRemedialOptions.map((remedial) => (
                    <button
                      key={remedial.id}
                      type="button"
                      onClick={() => void confirmPairingAndSave(remedial.id)}
                      disabled={createCourseModuleMutation.isPending}
                      className="flex w-full items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-left transition hover:border-[#1F2375] hover:bg-[#E0E7FF] group"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#1F2937] group-hover:text-[#1E40AF] truncate">
                          {remedial.title}
                        </p>
                        <p className="text-xs text-[#94A3B8]">
                          {remedial.questionCount} Soal ·{" "}
                          {remedial.durationMinutes} Menit
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#1F2375] ml-3 shrink-0 rounded-lg bg-[#E0E7FF] px-2.5 py-1 transition group-hover:bg-[#1F2375] group-hover:text-white">
                        Pilih & Pasangkan
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="button"
                onClick={() => setSelectedDiagnosticForPairing(null)}
                className="h-11 rounded-2xl border border-[#E5E7EB] bg-white px-5 text-sm font-semibold text-[#64748B] hover:bg-[#F8FAFC] transition"
              >
                Batal
              </button>
            </div>
          </div>
        </Modal>
      )}

      <MateriModuleDetailModal
        isOpen={isDetailModalOpen}
        onClose={closeDetailModal}
        module={resolvedSelectedModule}
        diagnosticTest={selectedDiagnosticTest}
        remedialTest={selectedRemedialTest}
        elkpds={
          resolvedSelectedModule?.subject?.eLKPDTitle
            ? [
                {
                  id: resolvedSelectedModule.subject.id, // Using subject id as a fallback for elkpd id
                  title: resolvedSelectedModule.subject.eLKPDTitle,
                  description: resolvedSelectedModule.subject.eLKPDDescription,
                  fileUrl: resolvedSelectedModule.subject.eLKPDFileUrl || "",
                },
              ]
            : []
        }
        students={students}
        isLoading={isSelectedModuleLoading && !resolvedSelectedModule}
        isDiagnosticLoading={isSelectedDiagnosticTestLoading}
        isRemedialLoading={isSelectedRemedialTestLoading}
        deadlineDraft={deadlineDraft}
        onDeadlineChange={setDeadlineDraft}
        onSaveDeadline={() => void saveModuleDeadline()}
        isSaving={updateCourseModuleMutation.isPending}
        onDelete={() => handleTriggerDelete(detailModuleId)}
        isDeleting={deleteCourseModuleMutation.isPending}
      />

      <Modal
        isOpen={!!moduleToDelete}
        onClose={() => setModuleToDelete(null)}
        title="Hapus Modul"
        size="md"
      >
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
            <p className="text-sm font-semibold text-[#991B1B]">
              Yakin ingin menghapus modul ini?
            </p>
            <p className="mt-1 text-sm text-[#B91C1C]">
              {moduleToDelete?.title} · Seluruh data progres siswa pada modul
              ini akan hilang permanen.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setModuleToDelete(null)}
              className="h-12 flex-1 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-5 text-sm font-semibold text-[#64748B] transition hover:bg-[#F1F5F9]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={deleteSequenceItem}
              disabled={deleteCourseModuleMutation.isPending}
              className="h-12 flex-1 rounded-2xl bg-[#DC2626] px-5 text-sm font-semibold text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleteCourseModuleMutation.isPending
                ? "Menghapus..."
                : "Hapus Modul"}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

export function BaseNilaiTestSection({
  courseId,
  courseSlug,
}: {
  courseId?: string;
  courseSlug?: string;
}) {
  const { data: modules, isPending } = useGsModulesByCourse(courseId ?? "");
  const [expandedModuleId, setExpandedModuleId] = useState<string>("");
  const [activeScoreType, setActiveScoreType] = useState<
    "DIAGNOSTIC" | "REMEDIAL"
  >("DIAGNOSTIC");
  const { mutate: downloadAnalytics, isPending: isDownloading } =
    useDownloadAnalytics();
  const { mutate: downloadModuleAnalytics } = useDownloadModuleAnalytics();
  const [downloadingModuleId, setDownloadingModuleId] = useState<string | null>(
    null,
  );

  const handleExportAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!courseSlug) {
      showToast.error("Slug kelas tidak ditemukan");
      return;
    }

    downloadAnalytics(courseSlug, {
      onSuccess: (data) => {
        saveBase64Download(data);
        showToast.success("Berhasil mendownload berkas analitik!");
      },
      onError: (error: any) => {
        showToast.error(
          `Gagal mendownload analitik: ${error.message || error}`,
        );
      },
    });
  };

  const handleExportModule = (e: React.MouseEvent, moduleId: string) => {
    e.stopPropagation();
    setDownloadingModuleId(moduleId);
    downloadModuleAnalytics(moduleId, {
      onSuccess: (data) => {
        saveBase64Download(data);
        showToast.success("Berhasil mendownload berkas analitik tes!");
        setDownloadingModuleId(null);
      },
      onError: (error: any) => {
        showToast.error(
          `Gagal mendownload analitik tes: ${error.message || error}`,
        );
        setDownloadingModuleId(null);
      },
    });
  };

  const diagnosticModules = useMemo(() => {
    return modules?.filter((m) => m.type === "DIAGNOSTIC_TEST") || [];
  }, [modules]);

  if (isPending) {
    return (
      <section className="space-y-2.5">
        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-6 text-center text-sm text-[#94A3B8]">
          Memuat data modul...
        </article>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {diagnosticModules.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={isDownloading || downloadingModuleId !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-lottie-teal/20 bg-[#E0E7FF] px-3.5 py-2 text-xs font-semibold text-[#1F2375] transition hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleExportAll}
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            {isDownloading ? "Mengunduh..." : "Export Semua Tes"}
          </button>
        </div>
      )}
      {diagnosticModules.length === 0 ? (
        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-6 text-center text-sm text-[#94A3B8]">
          Belum ada Tes Diagnostik di kelas ini.
        </article>
      ) : (
        diagnosticModules.map((m) => {
          const isExpanded = expandedModuleId === m.id;
          return (
            <div
              key={m.id}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0px_4px_16px_rgba(148,163,184,0.08)]"
            >
              <div
                className="flex cursor-pointer items-center justify-between"
                onClick={() => {
                  setExpandedModuleId(isExpanded ? "" : m.id);
                  setActiveScoreType("DIAGNOSTIC"); // default tab
                }}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E0E7FF] text-[#1F2375]">
                    <NotebookIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      {m.diagnosticTest?.testName || "Tes Diagnostik"}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Tes Diagnostik & Remedial
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isDownloading || downloadingModuleId !== null}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-lottie-teal/20 bg-[#E0E7FF] px-3 py-2 text-xs font-semibold text-[#1F2375] transition hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={(e) => handleExportModule(e, m.id)}
                  >
                    <DownloadIcon className="h-3.5 w-3.5" />
                    {downloadingModuleId === m.id
                      ? "Mengunduh..."
                      : "Export Tes"}
                  </button>
                  <div className="text-[#94A3B8] transition-transform duration-200">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={cn("h-5 w-5", isExpanded && "rotate-180")}
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-5 border-t border-[#F1F5F9] pt-5">
                  <div className="flex items-center gap-2 mb-4">
                    <button
                      onClick={() => setActiveScoreType("DIAGNOSTIC")}
                      className={cn(
                        "rounded-lg px-4 py-2 text-xs font-semibold transition",
                        activeScoreType === "DIAGNOSTIC"
                          ? "bg-[#1F2375] text-white"
                          : "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]",
                      )}
                    >
                      Nilai Diagnostik
                    </button>
                    <button
                      onClick={() => setActiveScoreType("REMEDIAL")}
                      className={cn(
                        "rounded-lg px-4 py-2 text-xs font-semibold transition",
                        activeScoreType === "REMEDIAL"
                          ? "bg-[#1F2375] text-white"
                          : "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]",
                      )}
                    >
                      Nilai Remedial
                    </button>
                  </div>

                  <NilaiTestScoreTable moduleId={m.id} type={activeScoreType} />
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}

function NilaiTestScoreTable({
  moduleId,
  type,
}: {
  moduleId: string;
  type: "DIAGNOSTIC" | "REMEDIAL";
}) {
  if (type === "DIAGNOSTIC") {
    return <DiagnosticScoreTable moduleId={moduleId} />;
  }
  return <RemedialScoreTable moduleId={moduleId} />;
}

function DiagnosticScoreTable({ moduleId }: { moduleId: string }) {
  const { data, isPending, error } = useGsDiagnosticScores(moduleId);

  if (isPending)
    return (
      <div className="p-4 text-center text-sm text-[#94A3B8]">
        Memuat nilai diagnostik...
      </div>
    );
  if (error)
    return (
      <div className="p-4 text-center text-sm text-[#EF4444]">
        Gagal memuat nilai diagnostik.
      </div>
    );

  const scores = data?.scores || [];

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
      <table className="w-full min-w-[600px] border-collapse text-sm">
        <thead className="bg-[#F8FAFC]">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              Nama Siswa
            </th>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              NIS
            </th>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              Tanggal Lahir
            </th>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              Jenis Kelamin
            </th>
            <th className="px-4 py-3 text-center font-semibold text-[#64748B]">
              Percobaan
            </th>
            <th className="px-4 py-3 text-right font-semibold text-[#64748B]">
              Nilai Terbaik
            </th>
            <th className="px-4 py-3 text-center font-semibold text-[#64748B]">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {scores.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-6 text-center text-[#94A3B8]">
                Belum ada nilai diagnostik.
              </td>
            </tr>
          ) : (
            scores.map((s, i) => (
              <tr key={i} className="hover:bg-[#F8FAFC]">
                <td className="px-4 py-3 font-medium text-[#0F172A]">
                  {s.fullName}
                </td>
                <td className="px-4 py-3 text-[#64748B]">{s.NIS}</td>
                <td className="px-4 py-3 text-[#64748B]">
                  {formatBirthDate(s.birthDate)}
                </td>
                <td className="px-4 py-3 text-[#64748B]">{s.gender ?? "-"}</td>
                <td className="px-4 py-3 text-center text-[#64748B]">
                  {s.totalAttempts}
                </td>
                <td className="px-4 py-3 text-right font-bold text-[#0F172A]">
                  {s.bestScore ?? "-"}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={cn(
                      "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      s.isPassed
                        ? "bg-[#DCFCE7] text-[#166534]"
                        : "bg-[#FEE2E2] text-[#B91C1C]",
                    )}
                  >
                    {s.isPassed ? "Tuntas" : "Belum Tuntas"}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function RemedialScoreTable({ moduleId }: { moduleId: string }) {
  const { data, isPending, error } = useGsRemedialScores(moduleId);

  if (isPending)
    return (
      <div className="p-4 text-center text-sm text-[#94A3B8]">
        Memuat nilai remedial...
      </div>
    );
  if (error)
    return (
      <div className="p-4 text-center text-sm text-[#EF4444]">
        Gagal memuat nilai remedial.
      </div>
    );

  const scores = data?.scores || [];

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
      <table className="w-full min-w-[600px] border-collapse text-sm">
        <thead className="bg-[#F8FAFC]">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              Nama Siswa
            </th>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              NIS
            </th>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              Tanggal Lahir
            </th>
            <th className="px-4 py-3 text-left font-semibold text-[#64748B]">
              Jenis Kelamin
            </th>
            <th className="px-4 py-3 text-right font-semibold text-[#64748B]">
              Nilai
            </th>
            <th className="px-4 py-3 text-center font-semibold text-[#64748B]">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0] bg-white">
          {scores.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-6 text-center text-[#94A3B8]">
                Belum ada nilai remedial.
              </td>
            </tr>
          ) : (
            scores.map((s, i) => (
              <tr key={i} className="hover:bg-[#F8FAFC]">
                <td className="px-4 py-3 font-medium text-[#0F172A]">
                  {s.fullName}
                </td>
                <td className="px-4 py-3 text-[#64748B]">{s.NIS}</td>
                <td className="px-4 py-3 text-[#64748B]">
                  {formatBirthDate(s.birthDate)}
                </td>
                <td className="px-4 py-3 text-[#64748B]">{s.gender ?? "-"}</td>
                <td className="px-4 py-3 text-right font-bold text-[#0F172A]">
                  {s.score ?? "-"}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={cn(
                      "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                      s.isPassed
                        ? "bg-[#DCFCE7] text-[#166534]"
                        : "bg-[#FEE2E2] text-[#B91C1C]",
                    )}
                  >
                    {s.isPassed ? "Tuntas" : "Belum Tuntas"}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function BaseKelolaELKPDSection({
  elkpdItems,
  buildELKPDScoreHref,
}: IBaseKelolaELKPDSectionProps) {
  const [activeActionItemId, setActiveActionItemId] = useState<string>("");

  useEffect(() => {
    if (elkpdItems.length === 0) {
      setActiveActionItemId("");
      return;
    }

    const hasActiveItem = elkpdItems.some(
      (item) => item.id === activeActionItemId,
    );

    if (!hasActiveItem) {
      setActiveActionItemId("");
    }
  }, [activeActionItemId, elkpdItems]);

  return (
    <section className="space-y-2.5">
      {elkpdItems.length === 0 ? (
        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-6 text-center text-sm text-[#94A3B8]">
          Belum ada E-LKPD di kelas ini.
        </article>
      ) : (
        elkpdItems.map((item) => {
          const isActionMode = item.id === activeActionItemId;

          return (
            <article
              key={item.id}
              className={cn(
                "rounded-2xl border px-4 py-3 transition",
                isActionMode
                  ? "border-[#CBD5E1] bg-[#F8FAFC]"
                  : "border-[#E5E7EB] bg-white",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveActionItemId(item.id)}
                  className="min-w-0 text-left"
                >
                  <p className="truncate text-sm font-semibold text-[#1F2937]">
                    {item.title}
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  {isActionMode ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveActionItemId("")}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#94A3B8] transition hover:bg-[#E2E8F0] hover:text-[#64748B]"
                        aria-label={`Tutup aksi ${item.title}`}
                      >
                        <svg
                          viewBox="0 0 20 20"
                          fill="none"
                          className="h-4 w-4"
                        >
                          <path
                            d="M6 8L10 12L14 8"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#E0E7FF] text-[#1F2375] transition hover:bg-lottie-teal/10"
                        aria-label={`Lihat ${item.title}`}
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626] transition hover:bg-[#FEE2E2]"
                        aria-label={`Hapus ${item.title}`}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      {buildELKPDScoreHref ? (
                        <Link
                          href={buildELKPDScoreHref(item.id)}
                          className="inline-flex h-8 items-center rounded-xl bg-[#1F2375] px-5 text-sm font-semibold text-white transition hover:bg-[#171B5C]"
                        >
                          Nilai
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className="inline-flex h-8 items-center rounded-xl bg-[#1F2375] px-5 text-sm font-semibold text-white transition hover:bg-[#171B5C]"
                        >
                          Nilai
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}

function SectionCard({
  title,
  subtitle,
  icon,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0px_4px_16px_rgba(148,163,184,0.08)]",
        className,
      )}
    >
      <div className="mb-4 flex items-start gap-2">
        {icon && (
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9] text-[#64748B]">
            {icon}
          </span>
        )}

        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#94A3B8]">{subtitle}</p>
          )}
        </div>
      </div>

      {children}
    </section>
  );
}

function ReportScoreChart({ classId }: { classId: string }) {
  const [distributionType, setDistributionType] = useState<
    "diagnostic" | "remedial"
  >("diagnostic");

  const { data: diagnosticDist, isPending: isDiagPending } =
    useDiagnosticTestDistribution(classId);
  const { data: remedialDist, isPending: isRemPending } =
    useRemedialTestDistribution(classId);

  const rawDist =
    distributionType === "diagnostic" ? diagnosticDist : remedialDist;
  const activeDist = rawDist
    ? "buckets" in rawDist
      ? rawDist
      : rawDist.data
    : undefined;
  const isPending =
    distributionType === "diagnostic" ? isDiagPending : isRemPending;

  const scoreBuckets = useMemo(() => {
    if (!activeDist?.buckets) {
      return [
        { label: "0-20", value: 0, color: "#EF4444" },
        { label: "21-40", value: 0, color: "#F97316" },
        { label: "41-60", value: 0, color: "#F59E0B" },
        { label: "61-80", value: 0, color: "#3B82F6" },
        { label: "81-100", value: 0, color: "#10B981" },
      ];
    }
    const colorMap: Record<string, string> = {
      "0-20": "#EF4444",
      "21-40": "#F97316",
      "41-60": "#F59E0B",
      "61-80": "#3B82F6",
      "81-100": "#10B981",
    };
    return activeDist.buckets.map((b) => ({
      label: b.range,
      value: b.count,
      color: colorMap[b.range] || "#64748B",
    }));
  }, [activeDist]);

  const maxCount = useMemo(
    () => Math.max(...scoreBuckets.map((bucket) => bucket.value), 1),
    [scoreBuckets],
  );

  const averageScore = activeDist?.averageScore ?? 0;
  const totalSamples = activeDist?.totalSamples ?? 0;

  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4 md:p-5 shadow-[0px_4px_16px_rgba(148,163,184,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">
            Distribusi Nilai Siswa
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">
            {!isPending && (
              <>
                Rata-rata:{" "}
                <span className="font-semibold text-[#1F2375]">
                  {averageScore.toFixed(1)}
                </span>
                <span className="mx-2 text-[#CBD5E1]">|</span>
                Sampel:{" "}
                <span className="font-semibold text-[#0F172A]">
                  {totalSamples} Sesi
                </span>
              </>
            )}
            {isPending && "Memuat data..."}
          </p>
        </div>

        <select
          value={distributionType}
          onChange={(e) =>
            setDistributionType(e.target.value as "diagnostic" | "remedial")
          }
          className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] shadow-sm outline-none transition focus:border-[#1F2375] focus:ring-1 focus:ring-[#1F2375] cursor-pointer"
        >
          <option value="diagnostic">Tes Diagnostik</option>
          <option value="remedial">Tes Remedial</option>
        </select>
      </div>

      <div className="mt-5 rounded-2xl border border-[#F1F5F9] bg-[#F8FAFC] p-4 md:p-5">
        {isPending ? (
          <div className="flex h-44 items-center justify-center text-sm text-[#64748B] font-medium">
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-[#1F2375]"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Memuat grafik distribusi...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={176}>
            <BarChart
              data={scoreBuckets}
              margin={{ top: 20, right: 10, left: -25, bottom: 0 }}
              barSize={44}
            >
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="#E2E8F0"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#64748B", fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                formatter={(value) => [`${value} Siswa`, "Jumlah"]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #E2E8F0",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {scoreBuckets.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.color}
                    className="transition-all duration-300 hover:opacity-90"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </article>
  );
}

function ReportEmotionChart({
  emotionSegments,
}: {
  emotionSegments: ILearningAnalyticsEmotionSegment[];
}) {
  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4 md:p-5">
      <h3 className="text-sm font-semibold text-[#111827]">
        Distribusi Emosi Siswa
      </h3>

      <div className="mt-4 flex flex-col items-center gap-4 md:flex-row md:items-center md:justify-center md:gap-6">
        <DonutChart
          segments={emotionSegments}
          size={146}
          strokeWidth={24}
          className="gap-3"
        />
      </div>
    </article>
  );
}

function ReportStudentRows({
  students,
  buildStudentDetailHref,
}: {
  students: ILearningAnalyticsStudentListItem[];
  buildStudentDetailHref?: (studentId: string, studentName: string) => string;
}) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
        <h3 className="text-lg font-semibold text-[#111827]">
          Analisis Per Siswa
        </h3>
        <p className="text-xs text-[#94A3B8]">Klik untuk detail individual</p>
      </div>

      <div className="divide-y divide-[#E5E7EB]">
        {students.map((student) => (
          <article key={student.id} className="px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1F2375] text-xs font-bold text-white">
                  {student.fullname.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#111827]">
                    {student.fullname}
                  </p>
                  <p className="text-xs text-[#94A3B8]">NIS: {student.nis}</p>
                </div>
              </div>

              {buildStudentDetailHref ? (
                <Link
                  href={buildStudentDetailHref(student.id, student.fullname)}
                  className="inline-flex h-8 items-center justify-center rounded-xl border border-[#E5E7EB] px-2.5 text-xs font-semibold text-[#64748B] transition hover:bg-[#F8FAFC]"
                >
                  Detail
                </Link>
              ) : (
                <span className="inline-flex h-8 items-center justify-center rounded-xl border border-[#E5E7EB] px-2.5 text-xs font-semibold text-[#94A3B8]">
                  Detail
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ReportWordCloudForum({ classId }: { classId: string }) {
  const { data: wordCloudData, isLoading } = useWordCloudForum(classId, 25);
  const items = wordCloudData?.items || [];

  const { data: discussionsData, isLoading: isLoadingDiscussions } =
    useListDiscussionsByCourse(classId, { limit: 10, sortBy: "latest" });
  const discussions = discussionsData?.discussions || [];

  const getWordCloudClassName = (weight: number) => {
    if (weight >= 0.8)
      return "text-[clamp(1.8rem,4.8vw,3.2rem)] font-extrabold text-[#1F2375]";
    if (weight >= 0.6)
      return "text-[clamp(1.5rem,3.8vw,2.3rem)] font-bold text-[#4F46E5]";
    if (weight >= 0.4)
      return "text-[clamp(1.45rem,3.5vw,2.1rem)] font-bold text-[#38BDF8]";
    if (weight >= 0.2)
      return "text-[clamp(1.15rem,2.6vw,1.8rem)] font-semibold text-[#4BA3DA]";
    return "text-[clamp(1rem,2vw,1.35rem)] font-medium text-[#7A87A0]";
  };

  return (
    <div className="space-y-4">
      <article className="rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-4 py-4 md:px-6">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#1F2375]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  d="M7 18h9a5 5 0 000-10 6.5 6.5 0 00-12.56 2.2A4.5 4.5 0 007 18z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>

            <div>
              <h3 className="text-lg font-bold text-[#1F2937] md:text-[34px] md:leading-[1.1]">
                Word Cloud - Forum Diskusi
              </h3>
              <p className="mt-1 text-sm text-[#6B7280]">
                {isLoading
                  ? "Memuat data word cloud..."
                  : `Kata yang paling sering muncul dari total ${wordCloudData?.totalWords || 0} kata postingan forum kelas ini`}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 md:p-6">
          <div className="relative overflow-hidden rounded-2xl bg-[#E5ECF7] px-4 py-8 md:px-10 md:py-12">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-4 text-center md:gap-x-4 md:gap-y-5">
              {isLoading ? (
                <span className="text-sm text-[#6B7280]">Loading...</span>
              ) : items.length > 0 ? (
                items.map((item) => (
                  <span
                    key={item.word}
                    className={getWordCloudClassName(item.weight)}
                  >
                    {item.word}
                  </span>
                ))
              ) : (
                <span className="text-sm text-[#6B7280]">
                  Belum ada data word cloud
                </span>
              )}
            </div>
          </div>
        </div>
      </article>

      <article className="rounded-2xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-4 py-3.5 md:px-6">
          <h3 className="text-2xl font-bold text-[#1F2937]">
            Postingan Forum ({discussionsData?.pagination.totalItems ?? 0})
          </h3>
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {isLoadingDiscussions ? (
            <div className="p-4 text-center text-sm text-[#6B7280]">
              Memuat postingan forum...
            </div>
          ) : discussions.length > 0 ? (
            discussions.map((post) => {
              const authorName =
                post.author?.student?.fullName ||
                post.author?.teacher?.fullName ||
                post.author?.fullName ||
                "User";
              const authorInitial = authorName.charAt(0).toUpperCase();

              return (
                <article key={post.id} className="px-4 py-3.5 md:px-6">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1F2375] text-xs font-bold text-white">
                      {authorInitial}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <p className="text-base font-semibold text-[#1F2937]">
                          {authorName}
                        </p>
                        <p className="text-sm text-[#94A3B8]">
                          {new Intl.DateTimeFormat("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          }).format(new Date(post.createdAt))}
                        </p>
                      </div>

                      <p className="mt-0.5 text-sm text-[#475569]">
                        {post.content}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="p-4 text-center text-sm text-[#6B7280]">
              Belum ada postingan forum
            </div>
          )}
        </div>
      </article>
    </div>
  );
}

export function TeacherOverviewSection({
  classDetail,
  materials,
}: ITeacherOverviewSectionProps) {
  const activeStudents = Math.max(
    Math.round(classDetail.studentCount * 0.4),
    Math.min(classDetail.studentCount, classDetail.students.length),
  );

  const moduleCount = Math.max(materials.length + 1, 4);

  return (
    <section className="space-y-4">
      <article className="overflow-hidden rounded-2xl bg-linear-to-r from-[#1F2375] to-[#1F2375]/90 px-4 py-4 text-white shadow-[0_16px_32px_rgba(31,35,117,0.1)] md:px-5 md:py-5">
        <p className="text-sm font-medium text-white/75">Dashboard Analitik</p>
        <h2 className="mt-1 text-xl font-bold leading-tight md:text-2xl">
          Mau lihat hasil analisis siswa kelas {classDetail.className}?
        </h2>
        <p className="mt-1.5 text-sm text-white/80">
          Pantau perkembangan nilai, emosi belajar, dan progres seluruh siswa di
          kelas ini sekarang.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href="?view=Laporan"
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2375] transition hover:bg-[#E0E7FF]"
          >
            Analisis Keseluruhan Kelas
          </Link>
          <Link
            href="?view=Siswa"
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-[#171B5C] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF]"
          >
            Analisis Per Siswa
          </Link>
        </div>
      </article>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-center">
          <p className="text-3xl font-extrabold leading-none text-[#1F2375]">
            {activeStudents}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Siswa Aktif</p>
        </article>

        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-center">
          <p className="text-3xl font-extrabold leading-none text-[#16A34A]">
            {moduleCount}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Modul Tersusun</p>
        </article>

        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-center">
          <p className="text-3xl font-extrabold leading-none text-[#4F46E5]">
            {Math.round(classDetail.averageScore)}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Rata-Rata Nilai</p>
        </article>

        <article className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-center">
          <p className="text-3xl font-extrabold leading-none text-[#DC2626]">
            {classDetail.remedialCount}
          </p>
          <p className="mt-1 text-xs text-[#94A3B8]">Butuh Remedial</p>
        </article>
      </div>

      <CompactLogSection courseId={classDetail.id ?? classDetail.slug} />
    </section>
  );
}

function CompactLogSection({ courseId }: { courseId: string }) {
  const [page, setPage] = useState(1);
  const limit = 5;
  const { data, isLoading } = useActivityLogs(courseId, undefined, page, limit);

  const exportMutation = useExportActivityLogs();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = useCallback(
    async (format: "excel" | "csv") => {
      setIsExporting(true);
      try {
        const { base64, contentType, filename } =
          await exportMutation.mutateAsync({
            courseId,
            format,
          });

        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: contentType });

        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);

        showToast.success(
          `Log aktivitas berhasil diunduh (${format.toUpperCase()})`,
        );
      } catch {
        showToast.error("Gagal mengunduh log aktivitas.");
      } finally {
        setIsExporting(false);
      }
    },
    [courseId, exportMutation],
  );

  function getActivityIcon(action: string) {
    const act = action.toLowerCase();
    if (act.includes("video"))
      return <VideoIcon className="h-4 w-4 text-[#64748B]" />;
    if (
      act.includes("diagnostik") ||
      act.includes("remedial") ||
      act.includes("test")
    )
      return <ClipboardIcon className="h-4 w-4 text-[#D97706]" />;
    if (act.includes("forum") || act.includes("diskusi"))
      return <AlertIcon className="h-4 w-4 text-[#4B5563]" />;
    return <NotebookIcon className="h-4 w-4 text-[#4B5563]" />;
  }

  return (
    <article className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
        <h2 className="text-sm font-semibold text-[#111827]">
          Aktivitas Terkini
        </h2>
        <button
          onClick={() => handleExport("csv")}
          disabled={isExporting}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExporting ? (
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-200 border-t-transparent" />
          ) : (
            <DownloadIcon className="h-3.5 w-3.5" />
          )}
          {isExporting ? "Mengunduh..." : "Ekspor CSV"}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-[#F8FAFC]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Waktu
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Siswa
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Aksi
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Materi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] bg-white">
            {isLoading ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-6 text-center text-sm text-[#64748B]"
                >
                  Memuat aktivitas...
                </td>
              </tr>
            ) : !data || data.logs.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-6 text-center text-sm text-[#64748B]"
                >
                  Belum ada aktivitas.
                </td>
              </tr>
            ) : (
              data.logs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-[#F8FAFC]/50 transition-colors"
                >
                  <td className="px-4 py-2.5 whitespace-nowrap text-xs text-[#64748B]">
                    {new Date(log.createdAt).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white border border-[#E5E7EB]">
                        {getActivityIcon(log.action)}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#1E293B]">
                          {log.studentName || log.studentId}
                        </p>
                        {log.nis && (
                          <p className="text-[11px] text-[#94A3B8]">
                            NIS: {log.nis}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs font-medium text-[#1F2375]">
                    {log.action}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[#64748B]">
                    {log.moduleName || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data && data.pagination && data.pagination.totalPages > 1 && (
        <div className="mt-4 flex justify-center">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9] disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                <path
                  fillRule="evenodd"
                  d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <span className="text-xs font-medium text-[#64748B] px-2">
              {page} / {data.pagination.totalPages}
            </span>
            <button
              onClick={() =>
                setPage((p) => Math.min(data.pagination.totalPages, p + 1))
              }
              disabled={page === data.pagination.totalPages}
              className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9] disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export function BaseLaporanSection({
  reportSummaryCards,
  scoreBuckets,
  emotionSegments,
  students,
  classId,
  buildStudentDetailHref,
}: IBaseLaporanSectionProps) {
  const [reportMode, setReportMode] = useState<ReportMode>(
    "Analisis Nilai & Emosi",
  );

  const { data: emotionOverall, isPending } =
    useEmotionDistributionOverall(classId);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-[#111827]">
          Laporan Analisis Data (LAD)
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {reportSummaryCards.map((card) => (
          <article
            key={card.label}
            className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3.5"
          >
            <p
              className={cn(
                "text-3xl font-extrabold leading-none text-[#1F2375]",
                card.valueClassName,
              )}
            >
              {card.value}
            </p>
            <p className="mt-2 text-[11px] font-medium text-[#9CA3AF]">
              {card.label}
            </p>
            {card.hint && (
              <p className="mt-1 text-[11px] text-[#9CA3AF]">{card.hint}</p>
            )}
          </article>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {REPORT_MODES.map((mode) => {
          const isActive = reportMode === mode;

          return (
            <button
              key={mode}
              type="button"
              onClick={() => setReportMode(mode)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition",
                isActive
                  ? "border-[#1F2375] bg-[#E0E7FF] text-[#1F2375]"
                  : "border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8FAFC]",
              )}
            >
              <span>{mode}</span>
            </button>
          );
        })}
      </div>

      {reportMode === "Analisis Nilai & Emosi" ? (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-1">
            <ReportScoreChart classId={classId} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
              {/* <SectionCard
                title="Emosi saat Membaca Materi"
                icon={
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                }
              >
                <LADDonutChart
                  segments={mapDistributionToSegments(
                    emotionOverall?.moduleLearning.distribution,
                  )}
                />
              </SectionCard> */}

              <SectionCard
                title="Emosi Saat Menjawab Remedial"
                icon={
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                }
              >
                <LADDonutChart
                  segments={mapDistributionToSegments(
                    emotionOverall?.remedial.distribution,
                  )}
                />
              </SectionCard>
            </div>
          </div>

          <ReportStudentRows
            students={students}
            buildStudentDetailHref={buildStudentDetailHref}
          />
        </>
      ) : (
        <ReportWordCloudForum classId={classId} />
      )}
    </section>
  );
}
