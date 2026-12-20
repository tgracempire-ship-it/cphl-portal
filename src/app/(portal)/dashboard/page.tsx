import { redirect } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  FileText,
  FolderKanban,
  ShieldAlert,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canViewUnitDocument, roleLabel } from "@/lib/rbac";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import {
  CertificateComplianceChart,
  WorkflowBarChart,
} from "@/components/charts/compliance-charts";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [
    allDocs,
    projects,
    certs,
    incidents,
    events,
    announcements,
    myNotifications,
    pendingRetrainingUsers,
  ] = await Promise.all([
    prisma.document.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        docNumber: true,
        title: true,
        unit: true,
        status: true,
        updatedAt: true,
      },
    }),
    prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      include: { members: true },
    }),
    prisma.certificate.findMany({
      where: user.role === "GENERAL_USER" ? { userId: user.id } : undefined,
      include: {
        user: { select: { fullName: true, unit: true } },
        course: { select: { code: true, title: true } },
      },
      orderBy: { expiryDate: "asc" },
    }),
    prisma.incident.findMany({
      where: user.role === "GENERAL_USER" ? { reporterId: user.id } : undefined,
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.calendarEvent.findMany({
      orderBy: { startsAt: "asc" },
      take: 4,
    }),
    prisma.announcement.findMany({
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
    prisma.notification.findMany({
      where: { userId: user.id, isRead: false },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.user.findMany({
      where: { clearanceStatus: "PENDING_RETRAINING", isActive: true },
      select: { id: true, fullName: true, unit: true, email: true },
    }),
  ]);

  const visibleDocs = allDocs.filter((d) => canViewUnitDocument(user, d.unit));
  const visibleProjects =
    user.role === "GENERAL_USER"
      ? projects.filter(
          (p) =>
            p.initiatorId === user.id ||
            p.members.some((m) => m.userId === user.id),
        )
      : projects;

  const validCerts = certs.filter((c) => c.status === "VALID").length;
  const expiringCerts = certs.filter(
    (c) => c.status === "EXPIRING_SOON",
  ).length;
  const expiredCerts = certs.filter((c) => c.status === "EXPIRED").length;
  const reviewQueue = visibleDocs.filter(
    (d) =>
      d.status === "UNDER_REVIEW" ||
      d.status === "REVISIONS_REQUESTED" ||
      d.status === "SUBMITTED",
  );
  const openProjects = visibleProjects.filter((p) => p.status !== "CLOSED");
  const openIncidents = incidents.filter(
    (i) => i.status !== "CLOSED" && i.status !== "RESOLVED",
  );

  const certChartData = [
    { name: "Valid", value: validCerts, color: "#15803d" },
    { name: "Expiring Soon", value: expiringCerts, color: "#b45309" },
    { name: "Expired", value: expiredCerts, color: "#b91c1c" },
  ];

  const docWorkflowData = [
    {
      label: "Submitted",
      count: visibleDocs.filter((d) => d.status === "SUBMITTED").length,
    },
    {
      label: "In Review",
      count: visibleDocs.filter((d) => d.status === "UNDER_REVIEW").length,
    },
    {
      label: "Revisions",
      count: visibleDocs.filter((d) => d.status === "REVISIONS_REQUESTED")
        .length,
    },
    {
      label: "Approved",
      count: visibleDocs.filter((d) => d.status === "APPROVED").length,
    },
  ];

  const firstName = user.fullName
    .replace(/^(Dr\.|Mrs\.|Mr\.|Ms\.|Prof\.)\s+/i, "")
    .split(" ")[0];

  const isSafety = user.unit === "SAFETY";
  const isGeneral = user.role === "GENERAL_USER";
  const isAuditor = user.role === "AUDITOR";
  const focusTitle = isGeneral
    ? "Your workspace"
    : isAuditor
      ? "Compliance overview"
      : isSafety
        ? "Safety oversight"
        : user.unit === "QMS"
          ? "Quality oversight"
          : "Institutional overview";
  const focusDescription = isGeneral
    ? "Your assignments, learning and upcoming commitments, in one place."
    : isAuditor
      ? "Inspect controlled records, certificate status and the institutional audit trail."
      : isSafety
        ? "Keep incident response, corrective actions and workforce competency in view."
        : user.unit === "QMS"
          ? "Move controlled documents through review and keep quality actions on track."
          : "A connected view of people, processes and institutional compliance.";
  const primaryHref = isGeneral
    ? "/training"
    : isAuditor
      ? "/audit"
      : isSafety
        ? "/safety"
        : "/documents";
  const primaryLabel = isGeneral
    ? "Continue learning"
    : isAuditor
      ? "Inspect audit trail"
      : isSafety
        ? "Open safety workspace"
        : "Open review queue";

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
              A mandatory safety certificate has expired. Complete the assigned
              training to restore your clearance.
            </p>
          </div>
          <Link href="/training">
            View training <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <div className="workspace-metrics" aria-label="Workspace summary">
        {(isSafety
          ? [
              {
                label: "Open safety events",
                value: openIncidents.length,
                detail: "Incidents & near-misses",
                href: "/safety",
              },
              {
                label: "Certificate alerts",
                value: expiringCerts + expiredCerts,
                detail: `${expiredCerts} expired certificates`,
                href: "/training?tab=certificates",
              },
              {
                label: "Active projects",
                value: openProjects.length,
                detail: "Corrective work in progress",
                href: "/projects",
              },
              {
                label: "Document reviews",
                value: reviewQueue.length,
                detail: "Awaiting the next action",
                href: "/documents",
              },
            ]
          : [
              {
                label: "Document reviews",
                value: reviewQueue.length,
                detail: `${visibleDocs.filter((d) => d.status === "APPROVED").length} approved documents`,
                href: "/documents",
              },
              {
                label: "Active projects",
                value: openProjects.length,
                detail: `${visibleProjects.filter((p) => p.status === "READY_FOR_REVIEW").length} ready for review`,
                href: "/projects",
              },
              {
                label: "Certificate alerts",
                value: expiringCerts + expiredCerts,
                detail: `${expiredCerts} expired · ${expiringCerts} expiring`,
                href: "/training?tab=certificates",
              },
              {
                label: "Open safety events",
                value: openIncidents.length,
                detail: "Incidents & near-misses",
                href: "/safety",
              },
            ]
        ).map((m) => (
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
              <p>Current validity of certificates in your view</p>
            </div>
            <Link href="/training?tab=certificates">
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
              <h2>Controlled document workflow</h2>
              <p>Status of documents visible to you</p>
            </div>
            <Link href="/documents">
              Open workspace <ArrowRight size={14} />
            </Link>
          </div>
          <WorkflowBarChart data={docWorkflowData} />
        </section>
      </div>
      <div className="dashboard-main-grid">
        <section className="workspace-panel priority-work">
          <div className="panel-heading">
            <div>
              <h2>
                {isGeneral
                  ? "Your active assignments"
                  : isSafety
                    ? "Safety events to follow up"
                    : "Documents needing attention"}
              </h2>
              <p>
                {isGeneral
                  ? "Projects you initiate or contribute to"
                  : isSafety
                    ? "Open incident and near-miss records"
                    : "Your visible controlled-document review queue"}
              </p>
            </div>
            <Link
              href={
                isGeneral ? "/projects" : isSafety ? "/safety" : "/documents"
              }
            >
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="priority-work-list">
            {isGeneral ? (
              openProjects.length ? (
                openProjects.slice(0, 4).map((p) => (
                  <Link key={p.id} href={`/projects/${p.id}`}>
                    <FolderKanban size={18} />
                    <div>
                      <small>{p.code}</small>
                      <h3>{p.title}</h3>
                    </div>
                    <Badge variant={statusBadgeVariant(p.status)}>
                      {p.status.replace(/_/g, " ")}
                    </Badge>
                  </Link>
                ))
              ) : (
                <p className="workspace-empty">
                  No active project assignments. You’re up to date.
                </p>
              )
            ) : isSafety ? (
              openIncidents.length ? (
                openIncidents.slice(0, 4).map((i) => (
                  <Link key={i.id} href="/safety">
                    <ShieldAlert size={18} />
                    <div>
                      <small>{i.referenceCode}</small>
                      <h3>{i.title}</h3>
                    </div>
                    <Badge variant={statusBadgeVariant(i.status)}>
                      {i.status.replace(/_/g, " ")}
                    </Badge>
                  </Link>
                ))
              ) : (
                <p className="workspace-empty">
                  No open safety events in your view.
                </p>
              )
            ) : reviewQueue.length ? (
              reviewQueue.slice(0, 4).map((d) => (
                <Link key={d.id} href={`/documents/${d.id}`}>
                  <FileText size={18} />
                  <div>
                    <small>
                      {d.docNumber} · {d.unit}
                    </small>
                    <h3>{d.title}</h3>
                  </div>
                  <Badge variant={statusBadgeVariant(d.status)}>
                    {d.status.replace(/_/g, " ")}
                  </Badge>
                </Link>
              ))
            ) : (
              <p className="workspace-empty">
                The review queue is clear. Browse controlled documents to see
                approved records.
              </p>
            )}
          </div>
          <div className="panel-secondary">
            <h3>
              {isGeneral
                ? "Make your next step count."
                : "Every action has a record."}
            </h3>
            <p>
              {isGeneral
                ? "Keep your competency current and follow through on your assignments."
                : "Document reviews, project updates and training outcomes stay connected to their institutional history."}
            </p>
            <Link href={isGeneral ? "/training" : "/projects"}>
              {isGeneral ? "Explore your training" : "View active projects"}
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>
        <section className="workspace-panel alerts-panel">
          <div className="panel-heading">
            <div>
              <h2>Priority inbox</h2>
              <p>Updates that need a closer look</p>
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
                You’re all caught up. New notifications will appear here.
              </p>
            )}
          </div>
        </section>
      </div>
      <section className="workspace-panel">
        <div className="panel-heading">
          <div>
            <h2>On the calendar</h2>
            <p>Your next institutional commitments</p>
          </div>
          <Link href="/calendar">
            Calendar <ArrowRight size={14} />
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
            <p className="workspace-empty">No scheduled events to display.</p>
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
                <p>Staff flagged for mandatory retraining</p>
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
            <h2>Institutional notices</h2>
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
