"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface TrainingProps {
  initialTab?: "courses" | "programs" | "certificates";
  programs: Array<{
    id: string;
    code: string;
    name: string;
    description: string;
    requiredCodes: string[];
    enrolledStatus: string | null;
  }>;
  courses: Array<{
    id: string;
    code: string;
    title: string;
    description: string;
    category: string;
    durationMinutes: number;
    validityDays: number;
    hasRefresherTrack: boolean;
    isStandalone: boolean;
    enrollmentStatus: string | null;
    isMandatory: boolean;
    latestCertStatus: string | null;
    latestCertExpiry: string | null;
  }>;
  certificates: Array<{
    id: string;
    certificateCode: string;
    userName: string;
    userEmail: string;
    userUnit: string;
    courseCode: string;
    courseTitle: string;
    issueDate: string;
    expiryDate: string;
    status: string;
    score: number;
    hasPrevious: boolean;
  }>;
  isLeaderOrAdmin: boolean;
  canMutate: boolean;
}

export function TrainingClient({
  initialTab = "courses",
  programs,
  courses,
  certificates,
  isLeaderOrAdmin,
  canMutate,
}: TrainingProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"courses" | "programs" | "certificates">(
    initialTab,
  );
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function handleEnrollProgram(programId: string) {
    setEnrollingId(programId);
    setToast(null);
    const res = await fetch("/api/training/programs/enroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ programId }),
    });
    const data = await res.json();
    setEnrollingId(null);
    if (res.ok) {
      setToast(
        `Enrolled! Compulsory trainings assigned: ${(data.assignedCourses || []).join(", ") || "none"}.`,
      );
      router.refresh();
    } else {
      setToast(data.error || "Could not enroll in program.");
    }
  }

  return (
    <div className="training-workspace space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Training LMS &amp; E-Certificates
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            Program-based compulsory training, watermarked course materials,
            assessments, immutable E-certificate history, and automated expiry
            alerts.
          </p>
        </div>

        {isLeaderOrAdmin && (
          <a
            href="/api/reports/export?kind=certificates"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            <Download className="h-3.5 w-3.5" />
            Export Compliance CSV
          </a>
        )}
      </div>

      {toast && (
        <div className="rounded-md border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-xs font-medium text-foreground">
          {toast}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {[
          { key: "courses", label: `Courses (${courses.length})` },
          { key: "programs", label: `Programs (${programs.length})` },
          {
            key: "certificates",
            label: `E-Certificates (${certificates.length})`,
          },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={tab === t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              tab === t.key
                ? "border-primary text-foreground"
                : "border-transparent text-foreground-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "courses" && (
        <div className="course-catalog">
          {courses.map((c) => (
            <div key={c.id} className="card-surface flex flex-col p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold tracking-wider text-foreground-subtle">
                    {c.code}
                  </span>
                  <Badge variant="neutral">{c.category}</Badge>
                  {c.isMandatory && <Badge variant="warning">Compulsory</Badge>}
                  {c.hasRefresherTrack && (
                    <Badge variant="info">Refresher Track</Badge>
                  )}
                </div>
                {c.latestCertStatus && (
                  <Badge variant={statusBadgeVariant(c.latestCertStatus)}>
                    Cert: {formatStatusLabel(c.latestCertStatus)}
                  </Badge>
                )}
              </div>

              <h2 className="mt-3 text-base font-semibold text-foreground">
                {c.title}
              </h2>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-foreground-muted">
                {c.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-foreground-subtle">
                <span>
                  {c.durationMinutes} min · Valid{" "}
                  {Math.round(c.validityDays / 30)} mo
                  {c.latestCertExpiry &&
                    ` · Exp ${formatDate(c.latestCertExpiry)}`}
                </span>
                <Link
                  href={`/training/${c.id}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {c.latestCertStatus === "EXPIRED" ||
                  c.latestCertStatus === "EXPIRING_SOON"
                    ? "Retrain Now"
                    : "Open Course"}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "programs" && (
        <div className="program-catalog">
          {programs.map((p) => (
            <div key={p.id} className="card-surface flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-secondary">
                  {p.code}
                </span>
                {p.enrolledStatus && (
                  <Badge variant={statusBadgeVariant(p.enrolledStatus)}>
                    {formatStatusLabel(p.enrolledStatus)}
                  </Badge>
                )}
              </div>
              <h2 className="mt-2 text-base font-semibold text-foreground">
                {p.name}
              </h2>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-foreground-muted">
                {p.description}
              </p>
              <div className="mt-4 border-t border-border pt-3 text-xs text-foreground-subtle">
                <strong>Compulsory Courses:</strong>{" "}
                {p.requiredCodes.join(", ") || "None"}
              </div>
              {canMutate && (
                <Button
                  size="sm"
                  variant={p.enrolledStatus ? "outline" : "default"}
                  className="mt-3 w-full"
                  disabled={enrollingId === p.id}
                  onClick={() => handleEnrollProgram(p.id)}
                >
                  {enrollingId === p.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : p.enrolledStatus ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {p.enrolledStatus
                    ? "Re-Sync Requirements"
                    : "Enroll & Assign Trainings"}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "certificates" && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-md border border-border bg-surface-muted/50 px-4 py-3 text-xs text-foreground-muted">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              <strong>Retraining History Guarantee:</strong> Completing
              retraining issues a new linked E-certificate and marks the
              previous certificate <em>Renewed</em> rather than overwriting it,
              preserving full audit continuity. Alerts trigger automatically at{" "}
              <strong>60, 30, 7, and 0 days</strong> before expiry.
            </span>
          </div>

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
                  <th className="px-4 py-3 font-medium">Certificate</th>
                  <th className="px-4 py-3 font-medium">Staff Member</th>
                  <th className="px-4 py-3 font-medium">Course</th>
                  <th className="px-4 py-3 font-medium">Score</th>
                  <th className="px-4 py-3 font-medium">Issued / Expiry</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {certificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
                        <Award className="h-4 w-4 text-secondary shrink-0" />
                        {cert.certificateCode}
                      </div>
                      {cert.hasPrevious && (
                        <div className="pl-6 text-[10px] text-foreground-subtle">
                          Renewed from prior certificate
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-foreground">
                        {cert.userName}
                      </div>
                      <div className="text-foreground-subtle">
                        {cert.userUnit}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-foreground">
                        {cert.courseCode}
                      </div>
                      <div className="text-foreground-subtle line-clamp-1">
                        {cert.courseTitle}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold tabular-nums text-foreground">
                      {cert.score}%
                    </td>
                    <td className="px-4 py-3 text-xs text-foreground-muted tabular-nums">
                      <div>Issued {formatDate(cert.issueDate)}</div>
                      <div className="text-foreground-subtle">
                        Exp {formatDate(cert.expiryDate)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusBadgeVariant(cert.status)}>
                        {formatStatusLabel(cert.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {certificates.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-sm text-foreground-subtle"
                    >
                      No E-certificates issued yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
