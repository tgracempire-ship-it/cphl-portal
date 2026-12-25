"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import type { StudioCourseItem, StudioView } from "@cphl/shared/views";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/utils";
import { prepareFileUpload } from "@/lib/direct-upload";

interface ParsedQuestionDraft {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  isRefresher: boolean;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseQuestionFileText(
  fileName: string,
  text: string,
): ParsedQuestionDraft[] {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Uploaded question file is empty.");

  if (fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("[")) {
    const raw = JSON.parse(trimmed) as unknown;
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === "object" &&
          raw !== null &&
          Array.isArray((raw as { questions?: unknown }).questions)
        ? (raw as { questions: unknown[] }).questions
        : null;
    if (!arr) {
      throw new Error("JSON file must contain an array of questions.");
    }
    return arr.map((item, idx) => {
      const q = item as Record<string, unknown>;
      const options = Array.isArray(q.options)
        ? q.options.map((o) => String(o || "").trim()).filter(Boolean)
        : [];
      const correctIndex = Number(q.correctIndex ?? 0);
      if (!q.prompt || options.length < 2 || correctIndex >= options.length) {
        throw new Error(`Invalid question at JSON row ${idx + 1}.`);
      }
      return {
        prompt: String(q.prompt).trim(),
        options,
        correctIndex,
        explanation: String(q.explanation || "").trim(),
        isRefresher: Boolean(q.isRefresher),
      };
    });
  }

  const lines = trimmed
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const startIdx =
    lines[0] && /^prompt\s*,/i.test(lines[0]) ? 1 : 0;
  const parsed: ParsedQuestionDraft[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 4) {
      throw new Error(
        `CSV row ${i + 1} needs at least prompt, 2 options, and correctOptionNumber.`,
      );
    }
    const [
      prompt,
      opt1,
      opt2,
      opt3 = "",
      opt4 = "",
      correctCol = "1",
      explanation = "",
      refresherCol = "false",
    ] = cols;
    const options = [opt1, opt2, opt3, opt4].filter((o) => o.length > 0);
    const oneBased = Number.parseInt(correctCol, 10);
    if (
      !prompt ||
      options.length < 2 ||
      Number.isNaN(oneBased) ||
      oneBased < 1 ||
      oneBased > options.length
    ) {
      throw new Error(
        `CSV row ${i + 1} has invalid options or correctOptionNumber (use 1 to ${options.length}).`,
      );
    }
    parsed.push({
      prompt,
      options,
      correctIndex: oneBased - 1,
      explanation,
      isRefresher: /^(true|1|yes)$/i.test(refresherCol),
    });
  }

  if (parsed.length === 0) {
    throw new Error("No valid questions found in CSV file.");
  }
  return parsed;
}

