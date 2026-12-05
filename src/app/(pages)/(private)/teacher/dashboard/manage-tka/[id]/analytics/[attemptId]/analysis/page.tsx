import TkaStudentAnalysisTemplate from "@/components/templates/pages/tka/TkaStudentAnalysisTemplate";

export default async function TeacherTKAStudentAnalysisPage({
  params,
}: {
  params: Promise<{ id: string; attemptId: string }>;
}) {
  const { id, attemptId } = await params;
  return <TkaStudentAnalysisTemplate testId={id} attemptId={attemptId} />;
}
