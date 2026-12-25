"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BellRing,
  Download,
  Loader2,
  Search,
} from "lucide-react";
import type { GradebookView } from "@cphl/shared/views";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/utils";

function formatDaysCountdown(expiry: Date | string): string {
  const days = Math.ceil(
    (new Date(expiry).getTime() - Date.now()) / 86_400_000,
  );
  if (days < 0) return `Expired ${Math.abs(days)}d ago`;
  if (days === 0) return "Expires today";
  return `${days}d remaining`;
}

export function GradebookClient({
  scopeLabel,
  canRemind,
  attempts,
  certificates,
  initialTab = "marks",
}: GradebookView & { initialTab?: "marks" | "expiry" }) {
  const router = useRouter();
  const [tab, setTab] = useState<"marks" | "expiry">(initialTab);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const avgScore = attempts.length
    ? Math.round(
        attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length,
      )
    : 0;
  const passRate = attempts.length
    ? Math.round(
        (attempts.filter((a) => a.passed).length / attempts.length) * 100,
      )
    : 0;
  const activeCerts = certificates.filter((c) => c.status !== "RENEWED");
  const expiringOrExpiredCount = activeCerts.filter(
    (c) => c.status === "EXPIRED" || c.status === "EXPIRING_SOON",
  ).length;

  const qLower = query.trim().toLowerCase();
  const filteredAttempts = attempts.filter((a) => {
    if (
      qLower &&
      !a.userName.toLowerCase().includes(qLower) &&
      !a.userEmail.toLowerCase().includes(qLower) &&
      !a.courseCode.toLowerCase().includes(qLower) &&
      !a.courseTitle.toLowerCase().includes(qLower)
    ) {
      return false;
    }
    return true;
  });

  const filteredCerts = certificates.filter((c) => {
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (
      qLower &&
      !c.userName.toLowerCase().includes(qLower) &&
      !c.userEmail.toLowerCase().includes(qLower) &&
      !c.courseCode.toLowerCase().includes(qLower) &&
      !c.certificateCode.toLowerCase().includes(qLower)
    ) {
      return false;
    }
    return true;
  });

  async function handleSendReminder(certId: string) {
    setRemindingId(certId);
    setToast(null);
    const res = await fetch(`/api/training/certificates/${certId}/remind`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    setRemindingId(null);
    if (!res.ok) {
      setToast(data.error || "Could not send reminder.");
      return;
    }
    setToast(
      `Dispatched retraining notification to ${data.recipient} for ${data.courseCode}.`,
    );
    router.refresh();
  }

  return (
    <div className="gradebook-workspace space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="primary">{scopeLabel}</Badge>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-foreground">
            Staff Marks &amp; Certificate Expiry Tracker
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            Monitor assessment scores across staff attempts, inspect expiring or
            expired certificates, and trigger online retraining reminders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            download
            href="/api/reports/export?kind=marks"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            <Download className="h-3.5 w-3.5" />
            Export Marks CSV
          </a>
          <a
            download
            href="/api/reports/export?kind=certificates"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export Expiry CSV
          </a>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Recorded Attempts", value: attempts.length },
          { label: "Average Mark", value: attempts.length ? `${avgScore}%` : "—" },
          { label: "Pass Rate", value: attempts.length ? `${passRate}%` : "—" },
          { label: "Expiring / Expired", value: expiringOrExpiredCount },
        ].map((k) => (
          <div key={k.label} className="card-surface p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-foreground-subtle">
              {k.label}
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {toast && (
        <div className="rounded-md border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-xs font-medium text-foreground">
          {toast}
        </div>
      )}

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-2">
        <div className="flex gap-1">
          <button
            type="button"
            aria-pressed={tab === "marks"}
            onClick={() => setTab("marks")}
            className={`px-4 py-2 text-sm font-medium border-b-2 cursor-pointer ${
              tab === "marks"
                ? "border-primary text-foreground"
                : "border-transparent text-foreground-muted hover:text-foreground"
            }`}
          >
            Staff Marks ({attempts.length})
          </button>
          <button
            type="button"
            aria-pressed={tab === "expiry"}
            onClick={() => setTab("expiry")}
            className={`px-4 py-2 text-sm font-medium border-b-2 cursor-pointer ${
              tab === "expiry"
                ? "border-primary text-foreground"
                : "border-transparent text-foreground-muted hover:text-foreground"
            }`}
          >
            Certificate Expiry ({certificates.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === "expiry" && (
            <Select
              aria-label="Filter certificates by expiry status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 w-44 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="EXPIRED">Expired</option>
              <option value="EXPIRING_SOON">Expiring Soon</option>
              <option value="VALID">Valid</option>
              <option value="RENEWED">Historical Renewed</option>
            </Select>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-foreground-subtle" />
            <Input
              aria-label="Filter by staff member or course"
              placeholder="Filter staff or course…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-56 pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      {tab === "marks" ? (
        <div
          className="card-surface overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Staff assessment marks table"
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wider text-foreground-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Staff Member</th>
                <th className="px-4 py-3 font-medium">Course</th>
                <th className="px-4 py-3 font-medium">Aspect</th>
                <th className="px-4 py-3 font-medium">Mark</th>
                <th className="px-4 py-3 font-medium">Outcome</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAttempts.map((a) => (
                <tr key={a.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-foreground">
                      {a.userName}
                    </div>
                    <div className="text-foreground-subtle">
                      {a.userEmail} · {a.userUnit}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-foreground">
                      {a.courseCode}
                    </div>
                    <div className="text-foreground-subtle line-clamp-1">
                      {a.courseTitle}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral">{a.courseUnit}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold tabular-nums text-foreground">
                    {a.score}%
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={a.passed ? "success" : "danger"}>
                      {a.passed ? "Passed" : "Failed"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground-subtle tabular-nums">
                    {formatDateTime(a.createdAt)}
                  </td>
                </tr>
              ))}
              {filteredAttempts.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-foreground-subtle"
                  >
                    No assessment attempts match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className="card-surface overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Certificate expiry tracking table"
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wider text-foreground-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Certificate</th>
                <th className="px-4 py-3 font-medium">Staff Member</th>
                <th className="px-4 py-3 font-medium">Course &amp; Cycle</th>
                <th className="px-4 py-3 font-medium">Mark</th>
                <th className="px-4 py-3 font-medium">Expiry Window</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {canRemind && (
                  <th className="px-4 py-3 font-medium">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCerts.map((c) => (
                <tr key={c.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                      <Award className="h-3.5 w-3.5 shrink-0 text-secondary" />
                      {c.certificateCode}
                    </div>
                    {c.hasPrevious && (
                      <div className="pl-5 text-[10px] text-foreground-subtle">
                        Linked renewal chain
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-foreground">
                      {c.userName}
                    </div>
                    <div className="text-foreground-subtle">
                      {c.userUnit} · {formatStatusLabel(c.clearanceStatus)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-foreground">
                      {c.courseCode} ({c.courseUnit})
                    </div>
                    <div className="text-foreground-subtle">
                      {c.validityDays === 42
                        ? "6-week recurring cycle"
                        : `${c.validityDays}d validity`}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold tabular-nums text-foreground">
                    {c.score}%
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums">
                    <div className="font-medium text-foreground">
                      {formatDaysCountdown(c.expiryDate)}
                    </div>
                    <div className="text-foreground-subtle">
                      Exp {formatDate(c.expiryDate)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusBadgeVariant(c.status)}>
                      {formatStatusLabel(c.status)}
                    </Badge>
                  </td>
                  {canRemind && (
                    <td className="px-4 py-3">
                      {c.status !== "RENEWED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={remindingId === c.id}
                          onClick={() => handleSendReminder(c.id)}
                        >
                          {remindingId === c.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <BellRing className="h-3.5 w-3.5" />
                          )}
                          Notify
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {filteredCerts.length === 0 && (
                <tr>
                  <td
                    colSpan={canRemind ? 7 : 6}
                    className="px-4 py-10 text-center text-sm text-foreground-subtle"
                  >
                    No certificates match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
