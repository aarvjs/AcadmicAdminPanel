import { Suspense } from "react";
import StudentDetailsView from "@/features/students/StudentDetailsView";

async function StudentDetailsLoader({ params }) {
  const { id } = await params;
  return <StudentDetailsView studentId={id} />;
}

export default function StudentDetailsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      }
    >
      <StudentDetailsLoader params={params} />
    </Suspense>
  );
}
