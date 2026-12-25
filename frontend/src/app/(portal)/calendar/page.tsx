import { CalendarClient } from "@/components/portal/calendar-client";
import type { ComponentProps } from "react";
import { backendView } from "@/lib/backend";
export const dynamic = "force-dynamic";
export default async function CalendarPage() {
  const data =
    await backendView<ComponentProps<typeof CalendarClient>>("calendar");
  return <CalendarClient {...data} />;
}
