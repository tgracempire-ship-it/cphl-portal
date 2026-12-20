"use client";

import { Modal } from "@/components/ui/modal";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, FolderKanban, Loader2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface ProjectRow {
  id: string;
  code: string;
  title: string;
  description: string;
  unit: string;
  status: string;
  priority: string;
  externalWorkspaceUrl: string | null;
  dueDate: string | null;
  initiatorName: string;
  memberCount: number;
  taskCount: number;
}

export function ProjectsClient({
  initialProjects,
  canCreate,
  assignableUsers,
  defaultUnit,
}: {
  initialProjects: ProjectRow[];
  canCreate: boolean;
  assignableUsers: Array<{
    id: string;
    fullName: string;
    role: string;
    unit: string;
  }>;
  defaultUnit: string;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState(
    defaultUnit === "GENERAL" ? "QMS" : defaultUnit,
  );
  const [priority, setPriority] = useState("MEDIUM");
  const [externalUrl, setExternalUrl] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleMember(id: string) {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        unit,
        priority,
        externalWorkspaceUrl: externalUrl.trim() || null,
        dueDate: dueDate || null,
        memberIds: selectedMembers,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error || "Failed to create project.");
      return;
    }
    setModalOpen(false);
    router.push(`/projects/${data.project.id}`);
    router.refresh();
  }

  return (
    <div className="projects-workspace space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Projects &amp; Tasks
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Coordinate assignments, subtasks, live Google Docs/Sheets links, and
            review cycles until explicit initiator closure.
          </p>
        </div>

        {canCreate && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        )}
      </div>

      <div className="project-index">
        {initialProjects.map((p) => (
          <Link
            key={p.id}
            href={`/projects/${p.id}`}
            className="card-surface flex flex-col p-5 transition-colors hover:border-secondary"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-foreground-subtle">
                  {p.code}
                </span>
                <Badge variant="neutral">{p.unit}</Badge>
                <Badge variant={statusBadgeVariant(p.priority)}>
                  {p.priority}
                </Badge>
              </div>
              <Badge variant={statusBadgeVariant(p.status)}>
                {formatStatusLabel(p.status)}
              </Badge>
            </div>
            <h2 className="mt-3 text-base font-semibold text-foreground">
              {p.title}
            </h2>
            <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-foreground-muted">
              {p.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-foreground-subtle">
              <span>
                Lead: {p.initiatorName} · {p.memberCount} member
                {p.memberCount === 1 ? "" : "s"} · {p.taskCount} task
                {p.taskCount === 1 ? "" : "s"}
              </span>
              <span className="tabular-nums">Due {formatDate(p.dueDate)}</span>
            </div>
            {p.externalWorkspaceUrl && (
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-secondary">
                <ExternalLink className="h-3 w-3" />
                Google Docs / Sheets linked
              </div>
            )}
          </Link>
        ))}
        {initialProjects.length === 0 && (
          <div className="card-surface col-span-full flex flex-col items-center justify-center p-12 text-center">
            <FolderKanban className="h-8 w-8 text-foreground-subtle" />
            <p className="mt-3 text-sm text-foreground-muted">
              No projects assigned yet.
            </p>
          </div>
        )}
      </div>

      {modalOpen && (
        <Modal
          onClose={() => setModalOpen(false)}
          label="Create or update projects"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-foreground">
                Create Project
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="text-foreground-subtle hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="prj-title">Project Title</Label>
                <Input
                  id="prj-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Q4 Equipment Calibration Audit"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="prj-unit">Unit</Label>
                  <Select
                    id="prj-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="QMS">QMS</option>
                    <option value="SAFETY">Safety</option>
                    <option value="GENERAL">General</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prj-priority">Priority</Label>
                  <Select
                    id="prj-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prj-due">Due Date</Label>
                  <Input
                    id="prj-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prj-desc">Description &amp; Deliverables</Label>
                <Textarea
                  id="prj-desc"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Outline project objectives and review expectations…"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prj-url">
                  External Google Doc / Sheet URL (optional)
                </Label>
                <Input
                  id="prj-url"
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                />
                <p className="text-[11px] text-foreground-subtle">
                  Staff click this link to work live in Google Docs/Sheets
                  without complex OAuth setup.
                </p>
              </div>

              {assignableUsers.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Assign Staff (permitted roles only)</Label>
                  <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
                    {assignableUsers.map((u) => (
                      <label
                        key={u.id}
                        className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-surface-muted"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMembers.includes(u.id)}
                          onChange={() => toggleMember(u.id)}
                        />
                        <span className="truncate font-medium">
                          {u.fullName}
                        </span>
                        <span className="ml-auto text-[10px] text-foreground-subtle">
                          {u.unit}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Project
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
