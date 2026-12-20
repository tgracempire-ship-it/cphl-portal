"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/utils";

interface ProjectDetailProps {
  project: {
    id: string;
    code: string;
    title: string;
    description: string;
    unit: string;
    status: string;
    priority: string;
    externalWorkspaceUrl: string | null;
    dueDate: string | null;
    closedAt: string | null;
    initiatorName: string;
    members: Array<{
      id: string;
      fullName: string;
      role: string;
      unit: string;
    }>;
    tasks: Array<{
      id: string;
      parentId: string | null;
      title: string;
      isCompleted: boolean;
      assigneeName: string | null;
    }>;
    reviews: Array<{
      id: string;
      decision: string;
      feedback: string;
      reviewerName: string;
      reviewerRole: string;
      createdAt: string;
    }>;
  };
  canMutate: boolean;
  canClose: boolean;
}

export function ProjectDetailClient({
  project,
  canMutate,
  canClose,
}: ProjectDetailProps) {
  const router = useRouter();
  const [newTask, setNewTask] = useState("");
  const [addingTask, setAddingTask] = useState(false);

  const [decision, setDecision] = useState("COMMENT");
  const [feedback, setFeedback] = useState("");
  const [postingReview, setPostingReview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isClosed = project.status === "CLOSED";

  async function toggleTask(taskId: string, nextVal: boolean) {
    if (!canMutate || isClosed) return;
    await fetch(`/api/projects/${project.id}/tasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, isCompleted: nextVal }),
    });
    router.refresh();
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;
    setAddingTask(true);
    const res = await fetch(`/api/projects/${project.id}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTask.trim() }),
    });
    setAddingTask(false);
    if (res.ok) {
      setNewTask("");
      router.refresh();
    }
  }

  async function handlePostReview(e: React.FormEvent) {
    e.preventDefault();
    setPostingReview(true);
    setError(null);
    const res = await fetch(`/api/projects/${project.id}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, feedback }),
    });
    const data = await res.json();
    setPostingReview(false);
    if (!res.ok) {
      setError(data.error || "Failed to submit update.");
      return;
    }
    setFeedback("");
    router.refresh();
  }

  const completedCount = project.tasks.filter((t) => t.isCompleted).length;
  const pct =
    project.tasks.length > 0
      ? Math.round((completedCount / project.tasks.length) * 100)
      : 0;

  return (
    <div className="project-detail-workspace space-y-6">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Projects
      </Link>

      <div className="card-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold tracking-wider text-foreground-subtle">
                {project.code}
              </span>
              <Badge variant="neutral">{project.unit}</Badge>
              <Badge variant={statusBadgeVariant(project.priority)}>
                {project.priority}
              </Badge>
              <Badge variant={statusBadgeVariant(project.status)}>
                {formatStatusLabel(project.status)}
              </Badge>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-medium text-foreground">
              {project.title}
            </h1>
            <p className="mt-2 text-sm text-foreground-muted">
              {project.description}
            </p>
            <div className="mt-3 text-xs text-foreground-subtle">
              Initiator:{" "}
              <strong className="text-foreground">
                {project.initiatorName}
              </strong>{" "}
              · Due:{" "}
              <span className="tabular-nums">
                {formatDate(project.dueDate)}
              </span>
              {project.closedAt &&
                ` · Closed ${formatDateTime(project.closedAt)}`}
            </div>
          </div>

          {project.externalWorkspaceUrl && (
            <a
              href={project.externalWorkspaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-secondary px-4 text-sm font-medium text-secondary-foreground hover:bg-secondary-hover"
            >
              <ExternalLink className="h-4 w-4" />
              Open Google Workspace
            </a>
          )}
        </div>

        {isClosed && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-success/30 bg-success-soft px-3.5 py-2 text-xs text-success">
            <Lock className="h-3.5 w-3.5" />
            This project has been explicitly closed. Review history remains
            permanently preserved for audits.
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Tasks & Subtasks */}
        <div className="space-y-6 lg:col-span-6">
          <div className="card-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Tasks &amp; Subtasks ({completedCount}/{project.tasks.length})
              </h2>
              <span className="text-xs font-medium text-secondary tabular-nums">
                {pct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full bg-secondary transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-4 space-y-2">
              {project.tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={!canMutate || isClosed}
                  onClick={() => toggleTask(t.id, !t.isCompleted)}
                  className={`flex w-full items-start gap-2.5 rounded-md border border-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-muted ${
                    t.parentId ? "ml-5 w-[calc(100%-1.25rem)]" : ""
                  } ${!canMutate || isClosed ? "cursor-default" : "cursor-pointer"}`}
                >
                  {t.isCompleted ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-foreground-subtle" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={
                        t.isCompleted
                          ? "line-through text-foreground-subtle"
                          : "text-foreground"
                      }
                    >
                      {t.title}
                    </div>
                    {t.assigneeName && (
                      <div className="text-[11px] text-foreground-subtle">
                        {t.assigneeName}
                      </div>
                    )}
                  </div>
                </button>
              ))}
              {project.tasks.length === 0 && (
                <p className="text-xs text-foreground-subtle">
                  No tasks added yet.
                </p>
              )}
            </div>

            {canMutate && !isClosed && (
              <form
                onSubmit={handleAddTask}
                className="mt-4 flex gap-2 border-t border-border pt-4"
              >
                <Input
                  placeholder="Add a new deliverable task…"
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={addingTask}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </form>
            )}
          </div>

          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Assigned Team
            </h2>
            <div className="mt-3 space-y-2">
              {project.members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-foreground">
                    {m.fullName}
                  </span>
                  <Badge variant="neutral">{m.unit}</Badge>
                </div>
              ))}
              {project.members.length === 0 && (
                <p className="text-xs text-foreground-subtle">
                  No team members assigned.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Review & Closure Loop */}
        <div className="lg:col-span-6">
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Review Cycle &amp; Closure History
            </h2>
            <p className="text-xs text-foreground-subtle">
              Revisit all feedback linked to the Google Doc/Sheet until the
              initiator explicitly closes the project.
            </p>

            <div className="mt-4 space-y-3">
              {project.reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-md border border-border bg-surface-muted/30 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {r.reviewerName}
                    </span>
                    <Badge variant={statusBadgeVariant(r.decision)}>
                      {formatStatusLabel(r.decision)}
                    </Badge>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">
                    {r.feedback}
                  </p>
                  <div className="mt-1.5 text-[11px] text-foreground-subtle tabular-nums">
                    {formatDateTime(r.createdAt)}
                  </div>
                </div>
              ))}
              {project.reviews.length === 0 && (
                <p className="text-xs text-foreground-subtle">
                  No review updates yet.
                </p>
              )}
            </div>

            {canMutate && !isClosed && (
              <form
                onSubmit={handlePostReview}
                className="mt-5 space-y-3 border-t border-border pt-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="review-decision">
                    Action / Status Update
                  </Label>
                  <Select
                    id="review-decision"
                    value={decision}
                    onChange={(e) => setDecision(e.target.value)}
                  >
                    <option value="COMMENT">Add Comment / Progress Note</option>
                    <option value="READY_FOR_REVIEW">
                      Mark Ready for Review
                    </option>
                    <option value="REVISIONS_REQUESTED">
                      Request Revisions
                    </option>
                    {canClose && (
                      <option value="CLOSED">Explicitly Close Project</option>
                    )}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-feedback">
                    Feedback / Notes (@mentions supported)
                  </Label>
                  <Textarea
                    id="review-feedback"
                    required
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Summarize completed work in the Google Doc/Sheet or leave review notes…"
                  />
                </div>

                {error && (
                  <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                    {error}
                  </div>
                )}

                <Button type="submit" size="sm" disabled={postingReview}>
                  {postingReview ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Submit Review Update
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