export function StudioClient({
  user,
  permittedUnits,
  courses,
  initialCourseId,
}: StudioView & { initialCourseId?: string }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>(
    initialCourseId && courses.some((c) => c.id === initialCourseId)
      ? initialCourseId
      : (courses[0]?.id ?? ""),
  );

  const selectedCourse: StudioCourseItem | undefined =
    courses.find((c) => c.id === selectedId) ?? courses[0];

  const [newCourseOpen, setNewCourseOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newUnit, setNewUnit] = useState(permittedUnits[0] || "QMS");
  const [newValidity, setNewValidity] = useState("42");
  const [newPassingScore, setNewPassingScore] = useState("80");
  const [newDuration, setNewDuration] = useState("30");
  const [newRefresher, setNewRefresher] = useState(true);
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Course settings edit state (keyed on selectedCourse?.id via sync helper)
  const [savingSettings, setSavingSettings] = useState(false);

  // Lesson upload modal state
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState<"VIDEO" | "DOCUMENT" | "ARTICLE">(
    "VIDEO",
  );
  const [lessonBody, setLessonBody] = useState("");
  const [lessonUrl, setLessonUrl] = useState("");
  const [lessonDuration, setLessonDuration] = useState("15");
  const [lessonDisableDownload, setLessonDisableDownload] = useState(true);
  const [lessonFile, setLessonFile] = useState<File | null>(null);
  const [uploadingLesson, setUploadingLesson] = useState(false);

  // Question modal state (Add or Edit)
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null,
  );
  const [qPrompt, setQPrompt] = useState("");
  const [qOptions, setQOptions] = useState<string[]>(["", "", "", ""]);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qExplanation, setQExplanation] = useState("");
  const [qRefresher, setQRefresher] = useState(true);
  const [savingQuestion, setSavingQuestion] = useState(false);

  const [importingCsv, setImportingCsv] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setCreatingCourse(true);
    setError(null);
    setNotice(null);
    try {
      const category =
        newUnit === "SAFETY"
          ? "SAFETY"
          : newUnit === "QMS"
            ? "QMS"
            : "GENERAL";
      const res = await fetch("/api/training/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode,
          title: newTitle,
          description: newDesc,
          unit: newUnit,
          category,
          validityDays: Number(newValidity) || 42,
          passingScore: Number(newPassingScore) || 80,
          durationMinutes: Number(newDuration) || 30,
          hasRefresherTrack: newRefresher,
          refresherMinutes: 15,
          isPublished: true,
        }),
      });
      const data = await res.json();
      setCreatingCourse(false);
      if (!res.ok) {
        setError(data.error || "Could not create course.");
        return;
      }
      setNewCourseOpen(false);
      setNewCode("");
      setNewTitle("");
      setNewDesc("");
      setSelectedId(data.course.id);
      setNotice(`Created course ${data.course.code}.`);
      router.refresh();
    } catch {
      setCreatingCourse(false);
      setError("Network error while creating course.");
    }
  }

  async function handleUpdateCourseSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedCourse) return;
    setSavingSettings(true);
    setError(null);
    setNotice(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch(`/api/training/courses/${selectedCourse.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: String(fd.get("title") || selectedCourse.title),
        description: String(fd.get("description") || selectedCourse.description),
        validityDays: Number(fd.get("validityDays")) || selectedCourse.validityDays,
        passingScore: Number(fd.get("passingScore")) || selectedCourse.passingScore,
        isPublished: fd.get("isPublished") === "true",
      }),
    });
    const data = await res.json();
    setSavingSettings(false);
    if (!res.ok) {
      setError(data.error || "Failed to save course settings.");
      return;
    }
    setNotice(`Updated settings for ${selectedCourse.code}.`);
    router.refresh();
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse) return;
    setUploadingLesson(true);
    setError(null);
    setNotice(null);
    try {
      let res: Response;
      if (lessonFile && lessonType !== "ARTICLE") {
        const prepared = await prepareFileUpload(lessonFile, {
          courseId: selectedCourse.id,
        });
        if (prepared.mode === "direct") {
          res = await fetch(
            `/api/training/courses/${selectedCourse.id}/lessons`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                title: lessonTitle,
                contentType: lessonType,
                contentBody: lessonBody,
                mediaUrl: lessonUrl || undefined,
                durationMinutes: Number(lessonDuration) || 15,
                disableDownload: lessonDisableDownload,
                uploadTicket: prepared.uploadTicket,
              }),
            },
          );
        } else {
          const fd = new FormData();
          fd.append("title", lessonTitle);
          fd.append("contentType", lessonType);
          fd.append("contentBody", lessonBody);
          if (lessonUrl) fd.append("mediaUrl", lessonUrl);
          fd.append("durationMinutes", lessonDuration);
          fd.append("disableDownload", String(lessonDisableDownload));
          fd.append("file", prepared.file);
          res = await fetch(
            `/api/training/courses/${selectedCourse.id}/lessons`,
            {
              method: "POST",
              body: fd,
            },
          );
        }
      } else {
        res = await fetch(
          `/api/training/courses/${selectedCourse.id}/lessons`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: lessonTitle,
              contentType: lessonType,
              contentBody: lessonBody,
              mediaUrl: lessonUrl || undefined,
              durationMinutes: Number(lessonDuration) || 15,
              disableDownload: lessonDisableDownload,
            }),
          },
        );
      }

      const data = await res.json();
      setUploadingLesson(false);
      if (!res.ok) {
        setError(data.error || "Could not upload training module.");
        return;
      }
      setLessonModalOpen(false);
      setLessonTitle("");
      setLessonBody("");
      setLessonUrl("");
      setLessonFile(null);
      setNotice(`Added module "${data.lesson.title}" to ${selectedCourse.code}.`);
      router.refresh();
    } catch (err) {
      setUploadingLesson(false);
      setError(
        err instanceof Error
          ? err.message
          : "Network error while uploading training media.",
      );
    }
  }

  async function handleDeleteLesson(lessonId: string) {
    if (!selectedCourse) return;
    setError(null);
    const res = await fetch(
      `/api/training/courses/${selectedCourse.id}/lessons/${lessonId}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not delete module.");
      return;
    }
    setNotice("Removed module from course.");
    router.refresh();
  }

  function openNewQuestionModal() {
    setEditingQuestionId(null);
    setQPrompt("");
    setQOptions(["", "", "", ""]);
    setQCorrectIdx(0);
    setQExplanation("");
    setQRefresher(true);
    setQuestionModalOpen(true);
  }

  function openEditQuestionModal(
    q: StudioCourseItem["questions"][number],
  ) {
    setEditingQuestionId(q.id);
    setQPrompt(q.prompt);
    const padded = [...q.options];
    while (padded.length < 4) padded.push("");
    setQOptions(padded);
    setQCorrectIdx(q.correctIndex);
    setQExplanation(q.explanation);
    setQRefresher(q.isRefresher);
    setQuestionModalOpen(true);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse) return;
    setSavingQuestion(true);
    setError(null);
    setNotice(null);

    const nonEmptyPairs = qOptions
      .map((text, idx) => ({ text: text.trim(), wasSelected: idx === qCorrectIdx }))
      .filter((item) => item.text.length > 0);

    if (nonEmptyPairs.length < 2) {
      setSavingQuestion(false);
      setError("Please provide at least 2 answer options.");
      return;
    }

    const mappedCorrect = nonEmptyPairs.findIndex((p) => p.wasSelected);
    const resolvedCorrect = mappedCorrect >= 0 ? mappedCorrect : 0;

    const url = editingQuestionId
      ? `/api/training/courses/${selectedCourse.id}/questions/${editingQuestionId}`
      : `/api/training/courses/${selectedCourse.id}/questions`;
    const method = editingQuestionId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: qPrompt,
        options: nonEmptyPairs.map((p) => p.text),
        correctIndex: resolvedCorrect,
        explanation: qExplanation,
        isRefresher: qRefresher,
      }),
    });
    const data = await res.json();
    setSavingQuestion(false);
    if (!res.ok) {
      setError(data.error || "Could not save question.");
      return;
    }
    setQuestionModalOpen(false);
    setNotice(
      editingQuestionId
        ? "Updated assessment question."
        : "Added new assessment question.",
    );
    router.refresh();
  }

  async function handleDeleteQuestion(questionId: string) {
    if (!selectedCourse) return;
    setError(null);
    const res = await fetch(
      `/api/training/courses/${selectedCourse.id}/questions/${questionId}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Could not delete question.");
      return;
    }
    setNotice("Deleted assessment question.");
    router.refresh();
  }

  async function handleBulkUploadQuestions(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedCourse) return;

    setImportingCsv(true);
    setError(null);
    setNotice(null);
    try {
      const text = await file.text();
      const questions = parseQuestionFileText(file.name, text);
      const res = await fetch(
        `/api/training/courses/${selectedCourse.id}/questions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questions }),
        },
      );
      const data = await res.json();
      setImportingCsv(false);
      if (!res.ok) {
        setError(data.error || "Question file upload failed.");
        return;
      }
      setNotice(
        `Uploaded ${data.createdCount} assessment question(s) into ${selectedCourse.code}.`,
      );
      router.refresh();
    } catch (err) {
      setImportingCsv(false);
      setError(
        err instanceof Error ? err.message : "Failed to parse question file.",
      );
    }
  }

  function downloadSampleCsv() {
    const sample = [
      "prompt,option1,option2,option3,option4,correctOptionNumber,explanation,isRefresher",
      '"How often is this recurring biosafety check required?","Every 6 weeks","Every 5 years","Never","Only once",1,"Recurring 6-week online checks keep competency active without classroom disruption.",true',
      '"What must be verified before starting an online assessment?","Video module completion","Personal social media","External printer","Unverified notes",1,"Staff watch the unit video module before taking the graded check.",true',
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cphl-questions-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="studio-workspace space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">
              {user.role === "SYSADMIN"
                ? "All Units (SysAdmin)"
                : `${user.unit} Unit Aspect`}
            </Badge>
            <span className="text-xs text-foreground-subtle">
              Unit-isolated course, video, and exam management
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-foreground">
            Training Studio
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-foreground-muted">
            Configure recurring training cycles (e.g., every 6 weeks), upload
            private training videos, and create, edit, or bulk-upload exam
            questions for your unit.
          </p>
        </div>

        <Button onClick={() => setNewCourseOpen(true)}>
          <Plus className="h-4 w-4" />
          New Course
        </Button>
      </div>

      {notice && (
        <div className="rounded-md border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-medium text-success">
          {notice}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-md border border-danger/30 bg-danger-soft px-4 py-2.5 text-xs font-medium text-danger"
        >
          {error}
        </div>
      )}

      {/* Course Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {courses.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={selectedCourse?.id === c.id}
            onClick={() => setSelectedId(c.id)}
            className={`rounded-md border px-3.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
              selectedCourse?.id === c.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-foreground hover:bg-surface-muted"
            }`}
          >
            <div className="font-semibold">
              {c.code} · {c.unit}
            </div>
            <div className="opacity-80 truncate max-w-52">{c.title}</div>
          </button>
        ))}
      </div>

      {selectedCourse ? (
        <div className="space-y-6" key={selectedCourse.id}>
          {/* 1. Course Settings & Recurring Cycle */}
          <form
            onSubmit={handleUpdateCourseSettings}
            className="card-surface space-y-4 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Course Settings &amp; Recurring Schedule ({selectedCourse.code})
                </h2>
                <p className="text-xs text-foreground-subtle">
                  Owned by <strong>{selectedCourse.unit}</strong> unit ·{" "}
                  <Link
                    href={`/training/${selectedCourse.id}`}
                    className="text-secondary hover:underline"
                  >
                    Preview Learner View →
                  </Link>
                </p>
              </div>
              <Button type="submit" size="sm" disabled={savingSettings}>
                {savingSettings ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Settings
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-course-title">Course Title</Label>
                <Input
                  id="edit-course-title"
                  name="title"
                  defaultValue={selectedCourse.title}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-course-cycle">
                  Certificate Expiry / Cycle
                </Label>
                <Select
                  id="edit-course-cycle"
                  name="validityDays"
                  defaultValue={String(selectedCourse.validityDays)}
                >
                  <option value="42">Every 6 Weeks (42 days)</option>
                  <option value="90">Quarterly (90 days)</option>
                  <option value="180">Every 6 Months (180 days)</option>
                  <option value="365">Annual (365 days)</option>
                  <option value="730">Biennial (730 days)</option>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-course-pass">Pass Mark (%)</Label>
                  <Input
                    id="edit-course-pass"
                    name="passingScore"
                    type="number"
                    min={50}
                    max={100}
                    defaultValue={selectedCourse.passingScore}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-course-pub">Visibility</Label>
                  <Select
                    id="edit-course-pub"
                    name="isPublished"
                    defaultValue={String(selectedCourse.isPublished)}
                  >
                    <option value="true">Published</option>
                    <option value="false">Draft</option>
                  </Select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-course-desc">Course Description</Label>
              <Textarea
                id="edit-course-desc"
                name="description"
                defaultValue={selectedCourse.description}
                required
              />
            </div>
          </form>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* 2. Training Videos & Modules */}
            <section className="card-surface space-y-4 p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Training Videos &amp; Modules ({selectedCourse.lessons.length})
                  </h2>
                  <p className="text-xs text-foreground-subtle">
                    Direct private uploads for MP4/WEBM videos (up to 45 MB) or
                    PDF handouts.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setLessonModalOpen(true)}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Video / Module
                </Button>
              </div>

              <div className="space-y-2.5">
                {selectedCourse.lessons.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-start justify-between gap-3 rounded-md border border-border bg-surface-muted/30 p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        {l.contentType === "VIDEO" ? (
                          <Video className="h-3.5 w-3.5 shrink-0 text-secondary" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 shrink-0 text-foreground-subtle" />
                        )}
                        <span className="truncate">
                          {l.orderIndex}. {l.title}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-foreground-subtle">
                        {l.contentType} · {l.durationMinutes} min
                        {l.fileName && ` · ${l.fileName}`}
                        {l.sizeBytes ? ` (${formatBytes(l.sizeBytes)})` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(l.id)}
                      aria-label={`Remove module ${l.title}`}
                      className="rounded p-1 text-foreground-subtle hover:bg-danger-soft hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {selectedCourse.lessons.length === 0 && (
                  <p className="py-6 text-center text-xs text-foreground-subtle">
                    No modules yet. Upload a training video or handout to get
                    started.
                  </p>
                )}
              </div>
            </section>

            {/* 3. Assessment Questions: Add, Edit ("Change"), & Bulk Upload */}
            <section className="card-surface space-y-4 p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Assessment Question Bank ({selectedCourse.questions.length})
                  </h2>
                  <p className="text-xs text-foreground-subtle">
                    Add, edit, or upload CSV/JSON question banks for this course.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadSampleCsv}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium text-foreground-muted hover:bg-surface-muted cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV Template
                  </button>

                  <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted">
                    {importingCsv ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-3.5 w-3.5 text-secondary" />
                    )}
                    Upload Questions
                    <input
                      type="file"
                      accept=".csv,.json,text/csv,application/json"
                      className="hidden"
                      aria-label="Upload questions CSV or JSON"
                      onChange={handleBulkUploadQuestions}
                    />
                  </label>

                  <Button size="sm" onClick={openNewQuestionModal}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Question
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                {selectedCourse.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-md border border-border p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-medium text-foreground">
                        {idx + 1}. {q.prompt}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {q.isRefresher && (
                          <Badge variant="info">Refresher</Badge>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditQuestionModal(q)}
                          aria-label={`Edit question ${idx + 1}`}
                          className="rounded p-1 text-foreground-subtle hover:bg-surface-muted hover:text-foreground cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          aria-label={`Delete question ${idx + 1}`}
                          className="rounded p-1 text-foreground-subtle hover:bg-danger-soft hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <ul className="mt-2.5 space-y-1 text-xs">
                      {q.options.map((opt, optIdx) => (
                        <li
                          key={optIdx}
                          className={`flex items-center gap-2 rounded px-2 py-1 ${
                            optIdx === q.correctIndex
                              ? "bg-success-soft font-semibold text-success"
                              : "text-foreground-muted"
                          }`}
                        >
                          {optIdx === q.correctIndex ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <span className="inline-block h-3.5 w-3.5 text-center text-[10px]">
                              •
                            </span>
                          )}
                          <span>{opt}</span>
                        </li>
                      ))}
                    </ul>

                    {q.explanation && (
                      <p className="mt-2 text-[11px] text-foreground-subtle">
                        <strong>Rationale:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                ))}

                {selectedCourse.questions.length === 0 && (
                  <p className="py-8 text-center text-xs text-foreground-subtle">
                    No assessment questions configured yet. Click &ldquo;Add
                    Question&rdquo; or &ldquo;Upload Questions&rdquo; to import a
                    CSV/JSON question bank.
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="card-surface p-10 text-center text-sm text-foreground-subtle">
          <BookOpen className="mx-auto mb-2 h-6 w-6" />
          No courses exist for your unit yet. Click &ldquo;New Course&rdquo; to
          create one.
        </div>
      )}

      {/* New Course Modal */}
      {newCourseOpen && (
        <Modal
          label="Create training course"
          onClose={() => setNewCourseOpen(false)}
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-foreground">
                Create Unit Training Course
              </h2>
              <button
                type="button"
                onClick={() => setNewCourseOpen(false)}
                aria-label="Close dialog"
                className="text-foreground-subtle hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-course-code">Course Code</Label>
                  <Input
                    id="new-course-code"
                    required
                    placeholder="e.g., SAF-6WK-202"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-course-unit">Owning Unit Aspect</Label>
                  <Select
                    id="new-course-unit"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                  >
                    {permittedUnits.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-course-title">Course Title</Label>
                <Input
                  id="new-course-title"
                  required
                  placeholder="e.g., 6-Week Biosafety & PPE Competency Check"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="new-course-cycle">Recurring Cycle</Label>
                  <Select
                    id="new-course-cycle"
                    value={newValidity}
                    onChange={(e) => setNewValidity(e.target.value)}
                  >
                    <option value="42">Every 6 Weeks</option>
                    <option value="90">Quarterly</option>
                    <option value="180">6 Months</option>
                    <option value="365">Annual</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-course-pass">Pass Mark (%)</Label>
                  <Input
                    id="new-course-pass"
                    type="number"
                    min={50}
                    max={100}
                    value={newPassingScore}
                    onChange={(e) => setNewPassingScore(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-course-dur">Duration (min)</Label>
                  <Input
                    id="new-course-dur"
                    type="number"
                    min={5}
                    max={600}
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-course-desc">Description</Label>
                <Textarea
                  id="new-course-desc"
                  required
                  placeholder="Objectives and target staff for this online training…"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={newRefresher}
                  onChange={(e) => setNewRefresher(e.target.checked)}
                />
                Enable fast Refresher Track for certificate renewals
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNewCourseOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={creatingCourse}>
                  {creatingCourse && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Create Course
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* Upload Video / Module Modal */}
      {lessonModalOpen && selectedCourse && (
        <Modal
          label="Upload training video or module"
          onClose={() => setLessonModalOpen(false)}
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-foreground">
                Add Module to {selectedCourse.code}
              </h2>
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                aria-label="Close dialog"
                className="text-foreground-subtle hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddLesson} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="lesson-title">Module Title</Label>
                <Input
                  id="lesson-title"
                  required
                  placeholder="e.g., Video Walkthrough: Cold-Chain & Spill Kit Checks"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-type">Module Format</Label>
                  <Select
                    id="lesson-type"
                    value={lessonType}
                    onChange={(e) =>
                      setLessonType(
                        e.target.value as "VIDEO" | "DOCUMENT" | "ARTICLE",
                      )
                    }
                  >
                    <option value="VIDEO">Training Video (MP4 / WEBM)</option>
                    <option value="DOCUMENT">Reference Handout (PDF / Image)</option>
                    <option value="ARTICLE">Written Reading Module</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-dur">Duration (minutes)</Label>
                  <Input
                    id="lesson-dur"
                    type="number"
                    min={1}
                    max={240}
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(e.target.value)}
                  />
                </div>
              </div>

              {lessonType !== "ARTICLE" && (
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-file">
                    {lessonType === "VIDEO"
                      ? "Upload Video File (MP4, WEBM, MOV · max 45 MB)"
                      : "Upload Handout File (PDF, DOCX, PNG, JPG · max 15 MB)"}
                  </Label>
                  <Input
                    id="lesson-file"
                    type="file"
                    accept={
                      lessonType === "VIDEO"
                        ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                        : ".pdf,.docx,.png,.jpg,.jpeg,.txt"
                    }
                    onChange={(e) =>
                      setLessonFile(e.target.files?.[0] ?? null)
                    }
                  />
                </div>
              )}

              {lessonType === "VIDEO" && (
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-url">
                    Or External HTTPS Video Stream URL (optional if uploading file)
                  </Label>
                  <Input
                    id="lesson-url"
                    type="url"
                    placeholder="https://..."
                    value={lessonUrl}
                    onChange={(e) => setLessonUrl(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="lesson-body">
                  {lessonType === "ARTICLE"
                    ? "Lesson Content"
                    : "Instructor Notes / Transcript Summary (optional)"}
                </Label>
                <Textarea
                  id="lesson-body"
                  required={lessonType === "ARTICLE"}
                  placeholder="Key points staff should pay attention to before taking the assessment…"
                  value={lessonBody}
                  onChange={(e) => setLessonBody(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={lessonDisableDownload}
                  onChange={(e) => setLessonDisableDownload(e.target.checked)}
                />
                Apply confidential viewer watermark &amp; download restriction
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLessonModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={uploadingLesson}>
                  {uploadingLesson ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading Media…
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Save Module
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* Add / Edit Assessment Question Modal */}
      {questionModalOpen && selectedCourse && (
        <Modal
          label="Configure assessment question"
          onClose={() => setQuestionModalOpen(false)}
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-foreground">
                {editingQuestionId
                  ? "Edit Assessment Question"
                  : `Add Question to ${selectedCourse.code}`}
              </h2>
              <button
                type="button"
                onClick={() => setQuestionModalOpen(false)}
                aria-label="Close dialog"
                className="text-foreground-subtle hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveQuestion} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <Label htmlFor="q-prompt">Question Prompt</Label>
                <Textarea
                  id="q-prompt"
                  required
                  placeholder="Enter the competency question…"
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>
                  Answer Options (select the radio button next to the correct
                  answer)
                </Label>
                {qOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct-option"
                      aria-label={`Mark option ${idx + 1} as correct`}
                      checked={qCorrectIdx === idx}
                      onChange={() => setQCorrectIdx(idx)}
                    />
                    <Input
                      aria-label={`Option ${idx + 1}`}
                      required={idx < 2}
                      placeholder={`Option ${idx + 1}${idx >= 2 ? " (optional)" : ""}`}
                      value={opt}
                      onChange={(e) =>
                        setQOptions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? e.target.value : item,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q-explanation">
                  Answer Explanation / Feedback (optional)
                </Label>
                <Input
                  id="q-explanation"
                  placeholder="Why this answer is required by unit SOP…"
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={qRefresher}
                  onChange={(e) => setQRefresher(e.target.checked)}
                />
                Include in 6-week / fast Refresher Assessment pool
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setQuestionModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={savingQuestion}>
                  {savingQuestion && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {editingQuestionId ? "Update Question" : "Save Question"}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
