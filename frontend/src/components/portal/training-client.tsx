"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Download,
  Loader2,
  ShieldCheck,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/utils";

interface TrainingProps {
  initialTab?: "courses" | "programs" | "attempts" | "certificates";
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
    unit: string;
    category: string;
    durationMinutes: number;
    validityDays: number;
    hasRefresherTrack: boolean;
    isStandalone: boolean;
    isPublished?: boolean;
    lessonCount?: number;
    videoCount?: number;
    questionCount?: number;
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
    courseUnit?: string;
    issueDate: string;
    expiryDate: string;
    status: string;
    score: number;
    hasPrevious: boolean;
  }>;
  myAttempts?: Array<{
    id: string;
    courseId: string;
    courseCode: string;
    courseTitle: string;
    courseUnit: string;
    score: number;
    passed: boolean;
    isRefresher: boolean;
    createdAt: string;
  }>;
  isLeaderOrAdmin: boolean;
  canManageStudio?: boolean;
  canMutate: boolean;
}

function formatValidityCycle(days: number): string {
  if (days === 42) return "Every 6 weeks (42d)";
  if (days === 90) return "Quarterly (90d)";
  if (days === 180) return "Every 6 months (180d)";
  if (days === 365) return "Annual (365d)";
  if (days === 730) return "Biennial (24 mo)";
  return `Valid ${days} days`;
}

export function TrainingClient({
  initialTab = "courses",
  programs,
  courses,
  certificates,
  myAttempts = [],
  isLeaderOrAdmin,
  canManageStudio = false,
  canMutate,
}: TrainingProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "courses" | "programs" | "attempts" | "certificates"
  >(initialTab);
  const [unitFilter, setUnitFilter] = useState<string>("ALL");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const visibleCourses = courses.filter(
    (c) => unitFilter === "ALL" || c.unit === unitFilter,
  );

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
            Online Training &amp; E-Certificates
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            Self-paced video modules, recurring 6-week and annual competency
            assessments, personal marks history, and automated certificate
            expiry alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageStudio && (
            <Link
              href="/studio"
              className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Clapperboard className="h-3.5 w-3.5" />
              Manage Videos &amp; Questions
            </Link>
          )}
          {isLeaderOrAdmin && (
            <a
              download
              href="/api/reports/export?kind=certificates"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground hover:bg-surface-muted"
            >
              <Download className="h-3.5 w-3.5" />
              Export Compliance CSV
            </a>
          )}
        </div>
      </div>

      {toast && (
        <div className="rounded-md border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-xs font-medium text-foreground">
          {toast}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border">
        {[
          { key: "courses", label: `Courses (${courses.length})` },
          { key: "programs", label: `Programs (${programs.length})` },
          { key: "attempts", label: `My Marks (${myAttempts.length})` },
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
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {["ALL", "SAFETY", "QMS", "GENERAL"].map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unitFilter === u}
                onClick={() => setUnitFilter(u)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  unitFilter === u
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground-muted hover:bg-surface-muted"
                }`}
              >
                {u === "ALL"
                  ? "All Units"
                  : u === "GENERAL"
                    ? "Core / Genomics"
                    : `${u} Aspect`}
              </button>
            ))}
          </div>

          <div className="course-catalog">
            {visibleCourses.map((c) => (
              <div key={c.id} className="card-surface flex flex-col p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold tracking-wider text-foreground-subtle">
                      {c.code}
                    </span>
                    <Badge variant="neutral">{c.unit}</Badge>
                    {c.isMandatory && <Badge variant="warning">Compulsory</Badge>}
                    {c.hasRefresherTrack && (
                      <Badge variant="info">Refresher Track</Badge>
                    )}
                    {c.isPublished === false && (
                      <Badge variant="danger">Draft</Badge>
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

                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-foreground-subtle">
                  <span className="inline-flex items-center gap-1">
                    <Video className="h-3.5 w-3.5 text-secondary" />
                    {c.videoCount ?? 0} video{(c.videoCount ?? 0) === 1 ? "" : "s"} ·{" "}
                    {c.lessonCount ?? 0} module{(c.lessonCount ?? 0) === 1 ? "" : "s"}
                  </span>
                  <span>·</span>
                  <span>
                    {c.questionCount ?? 0} question
                    {(c.questionCount ?? 0) === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-foreground-subtle">
                  <span>
                    {c.durationMinutes} min · {formatValidityCycle(c.validityDays)}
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

      {tab === "attempts" && (
        <div
          className="card-surface overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Personal assessment marks table"
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wider text-foreground-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Course</th>
                <th className="px-4 py-3 font-medium">Unit</th>
                <th className="px-4 py-3 font-medium">Track</th>
                <th className="px-4 py-3 font-medium">Mark</th>
                <th className="px-4 py-3 font-medium">Outcome</th>
                <th className="px-4 py-3 font-medium">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {myAttempts.map((a) => (
                <tr key={a.id} className="hover:bg-surface-muted/40">
                  <td className="px-4 py-3 text-xs">
                    <Link
                      href={`/training/${a.courseId}`}
                      className="font-medium text-foreground hover:text-secondary"
                    >
                      {a.courseCode} · {a.courseTitle}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral">{a.courseUnit}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground-muted">
                    {a.isRefresher ? "Refresher" : "Full"}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold tabular-nums text-foreground">
                    {a.score}%
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={a.passed ? "success" : "danger"}>
                      {a.passed ? "Passed" : "Retake Needed"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground-subtle tabular-nums">
                    {formatDateTime(a.createdAt)}
                  </td>
                </tr>
              ))}
              {myAttempts.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-foreground-subtle"
                  >
                    You have not submitted any online assessments yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
              preserving full audit continuity. Expiry alerts notify learners
              and unit leads automatically.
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
