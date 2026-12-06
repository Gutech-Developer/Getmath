import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MainLayout from "@/components/templates/layouts/MainLayout";
import { PlatformVisitTracker } from "@/components/atoms/analytics/AnalyticsEventTracker";
import { SidebarProvider } from "@/providers/SidebarProvider";
import {
  decodeGsJWTServer,
  getDashboardPathServer,
} from "@/libs/gs-jwt.server";

export default async function ExamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("gs_access_token")?.value;
  const payload = token ? decodeGsJWTServer(token) : null;

  if (!payload || payload.role !== "STUDENT") {
    redirect(payload ? getDashboardPathServer(payload.role) : "/login");
  }

  return (
    <SidebarProvider>
      <MainLayout>{children}</MainLayout>
      <PlatformVisitTracker />
    </SidebarProvider>
  );
}
