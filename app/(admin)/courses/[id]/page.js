import { Suspense } from "react";
import CourseDetailsView from "@/features/courses/CourseDetailsView";

async function CourseDetailsLoader({ params }) {
  const { id } = await params;
  return <CourseDetailsView courseId={id} />;
}

export default function CourseDetailsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      }
    >
      <CourseDetailsLoader params={params} />
    </Suspense>
  );
}
