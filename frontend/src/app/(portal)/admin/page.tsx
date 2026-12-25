import { AdminClient } from "@/components/portal/admin-client";
import type { ComponentProps } from "react";
import { backendView } from "@/lib/backend";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const data = await backendView<ComponentProps<typeof AdminClient>>("admin");
  return <AdminClient {...data} />;
}
