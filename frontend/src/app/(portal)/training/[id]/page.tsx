import { CourseViewerClient } from "@/components/portal/course-viewer-client";
import type { ComponentProps } from "react";
import { backendView } from "@/lib/backend";
export const dynamic = "force-dynamic";
export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const data = await backendView<ComponentProps<typeof CourseViewerClient>>(
    "course",
    { id: (await params).id },
  );
  return <CourseViewerClient {...data} />;
}
