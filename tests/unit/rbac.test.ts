import { describe, expect, it } from "vitest";
import {
  assertCanMutate,
  canAccessTrainingStudio,
  canManageAdmin,
  canManageUnitTraining,
  canSendUnitReminders,
  canViewAuditLogs,
  canViewGradebook,
  canViewUnitCompliance,
  type AuthUser,
} from "../../shared/src/rbac";
import { computeCertificateStatus } from "../../backend/src/lib/certificates";

const mkUser = (
  role: AuthUser["role"],
  unit: AuthUser["unit"] = "GENERAL",
  id = "u1",
): AuthUser => ({
  id,
  email: `${role.toLowerCase()}@cphl.demo`,
  fullName: role,
  title: role,
  role,
  unit,
  clearanceStatus: "CLEARED",
  isActive: true,
});

describe("CPHL Training & Certification RBAC Matrix", () => {
  it("blocks AUDITOR from mutating any training, reminder, or admin resource while granting read-only oversight", () => {
    const auditor = mkUser("AUDITOR");
    expect(() => assertCanMutate(auditor)).toThrow(/read-only/i);
    expect(canAccessTrainingStudio(auditor)).toBe(false);
    expect(canManageUnitTraining(auditor, "QMS")).toBe(false);
    expect(canManageUnitTraining(auditor, "SAFETY")).toBe(false);
    expect(canSendUnitReminders(auditor, "SAFETY")).toBe(false);
    expect(canViewGradebook(auditor)).toBe(true);
    expect(canViewUnitCompliance(auditor, "QMS")).toBe(true);
    expect(canViewUnitCompliance(auditor, "SAFETY")).toBe(true);
    expect(canViewAuditLogs(auditor)).toBe(true);
  });

  it("isolates QMS and SAFETY Training Studio course, video, and question management to each unit's Lead", () => {
    const qmsLead = mkUser("TIER2_LEADER", "QMS");
    const safetyLead = mkUser("TIER2_LEADER", "SAFETY");
    const sysAdmin = mkUser("SYSADMIN", "GENERAL");

    expect(canAccessTrainingStudio(qmsLead)).toBe(true);
    expect(canManageUnitTraining(qmsLead, "QMS")).toBe(true);
    expect(canManageUnitTraining(qmsLead, "SAFETY")).toBe(false);
    expect(canManageUnitTraining(qmsLead, "GENERAL")).toBe(false);

    expect(canAccessTrainingStudio(safetyLead)).toBe(true);
    expect(canManageUnitTraining(safetyLead, "SAFETY")).toBe(true);
    expect(canManageUnitTraining(safetyLead, "QMS")).toBe(false);

    expect(canManageUnitTraining(sysAdmin, "QMS")).toBe(true);
    expect(canManageUnitTraining(sysAdmin, "SAFETY")).toBe(true);
    expect(canManageUnitTraining(sysAdmin, "GENERAL")).toBe(true);
    expect(canManageAdmin(sysAdmin)).toBe(true);
    expect(canManageAdmin(qmsLead)).toBe(false);
  });

  it("allows unit specialists to inspect their own unit's gradebook without altering exam questions, and restricts General Users to personal records", () => {
    const qmsMember = mkUser("TIER2_MEMBER", "QMS");
    const staff = mkUser("GENERAL_USER", "GENERAL");

    expect(canAccessTrainingStudio(qmsMember)).toBe(false);
    expect(canManageUnitTraining(qmsMember, "QMS")).toBe(false);
    expect(canViewGradebook(qmsMember)).toBe(true);
    expect(canViewUnitCompliance(qmsMember, "QMS")).toBe(true);
    expect(canViewUnitCompliance(qmsMember, "SAFETY")).toBe(false);
    expect(canSendUnitReminders(qmsMember, "QMS")).toBe(false);

    expect(canAccessTrainingStudio(staff)).toBe(false);
    expect(canViewGradebook(staff)).toBe(false);
    expect(canViewUnitCompliance(staff, "QMS")).toBe(false);
    expect(canViewAuditLogs(staff)).toBe(false);
  });
});

describe("Certificate lifecycle calculation", () => {
  it("classifies valid, expiring soon, expired, and renewed states", () => {
    const now = Date.now();
    expect(
      computeCertificateStatus(new Date(now + 90 * 86400000), "VALID"),
    ).toBe("VALID");
    expect(
      computeCertificateStatus(new Date(now + 7 * 86400000), "VALID"),
    ).toBe("EXPIRING_SOON");
    expect(
      computeCertificateStatus(new Date(now - 2 * 86400000), "VALID"),
    ).toBe("EXPIRED");
    expect(
      computeCertificateStatus(new Date(now - 200 * 86400000), "RENEWED"),
    ).toBe("RENEWED");
  });
});
