"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  History,
  Loader2,
  Paperclip,
  Send,
  Upload,
} from "lucide-react";
import { useLocalDraft } from "@/lib/use-local-draft";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatBytes, formatDateTime } from "@/lib/utils";

interface DocDetailProps {
  doc: {
    id: string;
    docNumber: string;
    title: string;
    description: string;
    unit: string;
    category: string;
    status: string;
    uploaderName: string;
    versions: Array<{
      id: string;
      versionNumber: number;
      fileName: string;
      storageKey: string;
      mimeType: string;
      sizeBytes: number;
      changeSummary: string;
      uploadedByName: string;
      createdAt: string;
    }>;
    comments: Array<{
      id: string;
      body: string;
      authorName: string;
      authorRole: string;
      createdAt: string;
      attachments: Array<{
        id: string;
        fileName: string;
        storageKey: string;
        sizeBytes: number;
      }>;
    }>;
  };
  auditHistory: Array<{
    id: string;
    action: string;
    actorEmail: string;
    createdAt: string;
  }>;
  canEdit: boolean;
  canApprove: boolean;
  viewerWatermark: string;
}

export function DocumentDetailClient({
  doc,
  auditHistory,
  canEdit,
  canApprove,
  viewerWatermark,
}: DocDetailProps) {
  const router = useRouter();
  const draftKey = `cphl-doc-comment-draft-${doc.id}`;
  const {
    value: commentBody,
    setValue: setCommentBody,
    saved: draftSaved,
    clear: clearCommentDraft,
  } = useLocalDraft(draftKey);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [postingComment, setPostingComment] = useState(false);

  const [newVersionFile, setNewVersionFile] = useState<File | null>(null);
  const [changeSummary, setChangeSummary] = useState("");
  const [uploadingVersion, setUploadingVersion] = useState(false);

  const [statusLoading, setStatusLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleStatusChange(nextStatus: string) {
    setStatusLoading(true);
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/documents/${doc.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    setStatusLoading(false);
    if (!res.ok) {
      setError(data.error || "Status update rejected.");
      return;
    }
    setMessage(`Document status updated to ${formatStatusLabel(nextStatus)}.`);
    router.refresh();
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    setPostingComment(true);
    setError(null);
    const fd = new FormData();
    fd.append("body", commentBody);
    if (attachment) fd.append("attachment", attachment);

    const res = await fetch(`/api/documents/${doc.id}/comments`, {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setPostingComment(false);
    if (!res.ok) {
      setError(data.error || "Failed to post comment.");
      return;
    }
    setCommentBody("");
    setAttachment(null);
    clearCommentDraft();
    router.refresh();
  }

  async function handleUploadVersion(e: React.FormEvent) {
    e.preventDefault();
    if (!newVersionFile) return;
    setUploadingVersion(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", newVersionFile);
    fd.append("changeSummary", changeSummary);

    const res = await fetch(`/api/documents/${doc.id}/versions`, {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setUploadingVersion(false);
    if (!res.ok) {
      setError(data.error || "Failed to upload version.");
      return;
    }
    setNewVersionFile(null);
    setChangeSummary("");
    setMessage("New immutable version uploaded successfully.");
    router.refresh();
  }

  return (
    <div className="document-detail-workspace space-y-6">
      <Link
        href="/documents"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Controlled Documents
      </Link>

      {/* Header */}
      <div className="card-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold tracking-wider text-foreground-subtle">
                {doc.docNumber}
              </span>
              <Badge variant="neutral">{doc.unit}</Badge>
              <Badge variant="neutral">{doc.category}</Badge>
              <Badge variant={statusBadgeVariant(doc.status)}>
                {formatStatusLabel(doc.status)}
              </Badge>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-medium text-foreground">
              {doc.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-foreground-muted">
              {doc.description || "No summary provided."}
            </p>
          </div>

          {canEdit && (
            <div className="flex flex-wrap gap-2">
              {doc.status !== "UNDER_REVIEW" && doc.status !== "APPROVED" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={statusLoading}
                  onClick={() => handleStatusChange("UNDER_REVIEW")}
                >
                  Mark Under Review
                </Button>
              )}
              {doc.status !== "REVISIONS_REQUESTED" &&
                doc.status !== "APPROVED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={statusLoading}
                    onClick={() => handleStatusChange("REVISIONS_REQUESTED")}
                  >
                    Request Revisions
                  </Button>
                )}
              {canApprove && doc.status !== "APPROVED" && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={statusLoading}
                  onClick={() => handleStatusChange("APPROVED")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Document
                </Button>
              )}
            </div>
          )}
        </div>

        {message && (
          <div className="mt-4 rounded-md border border-success/30 bg-success-soft px-3.5 py-2 text-xs text-success">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2 text-xs text-danger">
            {error}
          </div>
        )}

        <div className="mt-4 border-t border-border pt-3 text-[11px] text-foreground-subtle">
          Controlled View Watermark: <strong>{viewerWatermark}</strong> · Every
          preview and download is recorded in the audit trail.
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Threaded Review Comments & Attachments */}
        <div className="space-y-6 lg:col-span-7">
          <div className="card-surface p-6">
            <h2 className="text-base font-semibold text-foreground">
              Unit Review Comments &amp; Attachments ({doc.comments.length})
            </h2>
            <p className="text-xs text-foreground-subtle">
              Reviewers within the {doc.unit} unit can post notes and attach
              marked-up copies or evidence files.
            </p>

            <div className="mt-5 space-y-4">
              {doc.comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-md border border-border bg-surface-muted/30 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground">
                      {c.authorName}{" "}
                      <span className="font-normal text-foreground-subtle">
                        ({c.authorRole.replace(/_/g, " ")})
                      </span>
                    </span>
                    <span className="text-foreground-subtle tabular-nums">
                      {formatDateTime(c.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">
                    {c.body}
                  </p>
                  {c.attachments.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {c.attachments.map((att) => (
                        <a
                          key={att.id}
                          href={`/api/files/${encodeURIComponent(att.storageKey)}`}
                          className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-secondary hover:bg-surface-muted"
                        >
                          <Paperclip className="h-3.5 w-3.5" />
                          {att.fileName} ({formatBytes(att.sizeBytes)})
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {doc.comments.length === 0 && (
                <p className="text-sm text-foreground-subtle">
                  No review comments yet.
                </p>
              )}
            </div>

            {canEdit && (
              <form
                onSubmit={handleAddComment}
                className="mt-6 space-y-3 border-t border-border pt-5"
              >
                <div className="flex items-center justify-between">
                  <Label htmlFor="comment-body">Add Review Comment</Label>
                  {draftSaved && (
                    <span className="text-[11px] font-medium text-warning">
                      Local draft saved (not yet submitted)
                    </span>
                  )}
                </div>
                <Textarea
                  id="comment-body"
                  required
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Leave unit review feedback or revision notes…"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs text-foreground-muted hover:bg-surface-muted">
                    <Paperclip className="h-3.5 w-3.5" />
                    {attachment
                      ? attachment.name
                      : "Attach supporting file (optional)"}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) =>
                        setAttachment(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>

                  <Button type="submit" size="sm" disabled={postingComment}>
                    {postingComment ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Post Comment
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right: Version History + Audit Trail */}
        <div className="space-y-6 lg:col-span-5">
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Immutable Version History
            </h2>
            <p className="text-xs text-foreground-subtle">
              Prior drafts are preserved permanently and never overwritten.
            </p>
            <div className="mt-4 space-y-3">
              {doc.versions.map((v, idx) => (
                <div key={v.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Version {v.versionNumber}{" "}
                      {idx === 0 && (
                        <Badge variant="success" className="ml-1">
                          Latest
                        </Badge>
                      )}
                    </span>
                    <a
                      href={`/api/files/${encodeURIComponent(v.storageKey)}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </div>
                  <div className="mt-1 truncate text-xs text-foreground-muted">
                    {v.fileName} · {formatBytes(v.sizeBytes)}
                  </div>
                  <div className="mt-1 text-[11px] text-foreground-subtle">
                    {v.changeSummary} · {v.uploadedByName} ·{" "}
                    {formatDateTime(v.createdAt)}
                  </div>
                </div>
              ))}
            </div>

            {canEdit && (
              <form
                onSubmit={handleUploadVersion}
                className="mt-4 space-y-2.5 border-t border-border pt-4"
              >
                <Label htmlFor="document-detail-upload-new-version">
                  Upload New Version
                </Label>
                <Input
                  id="document-detail-upload-new-version"
                  type="text"
                  placeholder="Change summary (e.g., Addressed Lead feedback)"
                  value={changeSummary}
                  onChange={(e) => setChangeSummary(e.target.value)}
                />
                <Input
                  type="file"
                  required
                  onChange={(e) =>
                    setNewVersionFile(e.target.files?.[0] ?? null)
                  }
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={uploadingVersion}
                  className="w-full"
                >
                  {uploadingVersion ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Version {doc.versions.length + 1}
                </Button>
              </form>
            )}
          </div>

          <div className="card-surface p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <History className="h-4 w-4 text-secondary" />
              Traceable Audit Events
            </h2>
            <div className="mt-3 space-y-2">
              {auditHistory.map((ev) => (
                <div
                  key={ev.id}
                  className="border-l border-border pl-3 py-1 text-xs"
                >
                  <div className="font-medium text-foreground">
                    {ev.action.replace(/_/g, " ")}
                  </div>
                  <div className="text-[11px] text-foreground-subtle tabular-nums">
                    {ev.actorEmail} · {formatDateTime(ev.createdAt)}
                  </div>
                </div>
              ))}
              {auditHistory.length === 0 && (
                <p className="text-xs text-foreground-subtle">
                  No logged events yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
