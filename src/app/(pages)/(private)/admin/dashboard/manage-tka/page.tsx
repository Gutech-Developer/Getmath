import { AnalyticsEventTracker } from "@/components/atoms/analytics/AnalyticsEventTracker";
import TeacherManageTKATemplate from "@/components/templates/pages/dashboard/TeacherManageTKATemplate";

export default function AdminDashboardKelolaTKAPage() {
  return (
    <>
      <AnalyticsEventTracker eventType="MENU_ACCESS_TKA" />
      <TeacherManageTKATemplate role="admin" />
    </>
  );
}
