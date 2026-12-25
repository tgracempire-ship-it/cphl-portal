import { backendView } from "@/lib/backend";
import type { AuditView } from "@cphl/shared/views";
import { Download, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const { logs } = await backendView<AuditView>("audit");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Immutable Audit Trail &amp; Reports
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Traceable chronological record of course changes, video uploads,
            exam question edits, assessment attempts, E-certificate issuances,
            and expiry alerts.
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
            href="/api/reports/export?kind=audit"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            <Download className="h-3.5 w-3.5" />
            Export Audit CSV
          </a>
          <a
            download
            href="/api/reports/export?kind=certificates"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export Certs CSV
          </a>
        </div>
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
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-surface-muted/50 uppercase tracking-wider text-foreground-subtle">
            <tr>
              <th className="px-4 py-3 font-medium">Timestamp</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">State Transition</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-surface-muted/40">
                <td className="whitespace-nowrap px-4 py-3 text-foreground-subtle tabular-nums">
                  {formatDateTime(log.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">
                    {log.actorEmail}
                  </div>
                  <div className="text-[10px] text-foreground-subtle">
                    {log.actorRole}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="info">{log.action.replace(/_/g, " ")}</Badge>
                </td>
                <td className="px-4 py-3 text-foreground-muted">
                  <span className="font-medium text-foreground">
                    {log.entityType}
                  </span>{" "}
                  <span className="font-mono text-[10px]">
                    {log.entityId.slice(0, 12)}
                  </span>
                </td>
                <td className="max-w-xs truncate px-4 py-3 font-mono text-[10px] text-foreground-subtle">
                  {log.previousState ? `${log.previousState} → ` : ""}
                  {log.newState || log.metadata || "—"}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-foreground-subtle"
                >
                  <History className="mx-auto h-6 w-6 mb-2" />
                  No audit events logged yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
