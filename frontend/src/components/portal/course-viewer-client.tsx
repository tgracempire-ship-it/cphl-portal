"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clapperboard,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  ShieldCheck,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/utils";

interface CourseViewerProps {
  course: {
    id: string;
    code: string;
    title: string;
    description: string;
    unit?: string;
    passingScore: number;
    validityDays: number;
    hasRefresherTrack: boolean;
    refresherMinutes: number | null;
    isPublished?: boolean;
    lessons: Array<{
      id: string;
      orderIndex: number;
      title: string;
      contentType: string;
      contentBody: string;
      mediaUrl?: string | null;
      storageKey?: string | null;
      fileName?: string | null;
      mimeType?: string | null;
      sizeBytes?: number | null;
      disableDownload: boolean;
      durationMinutes: number;
    }>;
    questions: Array<{
      id: string;
      prompt: string;
      options: string[];
      isRefresher: boolean;
    }>;
  };
  viewerLabel: string;
  canMutate: boolean;
  canEditCourse?: boolean;
}

export function CourseViewerClient({
  course,
  viewerLabel,
  canMutate,
  canEditCourse = false,
}: CourseViewerProps) {
  const router = useRouter();
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [useRefresher, setUseRefresher] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    correct: number;
    total: number;
    certificate?: { certificateCode: string; expiryDate: string } | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeLesson = course.lessons[activeLessonIdx];
  const visibleQuestions =
    useRefresher && course.hasRefresherTrack
      ? course.questions.filter((q) => q.isRefresher)
      : course.questions;
  const quizPool =
    visibleQuestions.length > 0 ? visibleQuestions : course.questions;

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/training/courses/${course.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, isRefresher: useRefresher }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error || "Could not grade assessment.");
      return;
    }
    setResult(data);
    router.refresh();
  }

  return (
    <div className="course-workspace space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/training"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Online Training
        </Link>

        {canEditCourse && (
          <Link
            href={`/studio?course=${encodeURIComponent(course.id)}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            <Clapperboard className="h-3.5 w-3.5" />
            Edit Videos &amp; Questions in Studio
          </Link>
        )}
      </div>

      <div className="card-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold tracking-wider text-secondary">
            {course.code}
          </span>
          {course.unit && <Badge variant="neutral">{course.unit} Aspect</Badge>}
          <Badge variant="neutral">Passing Score: {course.passingScore}%</Badge>
          <Badge variant="neutral">
            {course.validityDays === 42
              ? "Recurring: Every 6 Weeks (42d)"
              : `Validity: ${course.validityDays} days`}
          </Badge>
        </div>
        <h1 className="mt-2 font-serif text-3xl font-medium text-foreground">
          {course.title}
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">
          {course.description}
        </p>
      </div>

      {/* Lessons & Video Player */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground-subtle">
            Course Modules ({course.lessons.length})
          </h2>
          {course.lessons.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setActiveLessonIdx(idx)}
              className={`w-full rounded-md border p-3 text-left transition-colors cursor-pointer ${
                idx === activeLessonIdx
                  ? "border-primary bg-primary/5"
                  : "border-border bg-surface hover:bg-surface-muted"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  {l.contentType === "VIDEO" ? (
                    <Video className="h-3.5 w-3.5 shrink-0 text-secondary" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 shrink-0 text-foreground-subtle" />
                  )}
                  {l.orderIndex}. {l.title}
                </span>
                {l.disableDownload && (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-warning" />
                )}
              </div>
              <div className="mt-1 text-[11px] text-foreground-subtle">
                {l.contentType} · {l.durationMinutes} min
                {l.disableDownload && " · Controlled"}
              </div>
            </button>
          ))}
          {course.lessons.length === 0 && (
            <div className="rounded-md border border-border bg-surface p-4 text-xs text-foreground-subtle">
              No video or reading modules have been uploaded to this course yet.
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          {activeLesson && (
            <div className="card-surface relative overflow-hidden p-6">
              {activeLesson.disableDownload && (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2 text-[11px] text-warning">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong>Download-Controlled Material:</strong> Watermarked
                    for <em>{viewerLabel}</em> with print-restricted view CSS.
                    Browser controls deter casual downloads while audit logs
                    record authorized playback.
                  </span>
                </div>
              )}

              <div
                className={
                  activeLesson.disableDownload
                    ? "no-print-restricted watermark-layer relative select-none"
                    : ""
                }
                onContextMenu={
                  activeLesson.disableDownload
                    ? (e) => e.preventDefault()
                    : undefined
                }
              >
                <h3 className="text-lg font-semibold text-foreground">
                  {activeLesson.title}
                </h3>

                {/* Uploaded Private Storage Video Player */}
                {activeLesson.contentType === "VIDEO" &&
                  activeLesson.storageKey && (
                    <div className="mt-4 overflow-hidden rounded-lg border border-border bg-black">
                      <video
                        key={activeLesson.storageKey}
                        controls
                        preload="metadata"
                        controlsList={
                          activeLesson.disableDownload
                            ? "nodownload"
                            : undefined
                        }
                        className="aspect-video w-full bg-black"
                        src={`/api/files/${encodeURIComponent(activeLesson.storageKey)}?inline=1`}
                      >
                        Your browser does not support HTML5 video playback.
                      </video>
                    </div>
                  )}

                {/* External HTTPS Training Video Link */}
                {activeLesson.contentType === "VIDEO" &&
                  !activeLesson.storageKey &&
                  activeLesson.mediaUrl && (
                    <div className="mt-4 rounded-md border border-border bg-surface-muted/40 p-4">
                      <a
                        href={activeLesson.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-medium text-secondary hover:underline"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Open External Video Stream
                      </a>
                    </div>
                  )}

                {/* Uploaded Document / Handout Attachment */}
                {activeLesson.contentType === "DOCUMENT" &&
                  activeLesson.storageKey && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-muted/40 p-3.5">
                      <div className="text-xs">
                        <div className="font-semibold text-foreground">
                          {activeLesson.fileName || "Course Handout"}
                        </div>
                        {activeLesson.sizeBytes ? (
                          <div className="text-foreground-subtle">
                            {formatBytes(activeLesson.sizeBytes)}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={`/api/files/${encodeURIComponent(activeLesson.storageKey)}?inline=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-muted"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          View Online
                        </a>
                        {!activeLesson.disableDownload && (
                          <a
                            href={`/api/files/${encodeURIComponent(activeLesson.storageKey)}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                {activeLesson.contentBody && (
                  <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground-muted">
                    {activeLesson.contentBody}
                  </div>
                )}

                {activeLesson.disableDownload && (
                  <div className="pointer-events-none mt-6 text-right text-[10px] font-mono text-foreground-subtle/60">
                    CONFIDENTIAL · {viewerLabel}
                  </div>
                )}
              </div>

              <div className="print-restricted-message p-6 text-center text-sm text-danger">
                Printing is restricted for this controlled CPHL training module.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Assessment & Auto E-Certificate */}
      <div className="card-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Competency Assessment &amp; E-Certificate Issuance
            </h2>
            <p className="text-xs text-foreground-muted">
              Achieve at least {course.passingScore}% to automatically record
              your mark and receive a new linked E-certificate.
            </p>
          </div>
          {course.hasRefresherTrack && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={useRefresher}
                onChange={(e) => {
                  setUseRefresher(e.target.checked);
                  setAnswers({});
                  setResult(null);
                }}
              />
              Use Shorter Refresher Track ({course.refresherMinutes ?? 15} min)
            </label>
          )}
        </div>

        {result && (
          <div
            className={`mt-5 rounded-lg border p-4 text-sm ${
              result.passed
                ? "border-success/30 bg-success-soft text-success"
                : "border-danger/30 bg-danger-soft text-danger"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {result.passed ? (
                <Award className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
              Score: {result.score}% ({result.correct}/{result.total}) —{" "}
              {result.passed
                ? "PASSED! E-Certificate Issued"
                : "Did not meet passing score"}
            </div>
            {result.certificate && (
              <p className="mt-1.5 text-xs">
                Certificate Code:{" "}
                <strong className="font-mono">
                  {result.certificate.certificateCode}
                </strong>{" "}
                · Any previous certificate has been preserved as{" "}
                <em>Renewed</em>.
              </p>
            )}
          </div>
        )}

        {quizPool.length === 0 ? (
          <p className="mt-6 text-sm text-foreground-subtle">
            Assessment questions are currently being prepared by the unit
            training coordinator.
          </p>
        ) : (
          <form onSubmit={handleSubmitQuiz} className="mt-6 space-y-5">
            {quizPool.map((q, idx) => (
              <fieldset
                key={q.id}
                className="rounded-md border border-border p-4"
              >
                <legend className="px-1 text-sm font-medium text-foreground">
                  {idx + 1}. {q.prompt}
                </legend>
                <div className="mt-2 space-y-2">
                  {q.options.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className="flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 text-sm text-foreground-muted hover:bg-surface-muted"
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        required
                        checked={answers[q.id] === optIdx}
                        onChange={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            {error && (
              <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}

            {canMutate ? (
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Submit Assessment
              </Button>
            ) : (
              <p className="text-xs text-foreground-subtle">
                Read-only Auditor accounts cannot submit assessments.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
