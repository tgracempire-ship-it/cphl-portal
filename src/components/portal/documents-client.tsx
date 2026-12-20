"use client";

import { Modal } from "@/components/ui/modal";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import {
  Badge,
  formatStatusLabel,
  statusBadgeVariant,
} from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface DocRow {
  id: string;
  docNumber: string;
  title: string;
  unit: string;
  category: string;
  status: string;
  updatedAt: string;
  uploaderName: string;
  versionCount: number;
  commentCount: number;
}

export function DocumentsClient({
  initialDocs,
  canUpload,
  defaultUnit,
}: {
  initialDocs: DocRow[];
  canUpload: boolean;
  defaultUnit: string;
}) {
  const router = useRouter();
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState(
    defaultUnit === "GENERAL" ? "QMS" : defaultUnit,
  );
  const [category, setCategory] = useState("SOP");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = initialDocs.filter((d) => {
    if (unitFilter !== "ALL" && d.unit !== unitFilter) return false;
    if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
    return true;
  });

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select a file to upload.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", description);
      fd.append("unit", unit);
      fd.append("category", category);
      fd.append("file", file);

      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed.");
        setSubmitting(false);
        return;
      }
      setModalOpen(false);
      setTitle("");
      setDescription("");
      setFile(null);
      router.push(`/documents/${data.document.id}`);
      router.refresh();
    } catch {
      setError("Network error while uploading document.");
      setSubmitting(false);
    }
  }

  return (
    <div className="documents-workspace space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Controlled Documents
          </h1>
          <p className="mt-1 text-sm text-foreground-muted">
            Version-tracked uploads, unit-scoped review discussions, supporting
            attachments, and traceable approval history.
          </p>
        </div>

        {canUpload && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Upload Document
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="w-40"
          aria-label="Filter by unit"
        >
          <option value="ALL">All Permitted Units</option>
          <option value="QMS">QMS</option>
          <option value="SAFETY">Safety</option>
          <option value="GENERAL">General</option>
        </Select>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48"
          aria-label="Filter by review status"
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="REVISIONS_REQUESTED">Revisions Requested</option>
          <option value="APPROVED">Approved</option>
        </Select>

        <span className="ml-auto text-xs text-foreground-subtle tabular-nums">
          {filtered.length} document{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Table */}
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
              <th className="px-4 py-3 font-medium">Document</th>
              <th className="px-4 py-3 font-medium">Unit</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Versions</th>
              <th className="px-4 py-3 font-medium">Comments</th>
              <th className="px-4 py-3 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((d) => (
              <tr
                key={d.id}
                className="hover:bg-surface-muted/40 transition-colors"
              >
                <td className="px-4 py-3.5">
                  <Link href={`/documents/${d.id}`} className="group block">
                    <div className="flex items-center gap-2 font-medium text-foreground group-hover:text-secondary">
                      <FileText className="h-4 w-4 shrink-0 text-foreground-subtle" />
                      <span>{d.title}</span>
                    </div>
                    <div className="mt-0.5 pl-6 text-xs text-foreground-subtle">
                      {d.docNumber} · {d.category} · by {d.uploaderName}
                    </div>
                  </Link>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant="neutral">{d.unit}</Badge>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={statusBadgeVariant(d.status)}>
                    {formatStatusLabel(d.status)}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 text-xs text-foreground-muted tabular-nums">
                  v{d.versionCount}
                </td>
                <td className="px-4 py-3.5 text-xs text-foreground-muted tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    {d.commentCount}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-foreground-subtle tabular-nums">
                  {formatDate(d.updatedAt)}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-sm text-foreground-subtle"
                >
                  No documents match your current filters or unit permissions.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Upload Modal */}
      {modalOpen && (
        <Modal
          onClose={() => setModalOpen(false)}
          label="Create or update documents"
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-foreground">
                Upload Controlled Document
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

            <form onSubmit={handleUpload} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="doc-title">Document Title</Label>
                <Input
                  id="doc-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Cold-Chain Verification Checklist"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="doc-unit">Unit Workspace</Label>
                  <Select
                    id="doc-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    <option value="QMS">QMS</option>
                    <option value="SAFETY">Safety</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="doc-cat">Category</Label>
                  <Select
                    id="doc-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="SOP">SOP</option>
                    <option value="POLICY">Policy</option>
                    <option value="FORM">Form</option>
                    <option value="REPORT">Report</option>
                    <option value="EVIDENCE">Evidence</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-desc">Summary / Scope</Label>
                <Textarea
                  id="doc-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief scope of this document…"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-file">
                  File (PDF, DOCX, XLSX, PNG, JPG, TXT, CSV · max 15MB)
                </Label>
                <Input
                  id="doc-file"
                  type="file"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>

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
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Validating &amp; Uploading…
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Submit Document
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
