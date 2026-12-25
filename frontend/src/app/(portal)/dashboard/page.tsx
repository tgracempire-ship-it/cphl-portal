import { backendView } from "@/lib/backend";
import type { DashboardView } from "@cphl/shared/views";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Clapperboard,
  ClipboardCheck,
  GraduationCap,
} from "lucide-react";
import { roleLabel } from "@/lib/rbac";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import {
  CertificateComplianceChart,
  WorkflowBarChart,
} from "@/components/charts/compliance-charts";

export const dynamic = "force-dynamic";

function formatCycleLabel(days: number): string {
  if (days === 42) return "6-week cycle";
  if (days === 90) return "Quarterly";
  if (days === 180) return "6-month cycle";
  if (days === 365) return "Annual";
  return `${days}d cycle`;
}

export default async function DashboardPage() {
  const {
    user,
    coursesSummary,
    certs,
    recentAttempts,
    unitCourseStats,
    events,
    announcements,
    myNotifications,
    pendingRetrainingUsers,
  } = await backendView<DashboardView>("dashboard");

  const validCerts = certs.filter((c) => c.status === "VALID").length;
  const expiringCerts = certs.filter(
    (c) => c.status === "EXPIRING_SOON",
  ).length;
  const expiredCerts = certs.filter((c) => c.status === "EXPIRED").length;
  const expiringOrExpiredList = certs.filter(
    (c) => c.status === "EXPIRED" || c.status === "EXPIRING_SOON",
  );

  const certChartData = [
    { name: "Valid", value: validCerts, color: "#15803d" },
    { name: "Expiring Soon", value: expiringCerts, color: "#b45309" },
    { name: "Expired", value: expiredCerts, color: "#b91c1c" },
  ];

  const firstName = user.fullName
    .replace(/^(Dr\.|Mrs\.|Mr\.|Ms\.|Prof\.)\s+/i, "")
    .split(" ")[0];

  const isSafety = user.unit === "SAFETY";
  const isQms = user.unit === "QMS";
  const isGeneral = user.role === "GENERAL_USER";
  const isAuditor = user.role === "AUDITOR";
  const isStudioManager =
    user.role === "SYSADMIN" ||
    (user.role === "TIER2_LEADER" && (isSafety || isQms));

  const focusTitle = isGeneral
    ? "Your workspace"
    : isAuditor
      ? "Compliance overview"
      : isSafety
        ? "Safety oversight"
        : isQms
          ? "Quality oversight"
          : "Institutional overview";

  const focusDescription = isGeneral
    ? "Complete online video modules, recurring assessments, and track your E-certificate validity."
    : isAuditor
      ? "Inspect staff training marks, certificate renewal chains, and the institutional audit trail."
      : isSafety
        ? "Manage biosafety video modules, exam questions, staff marks, and 6-week recurring certificate renewals."
        : isQms
          ? "Manage quality management courses, assessment questions, staff scores, and compliance renewals."
          : "Coordinate online training programs, video courses, staff marks, and certificate expiry alerts across units.";

  const primaryHref = isGeneral
    ? "/training"
    : isAuditor
      ? "/gradebook"
      : isStudioManager
        ? "/studio"
        : "/gradebook";

  const primaryLabel = isGeneral
    ? "Continue learning"
    : isAuditor
      ? "Inspect marks & expiry"
      : isStudioManager
        ? "Open Training Studio"
        : "View unit marks & expiry";

  const passCount = recentAttempts.filter((a) => a.passed).length;
  const avgScore = recentAttempts.length
    ? Math.round(
        recentAttempts.reduce((acc, a) => acc + a.score, 0) /
          recentAttempts.length,
      )
    : 0;

  return (
    <div className="dashboard-workspace space-y-6">
      <div className="dashboard-heading">
        <div>
          <h1>{focusTitle}</h1>
          <p>
            Welcome, {firstName}. {focusDescription}
          </p>
        </div>
        <Link href={primaryHref} className="dashboard-primary-action">
          {primaryLabel}
          <ArrowRight size={16} />
        </Link>
      </div>

      <div className="workspace-context">
        <Badge variant="primary">{roleLabel(user.role, user.unit)}</Badge>
        <span>{user.title || "Central Public Health Laboratory"}</span>
        <span className="workspace-demo">Demonstration environment</span>
      </div>

      {user.clearanceStatus === "PENDING_RETRAINING" && (
        <div className="retraining-notice" role="status">
          <AlertTriangle size={22} />
          <div>
            <strong>Retraining requires your attention</strong>
            <p>
              A mandatory training certificate has expired. Watch the refresher
              module and pass the online assessment to renew your clearance.
            </p>
          </div>
          <Link href="/training">
            Start retraining <ArrowRight size={16} />
          </Link>
        </div>
      )}

      <div className="workspace-metrics" aria-label="Workspace summary">
        {[
          {
            label: "Online courses",
            value: coursesSummary.length,
            detail: "Video & assessment modules",
            href: "/training",
          },
          {
            label: "Certificate alerts",
            value: expiringCerts + expiredCerts,
            detail: `${expiredCerts} expired · ${expiringCerts} expiring soon`,
            href: isGeneral
              ? "/training?tab=certificates"
              : "/gradebook?tab=expiry",
          },
          {
            label: "Recent avg mark",
            value: recentAttempts.length ? `${avgScore}%` : "—",
            detail: `${passCount}/${recentAttempts.length} recent passes`,
            href: isGeneral ? "/training?tab=attempts" : "/gradebook",
          },
          {
            label: isStudioManager ? "Training Studio" : "Valid certificates",
            value: isStudioManager
              ? coursesSummary.filter(
                  (c) => user.role === "SYSADMIN" || c.unit === user.unit,
                ).length
              : validCerts,
            detail: isStudioManager
              ? "Courses you can edit & upload videos"
              : "Active verified clearances",
            href: isStudioManager ? "/studio" : "/training?tab=certificates",
          },
        ].map((m) => (
          <Link key={m.label} href={m.href}>
            <span>
              {m.label}
              <ArrowRight size={14} />
            </span>
            <strong>{m.value}</strong>
            <small>{m.detail}</small>
          </Link>
        ))}
      </div>

      <div className="dashboard-insights-grid">
        <section className="workspace-panel">
          <div className="panel-heading">
            <div>
              <h2>Certificate compliance</h2>
              <p>Current validity of certificates in your scope</p>
            </div>
            <Link
              href={
                isGeneral
                  ? "/training?tab=certificates"
                  : "/gradebook?tab=expiry"
              }
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <CertificateComplianceChart data={certChartData} />
          <div className="chart-key">
            {certChartData.map((d) => (
              <span key={d.name}>
                <i style={{ background: d.color }} />
                {d.name}
                <strong>{d.value}</strong>
              </span>
            ))}
          </div>
        </section>

        <section className="workspace-panel">
          <div className="panel-heading">
            <div>
              <h2>Courses by unit aspect</h2>
              <p>Safety, Quality (QMS), and Core competency tracks</p>
            </div>
            <Link href={isStudioManager ? "/studio" : "/training"}>
              {isStudioManager ? "Manage courses" : "Browse catalog"}{" "}
              <ArrowRight size={14} />
            </Link>
          </div>
          <WorkflowBarChart data={unitCourseStats} />
        </section>
      </div>

      <div className="dashboard-main-grid">
        <section className="workspace-panel priority-work">
          <div className="panel-heading">
            <div>
              <h2>
                {isGeneral
                  ? "Your assigned & recurring courses"
                  : "Expiring & expired certificates"}
              </h2>
              <p>
                {isGeneral
                  ? "Watch videos online and complete recurring assessments"
                  : "Certificates requiring renewal across your scope"}
              </p>
            </div>
            <Link
              href={isGeneral ? "/training" : "/gradebook?tab=expiry"}
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>

          <div className="priority-work-list">
            {isGeneral ? (
              coursesSummary.slice(0, 4).map((c) => (
                <Link key={c.id} href={`/training/${c.id}`}>
                  <GraduationCap size={18} />
                  <div>
                    <small>
                      {c.code} · {c.unit} · {formatCycleLabel(c.validityDays)}
                    </small>
                    <h3>{c.title}</h3>
                  </div>
                  <Badge
                    variant={statusBadgeVariant(
                      c.latestCertStatus || c.enrollmentStatus || "ACTIVE",
                    )}
                  >
                    {(c.latestCertStatus || c.enrollmentStatus || "OPEN").replace(
                      /_/g,
                      " ",
                    )}
                  </Badge>
                </Link>
              ))
            ) : expiringOrExpiredList.length ? (
              expiringOrExpiredList.slice(0, 4).map((cert) => (
                <Link key={cert.id} href="/gradebook?tab=expiry">
                  <Award size={18} />
                  <div>
                    <small>
                      {cert.courseCode} · {cert.userName} ({cert.userUnit})
                    </small>
                    <h3>
                      {cert.certificateCode} · Exp {formatDate(cert.expiryDate)}
                    </h3>
                  </div>
                  <Badge variant={statusBadgeVariant(cert.status)}>
                    {cert.status.replace(/_/g, " ")}
                  </Badge>
                </Link>
              ))
            ) : (
              <p className="workspace-empty">
                All certificates in your unit scope are currently valid.
              </p>
            )}
          </div>

          <div className="panel-secondary">
            <h3>
              {isStudioManager
                ? "Update videos and assessment questions anytime."
                : "Self-paced online competency & renewal."}
            </h3>
            <p>
              {isStudioManager
                ? "Upload training videos, edit quiz questions, or bulk-import question banks for your unit inside Training Studio."
                : "Complete recurring refreshers online before expiry to keep your laboratory clearance uninterrupted."}
            </p>
            <Link href={isStudioManager ? "/studio" : "/training"}>
              {isStudioManager ? (
                <>
                  <Clapperboard size={15} /> Open Training Studio
                </>
              ) : (
                <>
                  <ClipboardCheck size={15} /> Open My Training
                </>
              )}
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <section className="workspace-panel alerts-panel">
          <div className="panel-heading">
            <div>
              <h2>Expiry &amp; certificate inbox</h2>
              <p>Automated renewal reminders and score updates</p>
            </div>
            <Link href="/notifications">
              {myNotifications.length
                ? `${myNotifications.length} unread`
                : "Open inbox"}
            </Link>
          </div>
          <div className="workspace-alerts">
            {myNotifications.length ? (
              myNotifications.map((n) => (
                <Link key={n.id} href={n.linkUrl || "/notifications"}>
                  <div>
                    <Badge variant={statusBadgeVariant(n.priority)}>
                      {n.priority}
                    </Badge>
                    <span>{n.category.replace(/_/g, " ")}</span>
                  </div>
                  <h3>{n.title}</h3>
                  <p>{n.message}</p>
                </Link>
              ))
            ) : (
              <p className="workspace-empty">
                You’re all caught up. Expiry notifications will appear here.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="workspace-panel">
        <div className="panel-heading">
          <div>
            <h2>Training schedule</h2>
            <p>Upcoming recurring refresher windows and cohorts</p>
          </div>
          <Link href="/calendar">
            Schedule <ArrowRight size={14} />
          </Link>
        </div>
        <div className="schedule-list">
          {events.length ? (
            events.map((ev) => (
              <Link href="/calendar" key={ev.id}>
                <div className="schedule-date">
                  <strong>{new Date(ev.startsAt).getDate()}</strong>
                  <span>
                    {new Date(ev.startsAt).toLocaleDateString("en-GB", {
                      month: "short",
                    })}
                  </span>
                </div>
                <div>
                  <h3>{ev.title}</h3>
                  <p>
                    {ev.eventType.replace(/_/g, " ")} ·{" "}
                    {formatDate(ev.startsAt)}
                  </p>
                </div>
                <ArrowRight size={15} />
              </Link>
            ))
          ) : (
            <p className="workspace-empty">No scheduled sessions to display.</p>
          )}
        </div>
      </section>

      {(user.role === "TIER2_LEADER" ||
        user.role === "SYSADMIN" ||
        isAuditor) &&
        pendingRetrainingUsers.length > 0 && (
          <section className="workspace-panel">
            <div className="panel-heading">
              <div>
                <h2>Competency follow-up</h2>
                <p>Staff flagged for mandatory online retraining</p>
              </div>
              <Badge variant="warning">
                {pendingRetrainingUsers.length} flagged
              </Badge>
            </div>
            <div className="competency-list">
              {pendingRetrainingUsers.map((staff) => (
                <div key={staff.id}>
                  <div className="staff-avatar">
                    {staff.fullName
                      .split(" ")
                      .slice(-2)
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <strong>{staff.fullName}</strong>
                    <p>
                      {staff.email} · {staff.unit}
                    </p>
                  </div>
                  <Badge variant="warning">Pending retraining</Badge>
                </div>
              ))}
            </div>
          </section>
        )}

      <section className="workspace-panel workspace-announcements">
        <div className="panel-heading">
          <div>
            <h2>Training &amp; institutional notices</h2>
            <p>Demonstration announcements</p>
          </div>
          <Link href="/publications">
            Public briefings <ArrowRight size={14} />
          </Link>
        </div>
        <div>
          {announcements.map((a) => (
            <article key={a.id}>
              <time>{formatDate(a.publishedAt)}</time>
              <h3>{a.title}</h3>
              <p>{a.summary}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
