"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { Select } from "@/components/ui/input";

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  title: string;
  role: string;
  unit: string;
  clearanceStatus: string;
  isActive: boolean;
}

export function AdminClient({
  users,
  canEdit,
  stats,
}: {
  users: AdminUserRow[];
  canEdit: boolean;
  stats: {
    users: number;
    courses: number;
    lessons: number;
    attempts: number;
    certificates: number;
    auditLogs: number;
  };
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);

  async function updateUser(
    userId: string,
    payload: Record<string, string | boolean>,
  ) {
    setNotice(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error || "Update failed.");
      return;
    }
    setNotice(`Updated account for ${data.user.fullName}.`);
    router.refresh();
  }

  return (
    <div className="admin-workspace space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
          System Administration
        </h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Manage staff roles, Safety &amp; QMS training coordinator assignments,
          clearance status, and LMS platform metrics.
        </p>
      </div>

      {/* System Health / Counts */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Users", value: stats.users },
          { label: "Courses", value: stats.courses },
          { label: "Modules", value: stats.lessons },
          { label: "Quiz Attempts", value: stats.attempts },
          { label: "Certificates", value: stats.certificates },
          { label: "Audit Logs", value: stats.auditLogs },
        ].map((s) => (
          <div key={s.label} className="card-surface p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-foreground-subtle">
              {s.label}
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      {notice && (
        <div className="rounded-md border border-secondary/30 bg-secondary/10 px-4 py-2 text-xs text-foreground">
          {notice}
        </div>
      )}

      <div
        className="card-surface overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Data table; scroll horizontally to view all columns"
      >
        <p className="table-scroll-hint">
          Scroll horizontally to view all columns →
        </p>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wider text-foreground-subtle">
            <tr>
              <th className="px-4 py-3 font-medium">Account</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Unit Aspect</th>
              <th className="px-4 py-3 font-medium">Clearance</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-surface-muted/40">
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">
                    {u.fullName}
                  </div>
                  <div className="text-xs text-foreground-subtle">
                    {u.email}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {canEdit ? (
                    <Select
                      aria-label={`Role for ${u.fullName}`}
                      value={u.role}
                      onChange={(e) =>
                        updateUser(u.id, { role: e.target.value })
                      }
                      className="h-8 w-44 text-xs"
                    >
                      <option value="GENERAL_USER">Laboratory Staff</option>
                      <option value="TIER2_MEMBER">Unit Specialist</option>
                      <option value="TIER2_LEADER">Unit Training Lead</option>
                      <option value="SYSADMIN">SysAdmin</option>
                      <option value="AUDITOR">Auditor (Read-Only)</option>
                    </Select>
                  ) : (
                    <Badge variant="neutral">{formatStatusLabel(u.role)}</Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  {canEdit ? (
                    <Select
                      aria-label={`Unit for ${u.fullName}`}
                      value={u.unit}
                      onChange={(e) =>
                        updateUser(u.id, { unit: e.target.value })
                      }
                      className="h-8 w-32 text-xs"
                    >
                      <option value="GENERAL">General</option>
                      <option value="QMS">QMS</option>
                      <option value="SAFETY">Safety</option>
                    </Select>
                  ) : (
                    <Badge variant="neutral">{u.unit}</Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={statusBadgeVariant(u.clearanceStatus)}>
                    {formatStatusLabel(u.clearanceStatus)}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={u.isActive ? "success" : "danger"}>
                    {u.isActive ? "Active" : "Disabled"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
