import { AnalyticsEventTracker } from "@/components/atoms/analytics/AnalyticsEventTracker";
import ClassDiagnosisContentPageTemplate from "@/components/templates/pages/classroom/ClassDiagnosisContentPageTemplate";

type PageParams = {
  slug: string;
  id: string;
  remediaId: string;
};

type PageProps = {
  params: Promise<PageParams>;
};

export default async function Page({ params }: PageProps) {
  const { slug, id, remediaId } = await params;

  return (
    <>
      <AnalyticsEventTracker eventType="MENU_ACCESS_REMEDIAL" />
      <ClassDiagnosisContentPageTemplate
        slug={slug}
        contentId={id}
        remediaId={remediaId}
      />
    </>
  );
}
