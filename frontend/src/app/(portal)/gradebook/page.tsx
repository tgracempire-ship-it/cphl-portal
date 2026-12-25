import { GradebookClient } from "@/components/portal/gradebook-client";
import type { GradebookView } from "@cphl/shared/views";
import { backendView } from "@/lib/backend";

export const dynamic = "force-dynamic";

export default async function GradebookPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const data = await backendView<GradebookView>("gradebook");
  const { tab } = await searchParams;
  const initialTab = tab === "expiry" ? "expiry" : "marks";
  return <GradebookClient key={initialTab} {...data} initialTab={initialTab} />;
}
