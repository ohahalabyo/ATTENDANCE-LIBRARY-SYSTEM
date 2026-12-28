export type UserRole = 'student' | 'president' | 'instructor' | 'admin';

export type AttendanceStatus = 'present' | 'late' | 'excused' | 'absent';

export type AttendanceSource = 'qr_president' | 'qr_instructor' | 'manual_instructor' | 'self_qr_session';

export interface UserAccount {
  id: string; // e.g., 20261234
  password?: string; // Only returned to admin directory
  fullName: string;
  role: UserRole;
  program: string;
  yearSection: string;
  email: string;
  department: string;
  qrToken: string;
  createdAt: string;
  borrowedBookIds: string[];
  bookmarkedBookIds: string[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  instructorId: string;
  instructorName: string;
  section: string;
  schedule: string;
  room: string;
  units: number;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  yearSection: string;
  courseId: string;
  courseCode: string;
  date: string; // YYYY-MM-DD
  timeLogged: string; // HH:mm:ss
  status: AttendanceStatus;
  source: AttendanceSource;
  recordedById: string;
  recordedByName: string;
  recordedByRole: UserRole;
  remarks: string;
  verifiedByInstructor: boolean;
  submissionBatchId?: string;
}

export interface AttendanceSubmission {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  section: string;
  date: string;
  topic: string;
  submittedById: string;
  submittedByName: string;
  submittedAt: string;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  totalStudents: number;
  notes: string;
}

export interface QrSession {
  id: string;
  courseId: string;
  courseCode: string;
  section: string;
  date: string;
  topic: string;
  sessionCode: string; // e.g., CL-IT213-4921
  createdById: string;
  createdByName: string;
  createdAt: string;
  expiresAt: string;
  active: boolean;
  attendeeIds: string[];
}

export interface BookCategoryMeta {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  spineColor: string;
  accentColor: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  edition: string;
  year: number;
  isbn: string;
  pages: number;
  callNumber: string;
  availability: 'Available' | 'Digital Copy' | 'Reference Only';
  copiesTotal: number;
  copiesBorrowed: number;
  synopsis: string;
  chapters: string[];
  keyTakeaways: string[];
  courseRelevance: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  courseCode: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  category: 'Notice' | 'Submission' | 'Reading' | 'Schedule';
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  detail: string;
}

export interface AuthSession {
  token: string;
  user: UserAccount;
  createdAt: string;
}
