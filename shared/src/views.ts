import type { AuthUser } from "./rbac";

export interface Announcement {
  id: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: Date;
}

export interface HomeView {
  announcements: Announcement[];
}

export interface PublicationsView {
  items: (Announcement & { body: string })[];
}

export interface ShellView {
  user: AuthUser;
  unreadCount: number;
}

export interface DashboardView {
  user: AuthUser;
  coursesSummary: {
    id: string;
    code: string;
    title: string;
    unit: string;
    validityDays: number;
    lessonCount: number;
    questionCount: number;
    enrollmentStatus: string | null;
    latestCertStatus: string | null;
    latestCertExpiry: Date | null;
  }[];
  certs: {
    id: string;
    certificateCode: string;
    status: string;
    expiryDate: Date;
    score: number;
    userName: string;
    userUnit: string;
    courseId: string;
    courseCode: string;
    courseTitle: string;
  }[];
  recentAttempts: {
    id: string;
    userName: string;
    userUnit: string;
    courseCode: string;
    courseTitle: string;
    score: number;
    passed: boolean;
    createdAt: Date;
  }[];
  unitCourseStats: {
    label: string;
    count: number;
  }[];
  events: { id: string; title: string; eventType: string; startsAt: Date }[];
  announcements: {
    id: string;
    title: string;
    summary: string;
    publishedAt: Date;
  }[];
  myNotifications: {
    id: string;
    title: string;
    message: string;
    priority: string;
    category: string;
    linkUrl: string | null;
  }[];
  pendingRetrainingUsers: {
    id: string;
    fullName: string;
    unit: string;
    email: string;
  }[];
}

export interface StudioCourseItem {
  id: string;
  code: string;
  title: string;
  description: string;
  unit: string;
  category: string;
  validityDays: number;
  passingScore: number;
  maxRetakes: number;
  durationMinutes: number;
  hasRefresherTrack: boolean;
  refresherMinutes: number | null;
  isPublished: boolean;
  lessons: {
    id: string;
    orderIndex: number;
    title: string;
    contentType: string;
    contentBody: string;
    mediaUrl: string | null;
    storageKey: string | null;
    fileName: string | null;
    mimeType: string | null;
    sizeBytes: number | null;
    disableDownload: boolean;
    durationMinutes: number;
  }[];
  questions: {
    id: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    isRefresher: boolean;
  }[];
}

export interface StudioView {
  user: AuthUser;
  permittedUnits: string[];
  courses: StudioCourseItem[];
}

export interface GradebookView {
  user: AuthUser;
  scopeLabel: string;
  canRemind: boolean;
  attempts: {
    id: string;
    userId: string;
    userName: string;
    userEmail: string;
    userUnit: string;
    courseId: string;
    courseCode: string;
    courseTitle: string;
    courseUnit: string;
    score: number;
    passed: boolean;
    isRefresher: boolean;
    createdAt: Date;
  }[];
  certificates: {
    id: string;
    certificateCode: string;
    userId: string;
    userName: string;
    userEmail: string;
    userUnit: string;
    clearanceStatus: string;
    courseId: string;
    courseCode: string;
    courseTitle: string;
    courseUnit: string;
    issueDate: Date;
    expiryDate: Date;
    validityDays: number;
    status: string;
    score: number;
    hasPrevious: boolean;
  }[];
}

export interface AuditView {
  logs: {
    id: string;
    createdAt: Date;
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    previousState: string | null;
    newState: string | null;
    metadata: string | null;
  }[];
}
