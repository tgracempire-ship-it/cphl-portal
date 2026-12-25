import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  assertCanMutate,
  AuthorizationError,
  canSendUnitReminders,
} from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    assertCanMutate(user);

    const { id } = await params;
    const cert = await prisma.certificate.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, email: true, unit: true } },
        course: { select: { id: true, code: true, title: true, unit: true } },
      },
    });

    if (!cert) {
      return NextResponse.json(
        { error: "Certificate not found." },
        { status: 404 },
      );
    }

    const permitted =
      canSendUnitReminders(user, cert.course.unit) ||
      canSendUnitReminders(user, cert.user.unit);
    if (!permitted) {
      throw new AuthorizationError(
        "You do not have permission to send retraining reminders for this certificate.",
      );
    }

    const daysRemaining = Math.ceil(
      (cert.expiryDate.getTime() - Date.now()) / 86_400_000,
    );
    const threshold =
      daysRemaining <= 0
        ? 0
        : daysRemaining <= 7
          ? 7
          : daysRemaining <= 14
            ? 14
            : daysRemaining <= 30
              ? 30
              : 60;

    await prisma.$transaction(async (tx) => {
      await tx.notification.create({
        data: {
          userId: cert.userId,
          title:
            daysRemaining <= 0
              ? `Expired Certificate Action Required: ${cert.course.code}`
              : `Upcoming Certificate Expiry (${daysRemaining}d): ${cert.course.code}`,
          message:
            daysRemaining <= 0
              ? `Your certificate ${cert.certificateCode} for "${cert.course.title}" has expired. Complete online retraining to renew your clearance.`
              : `Your certificate ${cert.certificateCode} for "${cert.course.title}" expires in ${daysRemaining} day(s). Complete your recurring refresher online.`,
          priority: daysRemaining <= 7 ? "URGENT" : "HIGH",
          category: "CERTIFICATE",
          linkUrl: `/training/${cert.courseId}`,
        },
      });

      await tx.alertLog.upsert({
        where: {
          certificateId_thresholdDays: {
            certificateId: cert.id,
            thresholdDays: threshold,
          },
        },
        update: { sentAt: new Date() },
        create: {
          certificateId: cert.id,
          thresholdDays: threshold,
          channel: "IN_APP",
        },
      });

      if (daysRemaining <= 0) {
        await tx.user.update({
          where: { id: cert.userId },
          data: { clearanceStatus: "PENDING_RETRAINING" },
        });
      }
    }, { maxWait: 15_000, timeout: 30_000 });

    await writeAuditLog({
      actor: user,
      action: "EXPIRY_REMINDER_SENT",
      entityType: "Certificate",
      entityId: cert.id,
      newState: {
        recipientEmail: cert.user.email,
        courseCode: cert.course.code,
        daysRemaining,
      },
    });

    return NextResponse.json({
      ok: true,
      recipient: cert.user.fullName,
      courseCode: cert.course.code,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[remind POST]", err);
    return NextResponse.json(
      { error: "Failed to dispatch retraining reminder." },
      { status: 500 },
    );
  }
}
