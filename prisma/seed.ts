import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function writeSeedFile(name: string, content: string) {
  const dir = path.resolve(process.cwd(), "storage", "uploads");
  await fs.mkdir(dir, { recursive: true });
  const buf = Buffer.from(content, "utf-8");
  const key = `seed-${name}`;
  await fs.writeFile(path.join(dir, key), buf);
  return {
    storageKey: key,
    sizeBytes: buf.length,
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
  };
}

function addDays(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Seeding CPHL Digital Ecosystem (demo data)...");

  const demoPasswordHash = hashPassword("CphlDemo!2026");

  // 1. Users across every role
  const usersData = [
    {
      email: "admin@cphl.demo",
      fullName: "Dr. Adebayo Ogunleye",
      title: "Director, Digital Systems & Governance",
      role: "SYSADMIN",
      unit: "GENERAL",
      clearanceStatus: "CLEARED",
    },
    {
      email: "auditor@cphl.demo",
      fullName: "Dr. Zainab Mohammed",
      title: "Independent Quality & Compliance Auditor",
      role: "AUDITOR",
      unit: "GENERAL",
      clearanceStatus: "CLEARED",
    },
    {
      email: "qms.lead@cphl.demo",
      fullName: "Mrs. Funmilayo Adeyemi",
      title: "Head, Quality Management Systems (QMS)",
      role: "TIER2_LEADER",
      unit: "QMS",
      clearanceStatus: "CLEARED",
    },
    {
      email: "safety.lead@cphl.demo",
      fullName: "Mr. Chinedu Okafor",
      title: "Chief Biosafety & Biosecurity Officer",
      role: "TIER2_LEADER",
      unit: "SAFETY",
      clearanceStatus: "CLEARED",
    },
    {
      email: "qms.member@cphl.demo",
      fullName: "Toluwani Balogun",
      title: "Quality Assurance Specialist",
      role: "TIER2_MEMBER",
      unit: "QMS",
      clearanceStatus: "CLEARED",
    },
    {
      email: "safety.member@cphl.demo",
      fullName: "Amina Ibrahim",
      title: "Biosafety Officer",
      role: "TIER2_MEMBER",
      unit: "SAFETY",
      clearanceStatus: "CLEARED",
    },
    {
      email: "staff@cphl.demo",
      fullName: "Samuel Alabi",
      title: "Senior Medical Laboratory Scientist",
      role: "GENERAL_USER",
      unit: "GENERAL",
      clearanceStatus: "PENDING_RETRAINING",
    },
  ];

  const users: Record<string, { id: string; email: string; fullName: string; role: string; unit: string }> = {};
  for (const u of usersData) {
    const record = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullName: u.fullName,
        title: u.title,
        role: u.role,
        unit: u.unit,
        clearanceStatus: u.clearanceStatus,
      },
      create: {
        ...u,
        passwordHash: demoPasswordHash,
      },
    });
    users[u.email] = record;
  }

  // 2. Programs
  const bsl3Program = await prisma.program.upsert({
    where: { code: "BSL-3" },
    update: {},
    create: {
      code: "BSL-3",
      name: "BSL-3 High-Containment Operations",
      description:
        "Mandatory biosafety, containment discipline, and incident response program required prior to BSL-3 laboratory clearance.",
    },
  });

  const genomicsProgram = await prisma.program.upsert({
    where: { code: "GENOMICS" },
    update: {},
    create: {
      code: "GENOMICS",
      name: "Genomics & Pathogen Sequencing",
      description:
        "Sequencing workflow validation, contamination control, and bioinformatics quality assurance for molecular surveillance.",
    },
  });

  const generalLabProgram = await prisma.program.upsert({
    where: { code: "GENERAL_LAB" },
    update: {},
    create: {
      code: "GENERAL_LAB",
      name: "General Reference Laboratory",
      description:
        "Core institutional onboarding, sample custody, and QMS documentation standards across legacy and central wings.",
    },
  });

  // 3. Courses
  const bsl3Course = await prisma.course.upsert({
    where: { code: "BSL3-CORE-101" },
    update: {},
    create: {
      code: "BSL3-CORE-101",
      title: "BSL-3 Containment & Biosafety Fundamentals",
      description:
        "Essential practices for safe high-containment operations, PPE donning/doffing sequence, waste autoclaving, and emergency escalation.",
      category: "BSL3",
      validityDays: 365,
      passingScore: 80,
      maxRetakes: 3,
      hasRefresherTrack: true,
      refresherMinutes: 15,
      durationMinutes: 60,
      isStandalone: false,
    },
  });

  const genomicsCourse = await prisma.course.upsert({
    where: { code: "GEN-SEQ-201" },
    update: {},
    create: {
      code: "GEN-SEQ-201",
      title: "Pathogen Genomics Quality & Contamination Control",
      description:
        "Amplicon and metagenomic library preparation safeguards, negative control review, and metadata integrity.",
      category: "GENOMICS",
      validityDays: 365,
      passingScore: 80,
      maxRetakes: 3,
      hasRefresherTrack: false,
      durationMinutes: 50,
      isStandalone: false,
    },
  });

  const qmsCourse = await prisma.course.upsert({
    where: { code: "QMS-ISO-102" },
    update: {},
    create: {
      code: "QMS-ISO-102",
      title: "ISO 15189 Document Control & Audit Readiness",
      description:
        "Version discipline, controlled document review workflows, non-conformance logging, and CAPA verification.",
      category: "QMS",
      validityDays: 730,
      passingScore: 75,
      maxRetakes: 4,
      hasRefresherTrack: true,
      refresherMinutes: 20,
      durationMinutes: 40,
      isStandalone: true,
    },
  });

  const safetyCourse = await prisma.course.upsert({
    where: { code: "SAF-INC-105" },
    update: {},
    create: {
      code: "SAF-INC-105",
      title: "Spill Response & Near-Miss Reporting",
      description:
        "Recognizing laboratory near misses, immediate containment steps, decontamination timelines, and CAPA handoff.",
      category: "SAFETY",
      validityDays: 180,
      passingScore: 80,
      maxRetakes: 3,
      hasRefresherTrack: true,
      refresherMinutes: 10,
      durationMinutes: 35,
      isStandalone: true,
    },
  });

  // Program -> Compulsory course links
  await prisma.programTraining.upsert({
    where: { programId_courseId: { programId: bsl3Program.id, courseId: bsl3Course.id } },
    update: {},
    create: { programId: bsl3Program.id, courseId: bsl3Course.id, isCompulsory: true },
  });
  await prisma.programTraining.upsert({
    where: { programId_courseId: { programId: bsl3Program.id, courseId: safetyCourse.id } },
    update: {},
    create: { programId: bsl3Program.id, courseId: safetyCourse.id, isCompulsory: true },
  });
  await prisma.programTraining.upsert({
    where: { programId_courseId: { programId: genomicsProgram.id, courseId: genomicsCourse.id } },
    update: {},
    create: { programId: genomicsProgram.id, courseId: genomicsCourse.id, isCompulsory: true },
  });
  await prisma.programTraining.upsert({
    where: { programId_courseId: { programId: generalLabProgram.id, courseId: qmsCourse.id } },
    update: {},
    create: { programId: generalLabProgram.id, courseId: qmsCourse.id, isCompulsory: true },
  });

  // Course Lessons (idempotent check)
  const existingLessons = await prisma.courseLesson.count({ where: { courseId: bsl3Course.id } });
  if (existingLessons === 0) {
    await prisma.courseLesson.createMany({
      data: [
        {
          courseId: bsl3Course.id,
          orderIndex: 1,
          title: "Containment Principles & Personnel Discipline",
          contentType: "DOCUMENT",
          disableDownload: true,
          durationMinutes: 20,
          contentBody:
            "Controlled laboratory environments rely on layered administrative procedures, validated primary containment equipment, and disciplined personnel habits.\n\nKey institutional rules (generalized public-safe training overview):\n• Verify current medical and retraining clearance before beginning any containment shift.\n• Follow dual-check protocols for waste staging and decontamination logs.\n• Report any unexpected equipment alert, seal compromise, or procedural deviation immediately via the Safety Incident module.\n\nNote: This internal module uses dynamic user watermarking and print-restricted view styling. Authorized personnel remain bound by institutional confidentiality policy.",
        },
        {
          courseId: bsl3Course.id,
          orderIndex: 2,
          title: "PPE Sequencing & Ergonomic Fatigue Controls",
          contentType: "VIDEO",
          disableDownload: true,
          durationMinutes: 20,
          contentBody:
            "Review the standardized buddy-checked donning and doffing sequence.\n\n1. Inspect integrity of disposable sleeves, eye protection, and respirator fit-check indicator prior to entry.\n2. Limit continuous high-containment bench shifts to institutional maximum intervals to reduce fatigue-related errors.\n3. Document all glove changes or near-misses in the post-shift safety brief.",
        },
        {
          courseId: bsl3Course.id,
          orderIndex: 3,
          title: "Emergency Escalation & Near-Miss Reporting",
          contentType: "ARTICLE",
          disableDownload: false,
          durationMinutes: 20,
          contentBody:
            "Every near-miss is a leading indicator that prevents severe incidents.\n\nWhen an incident or near-miss occurs:\n• Pause non-essential activity and notify the shift supervisor.\n• Isolate affected bench area in accordance with unit SOP.\n• Log the event in the CPHL Safety Portal within 24 hours so CAPA actions can be linked to QMS follow-up projects.",
        },
        {
          courseId: genomicsCourse.id,
          orderIndex: 1,
          title: "Unidirectional Workflow & Amplicon Control",
          contentType: "DOCUMENT",
          disableDownload: true,
          durationMinutes: 25,
          contentBody:
            "Molecular sequencing accuracy depends on strict separation of pre-PCR reagent preparation, nucleic acid extraction, and post-PCR library handling.\n\n• Never transfer racks, pipettes, or lab coats backwards across workflow zones.\n• Include no-template negative controls on every batch plate.\n• Archive QC metrics alongside the project record prior to reporting.",
        },
        {
          courseId: qmsCourse.id,
          orderIndex: 1,
          title: "Document Lifecycle & Version Integrity",
          contentType: "DOCUMENT",
          disableDownload: false,
          durationMinutes: 20,
          contentBody:
            "Every controlled SOP, policy, or work instruction must move through the standardized review workflow:\nSubmitted → Under Review → Revisions Requested → Approved.\n\nNew uploads always create an immutable new version number so historical drafts and reviewer attachments remain available for independent audits.",
        },
        {
          courseId: safetyCourse.id,
          orderIndex: 1,
          title: "Immediate Containment & CAPA Linkage",
          contentType: "ARTICLE",
          disableDownload: false,
          durationMinutes: 20,
          contentBody:
            "Upon observing a spill or safety hazard, follow the Alert–Isolate–Decontaminate–Document sequence.\n\nEvery incident classified as Medium, High, or Critical requires at least one tracked Corrective or Preventive Action (CAPA) with an assigned owner and due date.",
        },
      ],
    });
  }

  // Quiz Questions
  const existingQuestions = await prisma.quizQuestion.count({ where: { courseId: bsl3Course.id } });
  if (existingQuestions === 0) {
    await prisma.quizQuestion.createMany({
      data: [
        {
          courseId: bsl3Course.id,
          prompt: "What happens if a mandatory BSL-3 certificate expires without renewal?",
          optionsJson: JSON.stringify([
            "No action is taken until annual review",
            "User is automatically flagged as Pending Retraining and Tier 2 Lead is notified",
            "The old certificate is deleted from history",
            "Only a reminder email is sent to General Users",
          ]),
          correctIndex: 1,
          explanation: "Expired mandatory BSL-3 certificates trigger Pending Retraining status and preserve full certificate history.",
          isRefresher: true,
        },
        {
          courseId: bsl3Course.id,
          prompt: "When completing retraining, how should the system handle the previous E-certificate?",
          optionsJson: JSON.stringify([
            "Overwrite the expiry date in place",
            "Delete the previous certificate",
            "Mark the old one Renewed and issue a new linked E-certificate",
            "Export it offline and clear the database",
          ]),
          correctIndex: 2,
          explanation: "Maintaining an immutable chain ensures auditors can verify historical compliance.",
          isRefresher: true,
        },
        {
          courseId: bsl3Course.id,
          prompt: "Within what timeframe should a laboratory near-miss ideally be logged in the Safety Portal?",
          optionsJson: JSON.stringify([
            "Within 24 hours",
            "Only at the end of the quarter",
            "Only if equipment was damaged",
            "After verbal approval from an external auditor",
          ]),
          correctIndex: 0,
          explanation: "Prompt logging supports timely root-cause investigation and CAPA tracking.",
          isRefresher: false,
        },
        {
          courseId: genomicsCourse.id,
          prompt: "Why are no-template negative controls included on every sequencing batch?",
          optionsJson: JSON.stringify([
            "To increase reagent consumption",
            "To detect potential cross-contamination or amplicon carryover",
            "To skip library quality checks",
            "To replace bioinformatics QC",
          ]),
          correctIndex: 1,
          explanation: "Negative controls verify that observed reads do not originate from reagent or environmental contamination.",
          isRefresher: false,
        },
        {
          courseId: qmsCourse.id,
          prompt: "Which role has permission to give final approval to a QMS unit document?",
          optionsJson: JSON.stringify([
            "General User",
            "Compliance Auditor",
            "QMS Tier 2 Leader (or SysAdmin)",
            "Any external visitor",
          ]),
          correctIndex: 2,
          explanation: "Auditors are strictly read-only; approvals require the unit's Tier 2 Leader or SysAdmin.",
          isRefresher: true,
        },
        {
          courseId: safetyCourse.id,
          prompt: "What is the correct first step when identifying a near-miss or spill hazard?",
          optionsJson: JSON.stringify([
            "Continue working and finish the batch",
            "Alert nearby staff and isolate the affected area",
            "Delete the incident log draft",
            "Wait for the monthly safety committee meeting",
          ]),
          correctIndex: 1,
          explanation: "Immediate alerting and area isolation prevent exposure while decontamination protocols are engaged.",
          isRefresher: true,
        },
      ],
    });
  }

  // Program Enrollments
  const staff = users["staff@cphl.demo"];
  const qmsLead = users["qms.lead@cphl.demo"];
  const safetyLead = users["safety.lead@cphl.demo"];
  const qmsMember = users["qms.member@cphl.demo"];
  const safetyMember = users["safety.member@cphl.demo"];
  const admin = users["admin@cphl.demo"];

  await prisma.programEnrollment.upsert({
    where: { userId_programId: { userId: staff.id, programId: bsl3Program.id } },
    update: { status: "PENDING_RETRAINING" },
    create: { userId: staff.id, programId: bsl3Program.id, status: "PENDING_RETRAINING" },
  });
  await prisma.programEnrollment.upsert({
    where: { userId_programId: { userId: staff.id, programId: genomicsProgram.id } },
    update: {},
    create: { userId: staff.id, programId: genomicsProgram.id, status: "ACTIVE" },
  });
  await prisma.programEnrollment.upsert({
    where: { userId_programId: { userId: safetyMember.id, programId: bsl3Program.id } },
    update: {},
    create: { userId: safetyMember.id, programId: bsl3Program.id, status: "ACTIVE" },
  });

  // Course Enrollments
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: staff.id, courseId: bsl3Course.id } },
    update: {},
    create: { userId: staff.id, courseId: bsl3Course.id, status: "IN_PROGRESS", progressPercent: 60, isMandatory: true },
  });
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: staff.id, courseId: genomicsCourse.id } },
    update: {},
    create: { userId: staff.id, courseId: genomicsCourse.id, status: "COMPLETED", progressPercent: 100, isMandatory: true, completedAt: addDays(-45) },
  });
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: staff.id, courseId: safetyCourse.id } },
    update: {},
    create: { userId: staff.id, courseId: safetyCourse.id, status: "IN_PROGRESS", progressPercent: 50, isMandatory: true },
  });

  // 4. Certificates demonstrating full lifecycle
  const oldCert = await prisma.certificate.upsert({
    where: { certificateCode: "CPHL-BSL3CO-2024-A102F" },
    update: {},
    create: {
      certificateCode: "CPHL-BSL3CO-2024-A102F",
      userId: staff.id,
      courseId: bsl3Course.id,
      issueDate: addDays(-740),
      validityDays: 365,
      expiryDate: addDays(-375),
      status: "RENEWED",
      score: 88,
    },
  });

  await prisma.certificate.upsert({
    where: { certificateCode: "CPHL-BSL3CO-2025-B884C" },
    update: {},
    create: {
      certificateCode: "CPHL-BSL3CO-2025-B884C",
      userId: staff.id,
      courseId: bsl3Course.id,
      issueDate: addDays(-370),
      validityDays: 365,
      expiryDate: addDays(-5),
      status: "EXPIRED",
      score: 92,
      previousCertId: oldCert.id,
    },
  });

  await prisma.certificate.upsert({
    where: { certificateCode: "CPHL-SAF105-2026-C312D" },
    update: {},
    create: {
      certificateCode: "CPHL-SAF105-2026-C312D",
      userId: safetyMember.id,
      courseId: safetyCourse.id,
      issueDate: addDays(-174),
      validityDays: 180,
      expiryDate: addDays(6),
      status: "EXPIRING_SOON",
      score: 90,
    },
  });

  await prisma.certificate.upsert({
    where: { certificateCode: "CPHL-GENSEQ-2026-D991E" },
    update: {},
    create: {
      certificateCode: "CPHL-GENSEQ-2026-D991E",
      userId: staff.id,
      courseId: genomicsCourse.id,
      issueDate: addDays(-45),
      validityDays: 365,
      expiryDate: addDays(320),
      status: "VALID",
      score: 95,
    },
  });

  await prisma.certificate.upsert({
    where: { certificateCode: "CPHL-QMS102-2026-E440K" },
    update: {},
    create: {
      certificateCode: "CPHL-QMS102-2026-E440K",
      userId: qmsMember.id,
      courseId: qmsCourse.id,
      issueDate: addDays(-90),
      validityDays: 730,
      expiryDate: addDays(640),
      status: "VALID",
      score: 96,
    },
  });

  // 5. Documents with versions, threaded comments, and attachment
  const sopV1 = await writeSeedFile(
    "SOP-QMS-014-v1.txt",
    "CPHL Controlled Document (DEMO)\nSOP-QMS-014 v1.0 — Sample Custody & Transport Verification\n\n1. Purpose: Standardize custody handover checks.\n2. Scope: Receiving bay and reference diagnostic labs.\n3. Draft status: Initial submission for unit review.\n"
  );
  const sopV2 = await writeSeedFile(
    "SOP-QMS-014-v2.txt",
    "CPHL Controlled Document (DEMO)\nSOP-QMS-014 v2.0 — Sample Custody & Transport Verification\n\n1. Purpose: Standardize custody handover checks including cold-chain temperature verification.\n2. Scope: Receiving bay, reference diagnostic labs, and genomics intake.\n3. Updated per QMS Lead feedback on barcode scan reconciliation.\n"
  );
  const safetyDocFile = await writeSeedFile(
    "SOP-SAF-008-v1.txt",
    "CPHL Safety Guidance (DEMO)\nSOP-SAF-008 v1.0 — Decontamination Log Reconciliation\n\nHigh-level administrative procedure for verifying autoclave biological indicator logs.\n(Demo placeholder — no sensitive facility floorplans included.)\n"
  );
  const reviewNoteFile = await writeSeedFile(
    "review-markup-notes.txt",
    "Review Markup Notes (DEMO)\nLine 14: Please clarify cold-chain excursion escalation threshold.\nLine 28: Add reference to CAPA linkage form.\n"
  );

  const doc1 = await prisma.document.upsert({
    where: { docNumber: "CPHL-QMS-SOP-014" },
    update: {},
    create: {
      docNumber: "CPHL-QMS-SOP-014",
      title: "Sample Custody & Cold-Chain Verification SOP",
      description:
        "Standard operating procedure covering sample intake reconciliation, temperature indicator verification, and rejection criteria.",
      unit: "QMS",
      category: "SOP",
      status: "UNDER_REVIEW",
      uploaderId: qmsMember.id,
    },
  });

  const existingV = await prisma.documentVersion.count({ where: { documentId: doc1.id } });
  if (existingV === 0) {
    await prisma.documentVersion.create({
      data: {
        documentId: doc1.id,
        versionNumber: 1,
        fileName: "SOP-QMS-014-v1.txt",
        storageKey: sopV1.storageKey,
        mimeType: "text/plain",
        sizeBytes: sopV1.sizeBytes,
        sha256: sopV1.sha256,
        changeSummary: "Initial draft submission.",
        uploadedById: qmsMember.id,
      },
    });
    const v2 = await prisma.documentVersion.create({
      data: {
        documentId: doc1.id,
        versionNumber: 2,
        fileName: "SOP-QMS-014-v2.txt",
        storageKey: sopV2.storageKey,
        mimeType: "text/plain",
        sizeBytes: sopV2.sizeBytes,
        sha256: sopV2.sha256,
        changeSummary: "Added barcode reconciliation and cold-chain threshold wording.",
        uploadedById: qmsMember.id,
      },
    });
    await prisma.document.update({
      where: { id: doc1.id },
      data: { currentVersionId: v2.id },
    });

    const comment = await prisma.documentComment.create({
      data: {
        documentId: doc1.id,
        authorId: qmsLead.id,
        body: "Strong revision on intake reconciliation. Please double-check the temperature excursion escalation wording attached here before final approval.",
      },
    });
    await prisma.commentAttachment.create({
      data: {
        commentId: comment.id,
        fileName: "review-markup-notes.txt",
        storageKey: reviewNoteFile.storageKey,
        mimeType: "text/plain",
        sizeBytes: reviewNoteFile.sizeBytes,
        sha256: reviewNoteFile.sha256,
      },
    });
  }

  const doc2 = await prisma.document.upsert({
    where: { docNumber: "CPHL-SAF-SOP-008" },
    update: {},
    create: {
      docNumber: "CPHL-SAF-SOP-008",
      title: "Autoclave Verification & Decontamination Log SOP",
      description: "Weekly biological indicator verification and waste log review protocol.",
      unit: "SAFETY",
      category: "SOP",
      status: "APPROVED",
      uploaderId: safetyMember.id,
    },
  });

  if ((await prisma.documentVersion.count({ where: { documentId: doc2.id } })) === 0) {
    const v1 = await prisma.documentVersion.create({
      data: {
        documentId: doc2.id,
        versionNumber: 1,
        fileName: "SOP-SAF-008-v1.txt",
        storageKey: safetyDocFile.storageKey,
        mimeType: "text/plain",
        sizeBytes: safetyDocFile.sizeBytes,
        sha256: safetyDocFile.sha256,
        changeSummary: "Approved annual update.",
        uploadedById: safetyMember.id,
      },
    });
    await prisma.document.update({
      where: { id: doc2.id },
      data: { currentVersionId: v1.id },
    });
  }

  // 6. Projects with Google Docs/Sheets URLs & review loop
  const proj1 = await prisma.project.upsert({
    where: { code: "PRJ-QMS-2026-01" },
    update: {},
    create: {
      code: "PRJ-QMS-2026-01",
      title: "Q3 Internal Audit Readiness Pack",
      description:
        "Compile unit SOP revision summaries, equipment calibration matrices, and staff training compliance snapshots using the linked shared Google Sheet.",
      unit: "QMS",
      status: "READY_FOR_REVIEW",
      priority: "HIGH",
      externalWorkspaceUrl: "https://docs.google.com/spreadsheets/d/1CPHL-DEMO-AUDIT-READINESS",
      dueDate: addDays(14),
      initiatorId: qmsLead.id,
    },
  });

  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: proj1.id, userId: qmsMember.id } },
    update: {},
    create: { projectId: proj1.id, userId: qmsMember.id, role: "ASSIGNEE" },
  });
  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: proj1.id, userId: staff.id } },
    update: {},
    create: { projectId: proj1.id, userId: staff.id, role: "ASSIGNEE" },
  });

  if ((await prisma.projectTask.count({ where: { projectId: proj1.id } })) === 0) {
    const t1 = await prisma.projectTask.create({
      data: {
        projectId: proj1.id,
        title: "Verify controlled SOP index against active versions",
        isCompleted: true,
        assigneeId: qmsMember.id,
        dueDate: addDays(5),
      },
    });
    await prisma.projectTask.create({
      data: {
        projectId: proj1.id,
        parentId: t1.id,
        title: "Cross-check archival references for legacy lab forms",
        isCompleted: true,
        assigneeId: staff.id,
      },
    });
    await prisma.projectTask.create({
      data: {
        projectId: proj1.id,
        title: "Reconcile calibration certificates in linked Google Sheet",
        isCompleted: false,
        assigneeId: staff.id,
        dueDate: addDays(10),
      },
    });
    await prisma.projectReview.create({
      data: {
        projectId: proj1.id,
        reviewerId: qmsMember.id,
        decision: "READY_FOR_REVIEW",
        feedback: "Draft matrix updated in the linked Google Sheet. Ready for @qms.lead review.",
      },
    });
  }

  const proj2 = await prisma.project.upsert({
    where: { code: "PRJ-SAF-2026-02" },
    update: {},
    create: {
      code: "PRJ-SAF-2026-02",
      title: "Spill Kit Standardization & Signage Review",
      description:
        "Audit spill kit expiry dates across general laboratory wings and document replenishment schedule.",
      unit: "SAFETY",
      status: "IN_PROGRESS",
      priority: "MEDIUM",
      externalWorkspaceUrl: "https://docs.google.com/document/d/1CPHL-DEMO-SPILL-KIT-REVIEW",
      dueDate: addDays(21),
      initiatorId: safetyLead.id,
    },
  });

  await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: proj2.id, userId: safetyMember.id } },
    update: {},
    create: { projectId: proj2.id, userId: safetyMember.id, role: "ASSIGNEE" },
  });

  // 7. Safety Incidents & CAPA linked to QMS project
  const inc1 = await prisma.incident.upsert({
    where: { referenceCode: "SAF-2026-0041" },
    update: {},
    create: {
      referenceCode: "SAF-2026-0041",
      type: "NEAR_MISS",
      severity: "MEDIUM",
      title: "Loose secondary containment latch during rack transfer",
      description:
        "A technician identified a worn latch on a secondary transfer carrier before movement. No spill or exposure occurred; carrier was immediately tagged out.",
      locationArea: "Sample Reception Annex (General Wing)",
      occurredAt: addDays(-3),
      status: "CAPA_IN_PROGRESS",
      reporterId: staff.id,
      linkedProjectId: proj1.id,
    },
  });

  if ((await prisma.capaAction.count({ where: { incidentId: inc1.id } })) === 0) {
    await prisma.capaAction.create({
      data: {
        incidentId: inc1.id,
        actionType: "CORRECTIVE",
        title: "Replace affected carrier latch and re-inspect batch",
        description: "Remove carrier #14 from service and inspect remaining carriers of the same procurement lot.",
        ownerId: safetyMember.id,
        dueDate: addDays(7),
        status: "IN_PROGRESS",
      },
    });
    await prisma.capaAction.create({
      data: {
        incidentId: inc1.id,
        actionType: "PREVENTIVE",
        title: "Add latch integrity check to pre-shift log",
        description: "Include a 1-line visual verification step in the daily intake readiness checklist.",
        ownerId: qmsMember.id,
        dueDate: addDays(14),
        status: "OPEN",
      },
    });
  }

  // 8. Shared Calendar Events
  if ((await prisma.calendarEvent.count()) === 0) {
    await prisma.calendarEvent.createMany({
      data: [
        {
          title: "Q3 Internal QMS Document Audit",
          description: "Unit-wide SOP version check and review backlog clearance.",
          eventType: "QMS_AUDIT",
          unit: "QMS",
          startsAt: addDays(4),
          endsAt: addDays(4),
          location: "QMS Conference Room / Hybrid",
          createdById: qmsLead.id,
        },
        {
          title: "Annual Spill Response Tabletop Drill",
          description: "Cross-unit tabletop coordination exercise (administrative overview).",
          eventType: "SAFETY_DRILL",
          unit: "SAFETY",
          startsAt: addDays(9),
          endsAt: addDays(9),
          location: "Training Auditorium",
          createdById: safetyLead.id,
        },
        {
          title: "BSL-3 Retraining Cohort — Session A",
          description: "Refresher session for staff with expiring or overdue certifications.",
          eventType: "TRAINING_COHORT",
          unit: "GENERAL",
          startsAt: addDays(12),
          endsAt: addDays(12),
          location: "LMS Online + Briefing Room 2",
          createdById: admin.id,
        },
      ],
    });
  }

  // 9. Public & Internal Announcements
  if ((await prisma.announcement.count()) === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: "Strengthening Regional Genomic Surveillance Capacity",
          summary:
            "Illustrative placeholder brief highlighting CPHL's ongoing modernization of molecular sequencing workflows.",
          body: "This placeholder announcement demonstrates how CPHL publishes verified institutional updates, sequencing milestones, and regional surveillance collaborations. Replace with approved communications prior to public launch.",
          category: "NEWS",
          isPublic: true,
          publishedAt: addDays(-6),
          authorId: admin.id,
        },
        {
          title: "Seasonal Outbreak Preparedness & Sample Referral Guidance",
          summary:
            "Updated referral packaging reminder for partner facilities submitting diagnostic specimens.",
          body: "Placeholder institutional brief reminding partner laboratories to verify cold-chain integrity and complete chain-of-custody forms prior to sample dispatch.",
          category: "OUTBREAK_BRIEF",
          isPublic: true,
          publishedAt: addDays(-12),
          authorId: admin.id,
        },
        {
          title: "Mandatory QMS Refresher Window Now Open",
          summary:
            "All staff assigned to BSL-3 or General Lab programs should verify E-certificate validity dates inside the LMS.",
          body: "Internal notice: Please review your certificate expiry timeline under Training LMS. Certificates expiring within 7 days automatically trigger Tier 2 Leader notifications.",
          category: "TRAINING",
          isPublic: false,
          publishedAt: addDays(-2),
          authorId: qmsLead.id,
        },
      ],
    });
  }

  // 10. Notifications
  if ((await prisma.notification.count()) === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: staff.id,
          title: "BSL-3 Certificate Expired — Retraining Required",
          message:
            "Your certificate (CPHL-BSL3CO-2025-B884C) expired 5 days ago. Your clearance status is set to Pending Retraining.",
          priority: "URGENT",
          category: "CERTIFICATE",
          linkUrl: `/training/${bsl3Course.id}`,
        },
        {
          userId: safetyLead.id,
          title: "Escalation: Samuel Alabi — BSL3-CORE-101",
          message: "Mandatory BSL-3 certificate expired 5 days ago. Profile flagged on Safety compliance overview.",
          priority: "URGENT",
          category: "CERTIFICATE",
          linkUrl: "/training?tab=compliance",
        },
        {
          userId: safetyLead.id,
          title: "Escalation: Amina Ibrahim — SAF-INC-105",
          message: "Certificate expires in 6 days. Retraining reminder dispatched.",
          priority: "HIGH",
          category: "CERTIFICATE",
          linkUrl: "/training?tab=compliance",
        },
        {
          userId: qmsLead.id,
          title: "Project Ready for Review: PRJ-QMS-2026-01",
          message: "Toluwani Balogun marked Q3 Internal Audit Readiness Pack ready for review via linked Google Sheet.",
          priority: "NORMAL",
          category: "PROJECT",
          linkUrl: `/projects/${proj1.id}`,
        },
      ],
    });
  }

  // 11. Initial Audit Log entries
  if ((await prisma.auditLog.count()) === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          actorId: qmsMember.id,
          actorEmail: qmsMember.email,
          actorRole: qmsMember.role,
          action: "DOCUMENT_VERSION_UPLOADED",
          entityType: "Document",
          entityId: doc1.id,
          previousState: JSON.stringify({ version: 1, status: "SUBMITTED" }),
          newState: JSON.stringify({ version: 2, status: "UNDER_REVIEW" }),
        },
        {
          actorId: safetyLead.id,
          actorEmail: safetyLead.email,
          actorRole: safetyLead.role,
          action: "DOCUMENT_APPROVED",
          entityType: "Document",
          entityId: doc2.id,
          previousState: JSON.stringify({ status: "UNDER_REVIEW" }),
          newState: JSON.stringify({ status: "APPROVED" }),
        },
        {
          actorId: staff.id,
          actorEmail: staff.email,
          actorRole: staff.role,
          action: "INCIDENT_REPORTED",
          entityType: "Incident",
          entityId: inc1.id,
          newState: JSON.stringify({ referenceCode: "SAF-2026-0041", severity: "MEDIUM" }),
        },
        {
          actorId: null,
          actorEmail: "system@cphl.local",
          actorRole: "SYSTEM",
          action: "CLEARANCE_FLAGGED_PENDING_RETRAINING",
          entityType: "User",
          entityId: staff.id,
          previousState: JSON.stringify({ clearanceStatus: "CLEARED" }),
          newState: JSON.stringify({ clearanceStatus: "PENDING_RETRAINING", reason: "BSL3-CORE-101 expired" }),
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
  console.log("Demo accounts (password for all: CphlDemo!2026):");
  for (const u of usersData) {
    console.log(`  - ${u.email} (${u.role} / ${u.unit})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
