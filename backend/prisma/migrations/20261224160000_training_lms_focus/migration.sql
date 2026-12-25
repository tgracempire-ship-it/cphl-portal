-- Pivot CPHL portal to dedicated Online Training, Video & Certification LMS
-- Remove SharePoint-overlapping Document, Project, and Safety CAPA tables
DROP TABLE IF EXISTS "CommentAttachment" CASCADE;
DROP TABLE IF EXISTS "DocumentComment" CASCADE;
DROP TABLE IF EXISTS "DocumentVersion" CASCADE;
DROP TABLE IF EXISTS "Document" CASCADE;
DROP TABLE IF EXISTS "ProjectTask" CASCADE;
DROP TABLE IF EXISTS "ProjectReview" CASCADE;
DROP TABLE IF EXISTS "ProjectMember" CASCADE;
DROP TABLE IF EXISTS "CapaAction" CASCADE;
DROP TABLE IF EXISTS "Incident" CASCADE;
DROP TABLE IF EXISTS "Project" CASCADE;

-- Add unit ownership and timestamps to Course
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "unit" TEXT NOT NULL DEFAULT 'GENERAL';
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Course" ALTER COLUMN "validityDays" SET DEFAULT 42;
CREATE INDEX IF NOT EXISTS "Course_unit_isPublished_idx" ON "Course"("unit", "isPublished");

-- Add private storage video/document fields to CourseLesson
ALTER TABLE "CourseLesson" ADD COLUMN IF NOT EXISTS "storageKey" TEXT;
ALTER TABLE "CourseLesson" ADD COLUMN IF NOT EXISTS "fileName" TEXT;
ALTER TABLE "CourseLesson" ADD COLUMN IF NOT EXISTS "mimeType" TEXT;
ALTER TABLE "CourseLesson" ADD COLUMN IF NOT EXISTS "sizeBytes" INTEGER;
ALTER TABLE "CourseLesson" ADD COLUMN IF NOT EXISTS "sha256" TEXT;
ALTER TABLE "CourseLesson" ALTER COLUMN "contentType" SET DEFAULT 'VIDEO';
ALTER TABLE "CourseLesson" ALTER COLUMN "contentBody" SET DEFAULT '';
CREATE INDEX IF NOT EXISTS "CourseLesson_storageKey_idx" ON "CourseLesson"("storageKey");

CREATE INDEX IF NOT EXISTS "QuizAttempt_createdAt_idx" ON "QuizAttempt"("createdAt");
