import { StudioClient } from "@/components/portal/studio-client";
import type { StudioView } from "@cphl/shared/views";
import { backendView } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const data = await backendView<StudioView>("studio");
  const { course } = await searchParams;
  return <StudioClient {...data} initialCourseId={course} />;
}
