import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function addDays(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Seeding CPHL Online Training & Certification LMS (demo data)...");

  const demoPasswordHash = hashPassword("CphlDemo!2026");

  const usersData = [
    {
      email: "admin@cphl.demo",
      fullName: "Dr. Adebayo Ogunleye",
      title: "Director, Digital Training & Governance",
      role: "SYSADMIN",
      unit: "GENERAL",
      clearanceStatus: "CLEARED",
    },
    {
      email: "auditor@cphl.demo",
      fullName: "Dr. Zainab Mohammed",
      title: "Independent Competency & Compliance Auditor",
      role: "AUDITOR",
      unit: "GENERAL",
      clearanceStatus: "CLEARED",
    },
    {
      email: "qms.lead@cphl.demo",
      fullName: "Mrs. Funmilayo Adeyemi",
      title: "Head, Quality Management Training (QMS)",
      role: "TIER2_LEADER",
      unit: "QMS",
      clearanceStatus: "CLEARED",
    },
    {
      email: "safety.lead@cphl.demo",
      fullName: "Mr. Chinedu Okafor",
      title: "Chief Biosafety & Biosecurity Training Officer",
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

  const users: Record<
    string,
    { id: string; email: string; fullName: string; role: string; unit: string }
  > = {};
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

  const bsl3Program = await prisma.program.upsert({
    where: { code: "BSL-3" },
    update: {},
    create: {
      code: "BSL-3",
      name: "BSL-3 High-Containment Competency",
      description:
        "Mandatory biosafety, containment discipline, and recurring 6-week safety refresher program required for BSL-3 clearance.",
    },
  });

  const genomicsProgram = await prisma.program.upsert({
    where: { code: "GENOMICS" },
    update: {},
    create: {
      code: "GENOMICS",
      name: "Genomics & Pathogen Sequencing",
      description:
        "Sequencing workflow validation, contamination control, and molecular surveillance competency.",
    },
  });

  const generalLabProgram = await prisma.program.upsert({
    where: { code: "GENERAL_LAB" },
    update: {},
    create: {
      code: "GENERAL_LAB",
      name: "Quality Management & Reference Lab Core",
      description:
        "Core institutional onboarding, sample custody verification, and ISO 15189 quality training.",
    },
  });

  const bsl3Course = await prisma.course.upsert({
    where: { code: "BSL3-CORE-101" },
    update: { unit: "SAFETY" },
    create: {
      code: "BSL3-CORE-101",
      title: "BSL-3 Containment & Biosafety Fundamentals",
      description:
        "Essential practices for safe high-containment operations, PPE donning/doffing sequence, waste autoclaving, and emergency escalation.",
      unit: "SAFETY",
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

  const safetyCourse = await prisma.course.upsert({
    where: { code: "SAF-INC-105" },
    update: { unit: "SAFETY", validityDays: 42 },
    create: {
      code: "SAF-INC-105",
      title: "6-Week Recurring Biosafety & Spill Response Refresher",
      description:
        "Recurring 6-week online biosafety video & competency check covering spill containment, PPE checks, and decontamination discipline.",
      unit: "SAFETY",
      category: "SAFETY",
      validityDays: 42,
      passingScore: 80,
      maxRetakes: 3,
      hasRefresherTrack: true,
      refresherMinutes: 10,
      durationMinutes: 25,
      isStandalone: true,
    },
  });

  const qmsCourse = await prisma.course.upsert({
    where: { code: "QMS-ISO-102" },
    update: { unit: "QMS" },
    create: {
      code: "QMS-ISO-102",
      title: "ISO 15189 Quality Standards & Audit Readiness",
      description:
        "Laboratory quality indicators, non-conformance prevention, chain-of-custody verification, and internal audit readiness.",
      unit: "QMS",
      category: "QMS",
      validityDays: 180,
      passingScore: 75,
      maxRetakes: 4,
      hasRefresherTrack: true,
      refresherMinutes: 15,
      durationMinutes: 40,
      isStandalone: true,
    },
  });

  const genomicsCourse = await prisma.course.upsert({
    where: { code: "GEN-SEQ-201" },
    update: { unit: "GENERAL" },
    create: {
      code: "GEN-SEQ-201",
      title: "Pathogen Genomics Quality & Contamination Control",
      description:
        "Amplicon and metagenomic library preparation safeguards, negative control review, and metadata integrity.",
      unit: "GENERAL",
      category: "GENOMICS",
      validityDays: 365,
      passingScore: 80,
      maxRetakes: 3,
      hasRefresherTrack: false,
      durationMinutes: 50,
      isStandalone: false,
    },
  });

  await prisma.programTraining.upsert({
    where: {
      programId_courseId: { programId: bsl3Program.id, courseId: bsl3Course.id },
    },
    update: {},
    create: {
      programId: bsl3Program.id,
      courseId: bsl3Course.id,
      isCompulsory: true,
    },
  });
  await prisma.programTraining.upsert({
    where: {
      programId_courseId: {
        programId: bsl3Program.id,
        courseId: safetyCourse.id,
      },
    },
    update: {},
    create: {
      programId: bsl3Program.id,
      courseId: safetyCourse.id,
      isCompulsory: true,
    },
  });
  await prisma.programTraining.upsert({
    where: {
      programId_courseId: {
        programId: genomicsProgram.id,
        courseId: genomicsCourse.id,
      },
    },
    update: {},
    create: {
      programId: genomicsProgram.id,
      courseId: genomicsCourse.id,
      isCompulsory: true,
    },
  });
  await prisma.programTraining.upsert({
    where: {
      programId_courseId: {
        programId: generalLabProgram.id,
        courseId: qmsCourse.id,
      },
    },
    update: {},
    create: {
      programId: generalLabProgram.id,
      courseId: qmsCourse.id,
      isCompulsory: true,
    },
  });

  if ((await prisma.courseLesson.count({ where: { courseId: bsl3Course.id } })) === 0) {
    await prisma.courseLesson.createMany({
      data: [
        {
          courseId: bsl3Course.id,
          orderIndex: 1,
          title: "Containment Principles & Personnel Discipline",
          contentType: "ARTICLE",
          disableDownload: true,
          durationMinutes: 20,
          contentBody:
            "Controlled laboratory environments rely on layered administrative procedures, validated primary containment equipment, and disciplined personnel habits.\n\n• Verify current medical and retraining clearance before beginning any containment shift.\n• Follow dual-check protocols for waste staging and decontamination logs.\n• Report any unexpected equipment alert or seal compromise immediately.",
        },
        {
          courseId: bsl3Course.id,
          orderIndex: 2,
          title: "PPE Sequencing & Ergonomic Fatigue Controls",
          contentType: "ARTICLE",
          disableDownload: true,
          durationMinutes: 20,
          contentBody:
            "Review the standardized buddy-checked donning and doffing sequence.\n\n1. Inspect integrity of disposable sleeves, eye protection, and respirator fit-check indicator prior to entry.\n2. Limit continuous high-containment bench shifts to institutional maximum intervals.\n3. Document all glove changes or near-misses in the post-shift safety brief.",
        },
        {
          courseId: genomicsCourse.id,
          orderIndex: 1,
          title: "Unidirectional Workflow & Amplicon Control",
          contentType: "ARTICLE",
          disableDownload: true,
          durationMinutes: 25,
          contentBody:
            "Molecular sequencing accuracy depends on strict separation of pre-PCR reagent preparation, nucleic acid extraction, and post-PCR library handling.\n\n• Never transfer racks, pipettes, or lab coats backwards across workflow zones.\n• Include no-template negative controls on every batch plate.",
        },
        {
          courseId: qmsCourse.id,
          orderIndex: 1,
          title: "Quality Indicators & Audit Readiness",
          contentType: "ARTICLE",
          disableDownload: false,
          durationMinutes: 20,
          contentBody:
            "Every diagnostic workflow depends on traceable competency records, calibrated instruments, and verified custody handovers.",
        },
        {
          courseId: safetyCourse.id,
          orderIndex: 1,
          title: "6-Week Biosafety & Spill Response Protocol",
          contentType: "ARTICLE",
          disableDownload: false,
          durationMinutes: 15,
          contentBody:
            "Upon observing a spill or safety hazard, follow the Alert–Isolate–Decontaminate–Escalate sequence and verify disinfectant contact time.",
        },
      ],
    });
  }

  if ((await prisma.quizQuestion.count({ where: { courseId: bsl3Course.id } })) === 0) {
    await prisma.quizQuestion.createMany({
      data: [
        {
          courseId: bsl3Course.id,
          prompt: "What happens if a mandatory BSL-3 certificate expires without renewal?",
          optionsJson: JSON.stringify([
            "No action is taken until annual review",
            "User is automatically flagged as Pending Retraining and Unit Lead is notified",
            "The old certificate is deleted from history",
            "Only a reminder email is sent to external visitors",
          ]),
          correctIndex: 1,
          explanation: "Expired mandatory certificates trigger Pending Retraining status and preserve full certificate history.",
          isRefresher: true,
        },
        {
          courseId: bsl3Course.id,
          prompt: "When completing retraining, how does the LMS handle the previous E-certificate?",
          optionsJson: JSON.stringify([
            "Overwrite the expiry date in place",
            "Delete the previous certificate",
            "Mark the old one Renewed and issue a new linked E-certificate",
            "Clear the database",
          ]),
          correctIndex: 2,
          explanation: "Maintaining an immutable chain ensures auditors can verify historical compliance.",
          isRefresher: true,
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
          explanation: "Negative controls verify that observed reads do not originate from contamination.",
          isRefresher: false,
        },
        {
          courseId: qmsCourse.id,
          prompt: "Which role manages QMS training questions and course modules?",
          optionsJson: JSON.stringify([
            "Any external visitor",
            "Read-Only Compliance Auditor",
            "QMS Training Lead (or SysAdmin)",
            "Unauthenticated guest",
          ]),
          correctIndex: 2,
          explanation: "Each unit's Training Lead manages their own unit's questions and video modules; Auditors are strictly read-only.",
          isRefresher: true,
        },
        {
          courseId: safetyCourse.id,
          prompt: "What is the correct first step when identifying a biological spill hazard?",
          optionsJson: JSON.stringify([
            "Continue working and finish the batch",
            "Alert nearby staff and isolate the affected area",
            "Ignore the spill until next week",
            "Leave without removing contaminated gloves",
          ]),
          correctIndex: 1,
          explanation: "Immediate alerting and area isolation prevent secondary exposure.",
          isRefresher: true,
        },
      ],
    });
  }

  const staff = users["staff@cphl.demo"];
  const safetyMember = users["safety.member@cphl.demo"];
  const qmsMember = users["qms.member@cphl.demo"];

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
      issueDate: addDays(-36),
      validityDays: 42,
      expiryDate: addDays(6),
      status: "EXPIRING_SOON",
      score: 90,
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
      validityDays: 180,
      expiryDate: addDays(90),
      status: "VALID",
      score: 96,
    },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
