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
export function assertCanMutate(user: AuthUser | null): asserts user is AuthUser {
  if (!user) throw new AuthorizationError("Authentication required", 401);
  if (isAuditor(user)) {
    throw new AuthorizationError(
      "Auditor accounts have strictly read-only access.",
      403
    );
  }
}

export function canViewUnitDocument(
  user: AuthUser,
  docUnit: string
): boolean {
  if (user.role === "SYSADMIN" || user.role === "AUDITOR") return true;
  if (user.role === "GENERAL_USER") return docUnit === "GENERAL";
  if (user.role === "TIER2_LEADER") return true; // summary/read across units
  return user.unit === docUnit || docUnit === "GENERAL";
}

export function canEditUnitDocument(
  user: AuthUser,
  docUnit: string
): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  if (user.role === "GENERAL_USER") return false;
  return user.unit === docUnit;
}

export function canApproveUnitDocument(
  user: AuthUser,
  docUnit: string
): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  return user.role === "TIER2_LEADER" && user.unit === docUnit;
}

export function canCreateProject(user: AuthUser): boolean {
  if (isAuditor(user)) return false;
  return (
    user.role === "TIER2_MEMBER" ||
    user.role === "TIER2_LEADER" ||
    user.role === "SYSADMIN"
  );
}

export function canAssignToRole(actor: AuthUser, targetRole: string): boolean {
  if (isAuditor(actor)) return false;
  if (actor.role === "SYSADMIN") return true;
  if (actor.role === "TIER2_LEADER") {
    return targetRole === "TIER2_MEMBER" || targetRole === "GENERAL_USER";
  }
  if (actor.role === "TIER2_MEMBER") {
    return targetRole === "GENERAL_USER";
  }
  return false;
}

export function canCloseProject(
  user: AuthUser,
  project: { initiatorId: string; unit: string }
): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  if (project.initiatorId === user.id) return true;
  return user.role === "TIER2_LEADER" && user.unit === project.unit;
}

export function canManageSafety(user: AuthUser): boolean {
  if (isAuditor(user)) return false;
  if (user.role === "SYSADMIN") return true;
  return (
    (user.role === "TIER2_MEMBER" || user.role === "TIER2_LEADER") &&
    user.unit === "SAFETY"
  );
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
      return unit && unit !== "GENERAL" ? `${unit} Lead` : "Tier 2 Leader";
    case "TIER2_MEMBER":
      return unit && unit !== "GENERAL" ? `${unit} Member` : "Tier 2 Member";
    default:
      return "General User";
  }
}
