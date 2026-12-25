import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isAuditor, isSysAdmin, isTier2 } from "@/lib/rbac";
import { redirect } from "./errors";
export async function load() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const events = await prisma.calendarEvent.findMany({
    orderBy: { startsAt: "asc" },
    include: { createdBy: { select: { fullName: true } } },
  });

  return {
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      eventType: e.eventType,
      unit: e.unit,
      startsAt: e.startsAt.toISOString(),
      location: e.location,
      createdByName: e.createdBy.fullName,
    })),
    canCreate: !isAuditor(user) && (isTier2(user) || isSysAdmin(user)),
  };
}
