import TkaStudentAnalysisContent from "@/components/organisms/tka/TkaStudentAnalysisContent";

export default function TkaStudentAnalysisTemplate({
  testId,
  attemptId,
  role = "teacher",
}: {
  testId: string;
  attemptId: string;
  role?: "admin" | "teacher";
}) {
  return (
    <TkaStudentAnalysisContent
      testId={testId}
      attemptId={attemptId}
      role={role}
    />
  );
}
