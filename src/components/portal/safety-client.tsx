"use client";

import { Modal } from "@/components/ui/modal";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface IncidentRow {
  id: string;
  referenceCode: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  locationArea: string;
  status: string;
  occurredAt: string;
  reporterName: string;
  linkedProject: { id: string; code: string; title: string } | null;
  capas: Array<{
    id: string;
    actionType: string;
    title: string;
    ownerName: string;
    dueDate: string | null;
    status: string;
  }>;
}

export function SafetyClient({
  incidents,
  projects,
  users,
  canReport,
  canManageCapa,
}: {
  incidents: IncidentRow[];
  projects: Array<{ id: string; code: string; title: string }>;
  users: Array<{ id: string; fullName: string }>;
  canReport: boolean;
  canManageCapa: boolean;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState("NEAR_MISS");
  const [severity, setSeverity] = useState("LOW");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationArea, setLocationArea] = useState("");
  const [linkedProjectId, setLinkedProjectId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [capaIncidentId, setCapaIncidentId] = useState<string | null>(null);
  const [capaType, setCapaType] = useState("CORRECTIVE");
  const [capaTitle, setCapaTitle] = useState("");
  const [capaDesc, setCapaDesc] = useState("");
  const [capaOwner, setCapaOwner] = useState(users[0]?.id || "");
  const [capaDue, setCapaDue] = useState("");

  async function handleReportIncident(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/safety/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        severity,
        title,
        description,
        locationArea,
        linkedProjectId: linkedProjectId || null,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error || "Failed to report incident.");
      return;
    }
    setModalOpen(false);
    setTitle("");
    setDescription("");
    setLocationArea("");
    router.refresh();
  }

  async function handleCreateCapa(e: React.FormEvent) {
    e.preventDefault();
    if (!capaIncidentId) return;
    setSubmitting(true);
    const res = await fetch(`/api/safety/incidents/${capaIncidentId}/capa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actionType: capaType,
        title: capaTitle,
        description: capaDesc,
        ownerId: capaOwner,
        dueDate: capaDue || null,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setCapaIncidentId(null);
      setCapaTitle("");
      setCapaDesc("");
      router.refresh();
    }
  }

  async function updateCapaStatus(
    incidentId: string,
    capaId: string,
    status: string,
  ) {
    await fetch(`/api/safety/incidents/${incidentId}/capa`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ capaId, status }),
    });
    router.refresh();
  }

  return (
    <div className="safety-workspace space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Safety Incidents &amp; CAPA
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            Log laboratory incidents and near-misses, link findings directly to
            QMS projects, and track Corrective &amp; Preventive Actions.
          </p>
        </div>

        {canReport && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Report Incident / Near-Miss
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {incidents.map((inc) => (
          <div key={inc.id} className="card-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-foreground-subtle">
                    {inc.referenceCode}
                  </span>
                  <Badge
                    variant={inc.type === "INCIDENT" ? "danger" : "warning"}
                  >
                    {formatStatusLabel(inc.type)}
                  </Badge>
                  <Badge variant={statusBadgeVariant(inc.severity)}>
                    {inc.severity}
                  </Badge>
                  <Badge variant={statusBadgeVariant(inc.status)}>
                    {formatStatusLabel(inc.status)}
                  </Badge>
                </div>
                <h2 className="mt-2 text-base font-semibold text-foreground">
                  {inc.title}
                </h2>
                <p className="mt-1 text-sm text-foreground-muted">
                  {inc.description}
                </p>
                <div className="mt-2 text-xs text-foreground-subtle">
                  Area: {inc.locationArea} · Reported by {inc.reporterName} ·{" "}
                  {formatDate(inc.occurredAt)}
                  {inc.linkedProject && (
                    <>
                      {" · "}Linked QMS Project:{" "}
                      <Link
                        href={`/projects/${inc.linkedProject.id}`}
                        className="font-medium text-secondary hover:underline"
                      >
                        {inc.linkedProject.code}
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {canManageCapa && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCapaIncidentId(inc.id)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add CAPA
                </Button>
              )}
            </div>

            {inc.capas.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-border pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  CAPA Actions ({inc.capas.length})
                </div>
                {inc.capas.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted/40 px-3 py-2 text-xs"
                  >
                    <div>
                      <Badge variant="neutral" className="mr-2">
                        {c.actionType}
                      </Badge>
                      <span className="font-medium text-foreground">
                        {c.title}
                      </span>
                      <span className="ml-2 text-foreground-subtle">
                        Owner: {c.ownerName} · Due {formatDate(c.dueDate)}
                      </span>
                    </div>
                    {canManageCapa ? (
                      <Select
                        aria-label={`Status for ${c.title}`}
                        value={c.status}
                        onChange={(e) =>
                          updateCapaStatus(inc.id, c.id, e.target.value)
                        }
                        className="h-7 w-36 text-xs"
                      >
                        <option value="OPEN">Open</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="VERIFIED">Verified</option>
                        <option value="CLOSED">Closed</option>
                      </Select>
                    ) : (
                      <Badge variant={statusBadgeVariant(c.status)}>
                        {formatStatusLabel(c.status)}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {incidents.length === 0 && (
          <div className="card-surface flex flex-col items-center p-12 text-center">
            <ShieldAlert className="h-8 w-8 text-foreground-subtle" />
            <p className="mt-3 text-sm text-foreground-muted">
              No incidents or near-misses reported.
            </p>
          </div>
        )}
      </div>

      {/* Report Incident Modal */}
      {modalOpen && (
        <Modal
          onClose={() => setModalOpen(false)}
          label="Create or update safety"
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold">Report Safety Event</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="cursor-pointer"
              >
                <X className="h-4 w-4 text-foreground-subtle" />
              </button>
            </div>
            <form onSubmit={handleReportIncident} className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="safety-event-type">Event Type</Label>
                  <Select
                    id="safety-event-type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    <option value="NEAR_MISS">Near-Miss</option>
                    <option value="INCIDENT">Incident</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="safety-severity">Severity</Label>
                  <Select
                    id="safety-severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-title">Title</Label>
                <Input
                  id="safety-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-location-lab-area-no-sensitive-floorplan-details">
                  Location / Lab Area (no sensitive floorplan details)
                </Label>
                <Input
                  id="safety-location-lab-area-no-sensitive-floorplan-details"
                  required
                  value={locationArea}
                  onChange={(e) => setLocationArea(e.target.value)}
                  placeholder="e.g., Sample Reception Annex"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-description">Description</Label>
                <Textarea
                  id="safety-description"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-link-to-qms-project-optional">
                  Link to QMS Project (optional)
                </Label>
                <Select
                  id="safety-link-to-qms-project-optional"
                  value={linkedProjectId}
                  onChange={(e) => setLinkedProjectId(e.target.value)}
                >
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title}
                    </option>
                  ))}
                </Select>
              </div>
              {error && (
                <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                  {error}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close dialog"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* Add CAPA Modal */}
      {capaIncidentId && (
        <Modal
          onClose={() => setCapaIncidentId(null)}
          label="Create or update safety"
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold">
                Add Corrective / Preventive Action
              </h2>
              <button
                type="button"
                onClick={() => setCapaIncidentId(null)}
                className="cursor-pointer"
              >
                <X className="h-4 w-4 text-foreground-subtle" />
              </button>
            </div>
            <form onSubmit={handleCreateCapa} className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="safety-action-type">Action Type</Label>
                  <Select
                    id="safety-action-type"
                    value={capaType}
                    onChange={(e) => setCapaType(e.target.value)}
                  >
                    <option value="CORRECTIVE">Corrective</option>
                    <option value="PREVENTIVE">Preventive</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="safety-due-date">Due Date</Label>
                  <Input
                    id="safety-due-date"
                    type="date"
                    value={capaDue}
                    onChange={(e) => setCapaDue(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-action-title">Action Title</Label>
                <Input
                  id="safety-action-title"
                  required
                  value={capaTitle}
                  onChange={(e) => setCapaTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-owner">Owner</Label>
                <Select
                  id="safety-owner"
                  value={capaOwner}
                  onChange={(e) => setCapaOwner(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="safety-details">Details</Label>
                <Textarea
                  id="safety-details"
                  required
                  value={capaDesc}
                  onChange={(e) => setCapaDesc(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCapaIncidentId(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  Save CAPA
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
