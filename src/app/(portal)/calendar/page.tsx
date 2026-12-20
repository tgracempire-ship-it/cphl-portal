import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAuditor, isSysAdmin, isTier2 } from "@/lib/rbac";
import { CalendarClient } from "@/components/portal/calendar-client";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const events = await prisma.calendarEvent.findMany({
    orderBy: { startsAt: "asc" },
    include: { createdBy: { select: { fullName: true } } },
  });

  return (
    <CalendarClient
      events={events.map((e) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        eventType: e.eventType,
        unit: e.unit,
        startsAt: e.startsAt.toISOString(),
        location: e.location,
        createdByName: e.createdBy.fullName,
      }))}
      canCreate={!isAuditor(user) && (isTier2(user) || isSysAdmin(user))}
    />
  );
}
