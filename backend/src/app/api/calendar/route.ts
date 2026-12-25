import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  isTier2,
  isSysAdmin,
} from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

const createEventSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().max(1000).optional().default(""),
  eventType: z.enum([
    "QMS_AUDIT",
    "SAFETY_DRILL",
    "TRAINING_COHORT",
    "GENERAL",
  ]),
  unit: z.enum(["QMS", "SAFETY", "GENERAL"]).default("GENERAL"),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  location: z.string().max(160).optional().default(""),
});

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");

  const events = await prisma.calendarEvent.findMany({
    where: type && type !== "ALL" ? { eventType: type } : undefined,
    orderBy: { startsAt: "asc" },
    include: { createdBy: { select: { fullName: true, role: true } } },
  });

  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);
    if (!isTier2(user) && !isSysAdmin(user)) {
      throw new AuthorizationError(
        "Only Tier 2 staff or SysAdmin can schedule shared events.",
      );
    }

    const body = await req.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid event payload.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const event = await prisma.calendarEvent.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        eventType: parsed.data.eventType,
        unit: parsed.data.unit,
        startsAt: new Date(parsed.data.startsAt),
        endsAt: new Date(parsed.data.endsAt),
        location: parsed.data.location,
        createdById: user.id,
      },
    });

    await writeAuditLog({
      actor: user,
      action: "CALENDAR_EVENT_CREATED",
      entityType: "CalendarEvent",
      entityId: event.id,
      newState: { title: event.title, eventType: event.eventType },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create event." },
      { status: 500 },
    );
  }
}
