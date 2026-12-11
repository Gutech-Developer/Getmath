import { AnalyticsEventTracker } from "@/components/atoms/analytics/AnalyticsEventTracker";
import TeacherManageTKATemplate from "@/components/templates/pages/dashboard/TeacherManageTKATemplate";

export default function TeacherDashboardKelolaTKAPage() {
  return (
    <>
      <AnalyticsEventTracker eventType="MENU_ACCESS_TKA" />
      <TeacherManageTKATemplate />
    </>
  );
}
