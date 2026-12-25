import crypto from "crypto";
import { prisma } from "./db";

export const ALERT_THRESHOLDS = [60, 30, 7, 0] as const;

export type ComputedCertStatus =
  "VALID" | "EXPIRING_SOON" | "EXPIRED" | "RENEWED";

export function computeCertificateStatus(
  expiryDate: Date,
  currentStatus: string,
): ComputedCertStatus {
  if (currentStatus === "RENEWED") return "RENEWED";
  const msRemaining = expiryDate.getTime() - Date.now();
  const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));
  if (daysRemaining <= 0) return "EXPIRED";
  if (daysRemaining <= 30) return "EXPIRING_SOON";
  return "VALID";
}

export function daysUntilExpiry(expiryDate: Date): number {
  return Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export function generateCertificateCode(courseCode: string): string {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `CPHL-${courseCode
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 6)
    .toUpperCase()}-${year}-${rand}`;
}

/**
 * Evaluates certificate expiry statuses, records idempotent alert logs
 * at 60/30/7/0 days, notifies learners, escalates <=7 days / expired
 * certificates to Tier 2 Leaders, and marks BSL-3 clearance as
 * PENDING_RETRAINING when a mandatory BSL-3 certificate expires.
 */
export async function syncCertificateAlerts(): Promise<{
  updated: number;
  alertsCreated: number;
}> {
  const certs = await prisma.certificate.findMany({
    where: { status: { not: "RENEWED" } },
    include: {
      user: true,
      course: { include: { programLinks: { include: { program: true } } } },
      alerts: true,
    },
  });

  let updated = 0;
  let alertsCreated = 0;

  const leaders = await prisma.user.findMany({
    where: { role: "TIER2_LEADER", isActive: true },
  });

  for (const cert of certs) {
    const nextStatus = computeCertificateStatus(cert.expiryDate, cert.status);
    if (nextStatus !== cert.status) {
      await prisma.certificate.update({
        where: { id: cert.id },
        data: { status: nextStatus },
      });
      updated += 1;
    }

    const daysLeft = daysUntilExpiry(cert.expiryDate);
    const sentSet = new Set(cert.alerts.map((a) => a.thresholdDays));

    for (const threshold of ALERT_THRESHOLDS) {
      const triggered = threshold === 0 ? daysLeft <= 0 : daysLeft <= threshold;
      if (!triggered || sentSet.has(threshold)) continue;

      await prisma.alertLog.create({
        data: {
          certificateId: cert.id,
          thresholdDays: threshold,
          channel: "IN_APP",
        },
      });
      alertsCreated += 1;

      const label =
        threshold === 0
          ? "expired today or earlier"
          : `expires in ${Math.max(daysLeft, 0)} day(s)`;

      await prisma.notification.create({
        data: {
          userId: cert.userId,
          title:
            threshold === 0
              ? `Certificate Expired: ${cert.course.title}`
              : `Retraining Reminder: ${cert.course.title}`,
          message: `Your E-certificate (${cert.certificateCode}) ${label}. Complete retraining to maintain compliance.`,
          priority: threshold <= 7 ? "URGENT" : "HIGH",
          category: "CERTIFICATE",
          linkUrl: `/training/${cert.courseId}`,
        },
      });

      // Escalate at 7 days or expiry to Tier 2 Leader(s)
      if (threshold <= 7) {
        const relevantLeaders = leaders.filter(
          (l) =>
            l.unit === cert.user.unit ||
            cert.course.category === "BSL3" ||
            cert.course.category === "SAFETY",
        );
        for (const leader of relevantLeaders) {
          await prisma.notification.create({
            data: {
              userId: leader.id,
              title: `Escalation: ${cert.user.fullName} — ${cert.course.code}`,
              message: `${cert.user.fullName}'s certificate for "${cert.course.title}" ${label}.`,
              priority: "URGENT",
              category: "CERTIFICATE",
              linkUrl: `/training?tab=compliance`,
            },
          });
        }
      }
    }

    // Automatic BSL-3 clearance flag on expiry
    const isBsl3Mandatory = cert.course.programLinks.some(
      (pl) => pl.isCompulsory && pl.program.code === "BSL-3",
    );
    if (
      isBsl3Mandatory &&
      nextStatus === "EXPIRED" &&
      cert.user.clearanceStatus !== "PENDING_RETRAINING"
    ) {
      await prisma.user.update({
        where: { id: cert.userId },
        data: { clearanceStatus: "PENDING_RETRAINING" },
      });
    }
  }

  return { updated, alertsCreated };
}
