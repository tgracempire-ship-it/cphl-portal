export const ROLES = [
  "GENERAL_USER",
  "TIER2_MEMBER",
  "TIER2_LEADER",
  "SYSADMIN",
  "AUDITOR",
] as const;

export type UserRole = (typeof ROLES)[number];

export const UNITS = ["GENERAL", "QMS", "SAFETY"] as const;
export type UserUnit = (typeof UNITS)[number];

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  title: string;
  role: UserRole;
  unit: UserUnit;
  clearanceStatus: string;
  isActive: boolean;
}

export class AuthorizationError extends Error {
  status: number;
  constructor(message = "Forbidden", status = 403) {
    super(message);
    this.status = status;
  }
}

export function isAuditor(user: Pick<AuthUser, "role">): boolean {
  return user.role === "AUDITOR";
}

export function isSysAdmin(user: Pick<AuthUser, "role">): boolean {
  return user.role === "SYSADMIN";
}

export function isTier2(user: Pick<AuthUser, "role">): boolean {
  return user.role === "TIER2_MEMBER" || user.role === "TIER2_LEADER";
}

export function isLeaderOrAdmin(user: Pick<AuthUser, "role">): boolean {
  return user.role === "TIER2_LEADER" || user.role === "SYSADMIN";
}

/** Rejects unauthenticated or read-only AUDITOR accounts on mutating routes. */
export function assertCanMutate(
  user: AuthUser | null,
): asserts user is AuthUser {
  if (!user) throw new AuthorizationError("Authentication required", 401);
  if (isAuditor(user)) {
    throw new AuthorizationError(
      "Auditor accounts have strictly read-only access.",
      403,
    );
  }
}

/**
 * Unit-scoped Training Studio control ("Safety, Quality — each unit manages its own aspect"):
 * - SYSADMIN can author/edit courses, videos, and questions for any unit (QMS, SAFETY, GENERAL).
 * - TIER2_LEADER can author/edit courses, videos, and questions ONLY for their own unit.
 * - TIER2_MEMBER, GENERAL_USER, and AUDITOR cannot modify courses, videos, or exam questions.
 */
export function canManageUnitTraining(
  user: AuthUser,
  courseUnit: string,
): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  return user.role === "TIER2_LEADER" && user.unit === courseUnit;
}

export function canAccessTrainingStudio(user: AuthUser): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  return user.role === "TIER2_LEADER" && user.unit !== "GENERAL";
}

export function canViewGradebook(user: AuthUser): boolean {
  return (
    user.role === "SYSADMIN" ||
    user.role === "AUDITOR" ||
    user.role === "TIER2_LEADER" ||
    user.role === "TIER2_MEMBER"
  );
}

/**
 * Unit-scoped Gradebook & Certificate Expiry visibility:
 * - SYSADMIN and AUDITOR see marks and expiring certificates across all units.
 * - TIER2_LEADER and TIER2_MEMBER see marks and expiring certificates for their unit's courses/staff.
 * - GENERAL_USER only sees their own personal marks and certificates on `/training`.
 */
export function canViewUnitCompliance(
  user: AuthUser,
  targetUnit: string,
): boolean {
  if (user.role === "SYSADMIN" || user.role === "AUDITOR") return true;
  if (user.role === "GENERAL_USER") return false;
  return user.unit === targetUnit;
}

export function canSendUnitReminders(
  user: AuthUser,
  targetUnit: string,
): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  return user.role === "TIER2_LEADER" && user.unit === targetUnit;
}

export function canViewAuditLogs(user: AuthUser): boolean {
  return (
    user.role === "SYSADMIN" ||
    user.role === "AUDITOR" ||
    user.role === "TIER2_LEADER"
  );
}

export function canManageAdmin(user: AuthUser): boolean {
  return user.role === "SYSADMIN";
}

export function roleLabel(role: string, unit?: string): string {
  switch (role) {
    case "SYSADMIN":
      return "System Administrator";
    case "AUDITOR":
      return "Compliance Auditor (Read-Only)";
    case "TIER2_LEADER":
      return unit && unit !== "GENERAL"
        ? `${unit} Training Lead`
        : "Tier 2 Training Lead";
    case "TIER2_MEMBER":
      return unit && unit !== "GENERAL" ? `${unit} Specialist` : "Tier 2 Member";
    default:
      return "Laboratory Staff";
  }
}
