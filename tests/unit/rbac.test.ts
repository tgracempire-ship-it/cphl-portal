import { describe, expect, it } from "vitest";
import {
  assertCanMutate,
  canApproveUnitDocument,
  canAssignToRole,
  canCloseProject,
  canEditUnitDocument,
  canViewUnitDocument,
  type AuthUser,
} from "../../src/lib/rbac";
import { isValidGoogleWorkspaceUrl } from "../../src/lib/utils";
import { computeCertificateStatus } from "../../src/lib/certificates";

const mkUser = (role: AuthUser["role"], unit: AuthUser["unit"] = "GENERAL", id = "u1"): AuthUser => ({
  id,
  email: `${role.toLowerCase()}@cphl.demo`,
  fullName: role,
  title: role,
  role,
  unit,
  clearanceStatus: "CLEARED",
  isActive: true,
});

describe("CPHL RBAC Matrix", () => {
  it("blocks AUDITOR from mutating any resource", () => {
    const auditor = mkUser("AUDITOR");
    expect(() => assertCanMutate(auditor)).toThrow(/read-only/i);
    expect(canEditUnitDocument(auditor, "QMS")).toBe(false);
    expect(canApproveUnitDocument(auditor, "QMS")).toBe(false);
    expect(canCloseProject(auditor, { initiatorId: auditor.id, unit: "QMS" })).toBe(false);
    expect(canViewUnitDocument(auditor, "QMS")).toBe(true);
    expect(canViewUnitDocument(auditor, "SAFETY")).toBe(true);
  });

  it("enforces unit-scoped document access and approvals", () => {
    const qmsMember = mkUser("TIER2_MEMBER", "QMS");
    const qmsLead = mkUser("TIER2_LEADER", "QMS");
    const staff = mkUser("GENERAL_USER", "GENERAL");

    expect(canEditUnitDocument(qmsMember, "QMS")).toBe(true);
    expect(canEditUnitDocument(qmsMember, "SAFETY")).toBe(false);
    expect(canApproveUnitDocument(qmsMember, "QMS")).toBe(false);
    expect(canApproveUnitDocument(qmsLead, "QMS")).toBe(true);
    expect(canApproveUnitDocument(qmsLead, "SAFETY")).toBe(false);
    expect(canViewUnitDocument(staff, "QMS")).toBe(false);
  });

  it("enforces project assignment hierarchy and initiator closure", () => {
    const member = mkUser("TIER2_MEMBER", "QMS", "m1");
    const lead = mkUser("TIER2_LEADER", "QMS", "l1");
    const staff = mkUser("GENERAL_USER", "GENERAL", "s1");

    expect(canAssignToRole(member, "GENERAL_USER")).toBe(true);
    expect(canAssignToRole(member, "TIER2_LEADER")).toBe(false);
    expect(canAssignToRole(lead, "TIER2_MEMBER")).toBe(true);
    expect(canCloseProject(staff, { initiatorId: "l1", unit: "QMS" })).toBe(false);
    expect(canCloseProject(lead, { initiatorId: "l1", unit: "QMS" })).toBe(true);
  });
});

describe("Google Workspace URL validation", () => {
  it("accepts only HTTPS Google Docs/Sheets/Drive links", () => {
    expect(isValidGoogleWorkspaceUrl("https://docs.google.com/spreadsheets/d/abc")).toBe(true);
    expect(isValidGoogleWorkspaceUrl("https://docs.google.com/document/d/xyz")).toBe(true);
    expect(isValidGoogleWorkspaceUrl("http://docs.google.com/document/d/xyz")).toBe(false);
    expect(isValidGoogleWorkspaceUrl("https://evil.example.com/phish")).toBe(false);
  });
});

describe("Certificate lifecycle calculation", () => {
  it("classifies valid, expiring soon, expired, and renewed states", () => {
    const now = Date.now();
    expect(computeCertificateStatus(new Date(now + 90 * 86400000), "VALID")).toBe("VALID");
    expect(computeCertificateStatus(new Date(now + 7 * 86400000), "VALID")).toBe("EXPIRING_SOON");
    expect(computeCertificateStatus(new Date(now - 2 * 86400000), "VALID")).toBe("EXPIRED");
    expect(computeCertificateStatus(new Date(now - 200 * 86400000), "RENEWED")).toBe("RENEWED");
  });
});
