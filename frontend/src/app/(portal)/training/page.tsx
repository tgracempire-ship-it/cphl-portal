import { TrainingClient } from "@/components/portal/training-client";
import type { ComponentProps } from "react";
import { backendView } from "@/lib/backend";
export const dynamic = "force-dynamic";
export default async function TrainingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const data = await backendView<ComponentProps<typeof TrainingClient>>(
    "training",
    { tab: (await searchParams).tab },
  );
  return <TrainingClient key={data.initialTab} {...data} />;
}
