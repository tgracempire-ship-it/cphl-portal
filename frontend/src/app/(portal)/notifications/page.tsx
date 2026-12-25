import { NotificationsClient } from "@/components/portal/notifications-client";
import type { ComponentProps } from "react";
import { backendView } from "@/lib/backend";
export const dynamic = "force-dynamic";
export default async function NotificationsPage() {
  const data =
    await backendView<ComponentProps<typeof NotificationsClient>>(
      "notifications",
    );
  return <NotificationsClient {...data} />;
}
