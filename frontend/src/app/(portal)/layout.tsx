import { backendView } from "@/lib/backend";
import type { ShellView } from "@cphl/shared/views";
import { PortalShell } from "@/components/portal/portal-shell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, unreadCount } = await backendView<ShellView>("shell");

  return (
    <PortalShell user={user} unreadCount={unreadCount}>
      {children}
    </PortalShell>
  );
}
