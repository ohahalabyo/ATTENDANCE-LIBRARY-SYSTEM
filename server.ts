import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { BOOK_CATEGORIES } from './server/seed';
import {
  extractStudentIdFromQr,
  generateNextStudentId,
  generateQrToken,
  generateSessionToken,
  isValidCampusId,
  loadDb,
  logAudit,
  sanitizeUser,
  saveDb,
} from './server/store';
import type { AttendanceStatus, Book, UserAccount, UserRole } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface AuthedRequest extends Request {
  user?: UserAccount;
  token?: string;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (token) {
    const db = loadDb();
    const sess = db.sessions[token];
    if (sess) {
      const user = db.users.find((u) => u.id === sess.userId);
      if (user) {
        req.user = user;
        req.token = token;
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in with your 2026-series ID.' });
    return;
  }
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

async function startServer() {
  // Ensure database file is seeded on startup
  loadDb();

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(attachUser);

  // Health endpoint for Docker / VPS verification
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'CampusLedger', timestamp: new Date().toISOString() });
  });

  // Public bootstrap (no credentials exposed)
  app.get('/api/bootstrap', (_req, res) => {
    const db = loadDb();
    res.json({
      categories: BOOK_CATEGORIES,
      booksCount: db.books.length,
      courses: db.courses,
      stats: {
        students: db.users.filter((u) => u.role === 'student').length,
        officers: db.users.filter((u) => u.role === 'president').length,
        instructors: db.users.filter((u) => u.role === 'instructor').length,
        books: db.books.length,
        categories: BOOK_CATEGORIES.length,
        submissions: db.submissions.length,
      },
    });
  });

  // Auth routes
  app.post('/api/auth/login', (req, res) => {
    const { id, password } = req.body ?? {};
    const cleanId = String(id ?? '').trim();
    const cleanPassword = String(password ?? '');

    if (!cleanId || !cleanPassword) {
      res.status(400).json({ error: 'Please enter both your 2026-series ID number and password.' });
      return;
    }
    if (!isValidCampusId(cleanId)) {
      res.status(400).json({ error: 'ID numbers must start with 2026 followed by at least 4 digits (e.g., 20261234).' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === cleanId);
    if (!user || user.password !== cleanPassword) {
      res.status(401).json({ error: 'Invalid ID number or password. Please verify your credentials.' });
      return;
    }

    const token = generateSessionToken();
    db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() };
    logAudit(db, user, 'USER_SIGN_IN', `Signed in to ${user.role} portal.`);
    saveDb(db);

    res.json({
      token,
      user: user.role === 'admin' ? user : sanitizeUser(user),
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const { id, fullName, password, yearSection, email, program } = req.body ?? {};
    const cleanName = String(fullName ?? '').trim();
    const cleanPassword = String(password ?? '').trim();

    if (!cleanName || cleanPassword.length < 4) {
      res.status(400).json({ error: 'Full name and a password of at least 4 characters are required.' });
      return;
    }

    const db = loadDb();
    const assignedId = id && String(id).trim() ? String(id).trim() : generateNextStudentId(db);
    if (!isValidCampusId(assignedId)) {
      res.status(400).json({ error: 'Student ID must start with 2026 followed by at least 4 digits (e.g., 20261234).' });
      return;
    }
    if (db.users.some((u) => u.id === assignedId)) {
      res.status(409).json({ error: `Account ID ${assignedId} is already registered.` });
      return;
    }

    const newUser: UserAccount = {
      id: assignedId,
      password: cleanPassword,
      fullName: cleanName,
      role: 'student',
      program: String(program || 'BS Information Technology').trim(),
      yearSection: String(yearSection || 'BSIT 2-A').trim(),
      email: String(email || `${assignedId}@campusledger.edu`).trim(),
      department: 'Department of Information Technology',
      qrToken: generateQrToken(assignedId),
      createdAt: new Date().toISOString(),
      borrowedBookIds: [],
      bookmarkedBookIds: [],
    };

    db.users.push(newUser);
    const token = generateSessionToken();
    db.sessions[token] = { userId: newUser.id, createdAt: new Date().toISOString() };
    logAudit(db, newUser, 'STUDENT_REGISTERED', `Registered new student account ${assignedId}.`);
    saveDb(db);

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    res.json({ user: user.role === 'admin' ? user : sanitizeUser(user) });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res) => {
    const token = getBearerToken(req);
    if (token) {
      const db = loadDb();
      delete db.sessions[token];
      saveDb(db);
    }
    res.json({ ok: true });
  });

  // Users directory (Admin sees passwords; other roles see sanitized roster without passwords)
  app.get('/api/users', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const isAdmin = req.user!.role === 'admin';
    const roleFilter = req.query.role ? String(req.query.role) : '';
    let list = db.users;
    if (roleFilter && roleFilter !== 'all') {
      list = list.filter((u) => u.role === roleFilter);
    }
    res.json({
      users: list.map((u) => (isAdmin ? u : sanitizeUser(u))),
    });
  });

  app.post('/api/users', requireRoles('admin'), (req: AuthedRequest, res) => {
    const { id, fullName, password, role, program, yearSection, email } = req.body ?? {};
    const db = loadDb();
    const cleanName = String(fullName ?? '').trim();
    const cleanPassword = String(password ?? '').trim() || 'Pass@2026';
    const allowedRoles: UserRole[] = ['student', 'president', 'instructor', 'admin'];
    const targetRole: UserRole = allowedRoles.includes(role) ? role : 'student';

    if (!cleanName) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }

    const assignedId = id && String(id).trim() ? String(id).trim() : generateNextStudentId(db);
    if (!isValidCampusId(assignedId)) {
      res.status(400).json({ error: 'ID must start with 2026 followed by digits (e.g., 20261234).' });
      return;
    }
    if (db.users.some((u) => u.id === assignedId)) {
      res.status(409).json({ error: `User ID ${assignedId} already exists.` });
      return;
    }

    const created: UserAccount = {
      id: assignedId,
      password: cleanPassword,
      fullName: cleanName,
      role: targetRole,
      program: String(program || 'BS Information Technology').trim(),
      yearSection: String(yearSection || (targetRole === 'student' ? 'BSIT 2-A' : targetRole)).trim(),
      email: String(email || `${assignedId}@campusledger.edu`).trim(),
      department: 'Department of Information Technology',
      qrToken: generateQrToken(assignedId),
      createdAt: new Date().toISOString(),
      borrowedBookIds: [],
      bookmarkedBookIds: [],
    };
    db.users.push(created);
    logAudit(db, req.user!, 'ADMIN_CREATE_USER', `Created ${targetRole} account ${assignedId} (${cleanName}).`);
    saveDb(db);
    res.status(201).json({ user: created });
  });

  app.patch('/api/users/:id', requireAuth, (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    const isAdmin = req.user!.role === 'admin';
    const isSelf = req.user!.id === targetId;

    if (!isAdmin && !isSelf) {
      res.status(403).json({ error: 'You can only update your own account.' });
      return;
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === targetId);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const { fullName, password, role, program, yearSection, email, rotateQr } = req.body ?? {};
    if (typeof fullName === 'string' && fullName.trim()) user.fullName = fullName.trim();
    if (typeof email === 'string' && email.trim()) user.email = email.trim();
    if (typeof program === 'string' && program.trim()) user.program = program.trim();
    if (typeof yearSection === 'string' && yearSection.trim()) user.yearSection = yearSection.trim();
    if (typeof password === 'string' && password.trim().length >= 4) user.password = password.trim();
    if (isAdmin && role && ['student', 'president', 'instructor', 'admin'].includes(role)) {
      user.role = role;
    }
    if (rotateQr) {
      user.qrToken = generateQrToken(user.id);
    }

    logAudit(
      db,
      req.user!,
      isAdmin ? 'ADMIN_UPDATE_USER' : 'USER_UPDATE_PROFILE',
      `Updated account ${user.id}${password ? ' (password changed)' : ''}.`
    );
    saveDb(db);
    res.json({ user: isAdmin ? user : sanitizeUser(user) });
  });

  app.delete('/api/users/:id', requireRoles('admin'), (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'You cannot delete the currently signed-in admin account.' });
      return;
    }
    const db = loadDb();
    const idx = db.users.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const [removed] = db.users.splice(idx, 1);
    Object.keys(db.sessions).forEach((t) => {
      if (db.sessions[t]?.userId === targetId) delete db.sessions[t];
    });
    logAudit(db, req.user!, 'ADMIN_DELETE_USER', `Deleted account ${removed.id} (${removed.fullName}).`);
    saveDb(db);
    res.json({ ok: true });
  });

  // Courses
  app.get('/api/courses', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ courses: db.courses });
  });

  // Attendance
  app.get('/api/attendance', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    let records = [...db.attendance];

    // Students only view their own attendance records
    if (req.user!.role === 'student') {
      records = records.filter((r) => r.studentId === req.user!.id);
    } else if (req.query.studentId) {
      records = records.filter((r) => r.studentId === String(req.query.studentId));
    }

    if (req.query.courseId && req.query.courseId !== 'all') {
      records = records.filter((r) => r.courseId === String(req.query.courseId));
    }
    if (req.query.date && req.query.date !== 'all') {
      records = records.filter((r) => r.date === String(req.query.date));
    }
    if (req.query.status && req.query.status !== 'all') {
      records = records.filter((r) => r.status === String(req.query.status));
    }

    records.sort((a, b) => `${b.date} ${b.timeLogged}`.localeCompare(`${a.date} ${a.timeLogged}`));
    res.json({ attendance: records });
  });

  // QR Scan / Detection (President, Instructor, or Admin)
  app.post('/api/attendance/scan', requireRoles('president', 'instructor', 'admin'), (req: AuthedRequest, res) => {
    const { qrPayload, courseId, date, status, remarks } = req.body ?? {};
    const parsed = extractStudentIdFromQr(String(qrPayload ?? ''));
    if (!parsed) {
      res.status(400).json({ error: 'Invalid QR code or ID. Expected format CAMPUSLEDGER|2026XXXX|... or a 2026-series ID.' });
      return;
    }

    const db = loadDb();
    const student = db.users.find((u) => u.id === parsed.id);
    if (!student) {
      res.status(404).json({ error: `No registered account found with ID ${parsed.id}.` });
      return;
    }
    if (student.role !== 'student' && student.role !== 'president') {
      res.status(400).json({ error: `Account ${student.id} (${student.role}) is not a student attendance pass.` });
      return;
    }
    if (parsed.token && parsed.token !== student.qrToken) {
      res.status(400).json({ error: 'QR pass token mismatch. Please ask the student to refresh their Digital Pass.' });
      return;
    }

    const course = db.courses.find((c) => c.id === courseId) || db.courses[0];
    const logDate = String(date || new Date().toISOString().slice(0, 10));
    const timeLogged = new Date().toTimeString().slice(0, 8);
    const allowedStatuses: AttendanceStatus[] = ['present', 'late', 'excused', 'absent'];
    const finalStatus: AttendanceStatus = allowedStatuses.includes(status) ? status : 'present';
    const isInstructor = req.user!.role === 'instructor';

    const existing = db.attendance.find(
      (r) => r.studentId === student.id && r.courseId === course.id && r.date === logDate
    );

    if (existing) {
      existing.status = finalStatus;
      existing.timeLogged = timeLogged;
      existing.source = isInstructor ? 'qr_instructor' : 'qr_president';
      existing.recordedById = req.user!.id;
      existing.recordedByName = req.user!.fullName;
      existing.recordedByRole = req.user!.role;
      existing.remarks = String(remarks ?? existing.remarks ?? 'Updated via QR scan').trim();
      if (isInstructor) existing.verifiedByInstructor = true;

      logAudit(db, req.user!, 'QR_SCAN_UPDATED', `Re-scanned ${student.id} (${student.fullName}) in ${course.code} as ${finalStatus}.`);
      saveDb(db);
      res.json({ record: existing, student: sanitizeUser(student), updated: true });
      return;
    }

    const record = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      studentName: student.fullName,
      yearSection: student.yearSection,
      courseId: course.id,
      courseCode: course.code,
      date: logDate,
      timeLogged,
      status: finalStatus,
      source: isInstructor ? ('qr_instructor' as const) : ('qr_president' as const),
      recordedById: req.user!.id,
      recordedByName: req.user!.fullName,
      recordedByRole: req.user!.role,
      remarks: String(remarks || `Detected via QR pass by ${req.user!.role === 'president' ? 'Department President' : req.user!.fullName}`).trim(),
      verifiedByInstructor: isInstructor,
    };

    db.attendance.unshift(record);
    logAudit(db, req.user!, 'QR_SCAN_RECORDED', `Detected ${student.id} (${student.fullName}) in ${course.code} as ${finalStatus}.`);
    saveDb(db);

    res.status(201).json({ record, student: sanitizeUser(student), updated: false });
  });

  // Instructor official input & submission batch
  app.post('/api/attendance/batch', requireRoles('instructor', 'admin'), (req: AuthedRequest, res) => {
    const { courseId, date, topic, notes, entries } = req.body ?? {};
    if (!courseId || !date || !Array.isArray(entries) || entries.length === 0) {
      res.status(400).json({ error: 'Course, date, and at least one student attendance entry are required.' });
      return;
    }

    const db = loadDb();
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const submissionId = `sub-${crypto.randomUUID().slice(0, 8)}`;
    const nowTime = new Date().toTimeString().slice(0, 8);
    let presentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let absentCount = 0;

    for (const entry of entries) {
      const student = db.users.find((u) => u.id === entry.studentId);
      if (!student) continue;
      const st: AttendanceStatus = ['present', 'late', 'excused', 'absent'].includes(entry.status)
        ? entry.status
        : 'absent';
      if (st === 'present') presentCount++;
      else if (st === 'late') lateCount++;
      else if (st === 'excused') excusedCount++;
      else absentCount++;

      const existing = db.attendance.find(
        (r) => r.studentId === student.id && r.courseId === course.id && r.date === date
      );

      if (existing) {
        existing.status = st;
        existing.remarks = String(entry.remarks ?? existing.remarks ?? '').trim();
        existing.verifiedByInstructor = true;
        existing.submissionBatchId = submissionId;
      } else {
        db.attendance.unshift({
          id: `att-${crypto.randomUUID().slice(0, 8)}`,
          studentId: student.id,
          studentName: student.fullName,
          yearSection: student.yearSection,
          courseId: course.id,
          courseCode: course.code,
          date: String(date),
          timeLogged: nowTime,
          status: st,
          source: 'manual_instructor',
          recordedById: req.user!.id,
          recordedByName: req.user!.fullName,
          recordedByRole: req.user!.role,
          remarks: String(entry.remarks ?? '').trim(),
          verifiedByInstructor: true,
          submissionBatchId: submissionId,
        });
      }
    }

    const submission = {
      id: submissionId,
      courseId: course.id,
      courseCode: course.code,
      courseTitle: course.title,
      section: course.section,
      date: String(date),
      topic: String(topic || `${course.code} Regular Class Session`).trim(),
      submittedById: req.user!.id,
      submittedByName: req.user!.fullName,
      submittedAt: new Date().toISOString(),
      presentCount,
      lateCount,
      excusedCount,
      absentCount,
      totalStudents: presentCount + lateCount + excusedCount + absentCount,
      notes: String(notes ?? '').trim(),
    };

    db.submissions.unshift(submission);
    logAudit(
      db,
      req.user!,
      'ATTENDANCE_SUBMITTED',
      `Submitted ${course.code} (${date}): ${presentCount} present, ${lateCount} late, ${excusedCount} excused, ${absentCount} absent.`
    );
    saveDb(db);

    res.status(201).json({ submission });
  });

  app.patch('/api/attendance/:id', requireRoles('president', 'instructor', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const record = db.attendance.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Attendance record not found.' });
      return;
    }

    const { status, remarks, verifiedByInstructor } = req.body ?? {};
    if (status && ['present', 'late', 'excused', 'absent'].includes(status)) {
      record.status = status;
    }
    if (typeof remarks === 'string') {
      record.remarks = remarks.trim();
    }
    if (typeof verifiedByInstructor === 'boolean' && (req.user!.role === 'instructor' || req.user!.role === 'admin')) {
      record.verifiedByInstructor = verifiedByInstructor;
    }
    logAudit(db, req.user!, 'ATTENDANCE_UPDATED', `Updated ${record.studentId} in ${record.courseCode} (${record.date}) to ${record.status}.`);
    saveDb(db);
    res.json({ record });
  });

  app.delete('/api/attendance/:id', requireRoles('president', 'instructor', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const idx = db.attendance.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Attendance record not found.' });
      return;
    }
    const [removed] = db.attendance.splice(idx, 1);
    logAudit(db, req.user!, 'ATTENDANCE_DELETED', `Removed record for ${removed.studentId} in ${removed.courseCode} (${removed.date}).`);
    saveDb(db);
    res.json({ ok: true });
  });

  app.get('/api/submissions', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ submissions: db.submissions });
  });

  // Optional QR Sessions (created by Instructor, checked into by Student)
  app.get('/api/qr-sessions', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ sessions: db.qrSessions });
  });

  app.post('/api/qr-sessions', requireRoles('instructor', 'admin'), (req: AuthedRequest, res) => {
    const { courseId, date, topic, durationMinutes } = req.body ?? {};
    const db = loadDb();
    const course = db.courses.find((c) => c.id === courseId) || db.courses[0];
    const mins = Math.max(5, Math.min(240, Number(durationMinutes) || 60));
    const code = `CL-${course.code}-${crypto.randomInt(1000, 9999)}`;

    const session = {
      id: `qrs-${crypto.randomUUID().slice(0, 8)}`,
      courseId: course.id,
      courseCode: course.code,
      section: course.section,
      date: String(date || new Date().toISOString().slice(0, 10)),
      topic: String(topic || `${course.code} Optional QR Check-In`).trim(),
      sessionCode: code,
      createdById: req.user!.id,
      createdByName: req.user!.fullName,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + mins * 60000).toISOString(),
      active: true,
      attendeeIds: [],
    };
    db.qrSessions.unshift(session);
    logAudit(db, req.user!, 'QR_SESSION_OPENED', `Opened optional QR session ${code} for ${course.code}.`);
    saveDb(db);
    res.status(201).json({ session });
  });

  app.patch('/api/qr-sessions/:id/close', requireRoles('instructor', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const session = db.qrSessions.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ error: 'QR session not found.' });
      return;
    }
    session.active = false;
    logAudit(db, req.user!, 'QR_SESSION_CLOSED', `Closed optional QR session ${session.sessionCode}.`);
    saveDb(db);
    res.json({ session });
  });

  app.post('/api/qr-sessions/checkin', requireRoles('student', 'president'), (req: AuthedRequest, res) => {
    const { sessionCode } = req.body ?? {};
    const cleanCode = String(sessionCode ?? '').trim().toUpperCase();
    const db = loadDb();
    const session = db.qrSessions.find((s) => s.sessionCode.toUpperCase() === cleanCode);
    if (!session || !session.active) {
      res.status(404).json({ error: 'No active QR session matched that code.' });
      return;
    }
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      session.active = false;
      saveDb(db);
      res.status(400).json({ error: 'This optional QR session has expired.' });
      return;
    }

    if (!session.attendeeIds.includes(req.user!.id)) {
      session.attendeeIds.push(req.user!.id);
    }

    const existing = db.attendance.find(
      (r) => r.studentId === req.user!.id && r.courseId === session.courseId && r.date === session.date
    );
    const timeLogged = new Date().toTimeString().slice(0, 8);
    if (existing) {
      existing.status = 'present';
      existing.timeLogged = timeLogged;
      existing.remarks = `Checked in via optional session ${session.sessionCode}`;
    } else {
      db.attendance.unshift({
        id: `att-${crypto.randomUUID().slice(0, 8)}`,
        studentId: req.user!.id,
        studentName: req.user!.fullName,
        yearSection: req.user!.yearSection,
        courseId: session.courseId,
        courseCode: session.courseCode,
        date: session.date,
        timeLogged,
        status: 'present',
        source: 'self_qr_session',
        recordedById: req.user!.id,
        recordedByName: req.user!.fullName,
        recordedByRole: req.user!.role,
        remarks: `Checked in via optional session ${session.sessionCode}`,
        verifiedByInstructor: false,
      });
    }
    logAudit(db, req.user!, 'SELF_QR_CHECKIN', `Checked in to ${session.courseCode} via optional session ${session.sessionCode}.`);
    saveDb(db);
    res.json({ ok: true, session });
  });

  // Books Library (public read so landing page can showcase categories & books!)
  app.get('/api/books', (_req, res) => {
    const db = loadDb();
    res.json({ categories: BOOK_CATEGORIES, books: db.books });
  });

  app.post('/api/books', requireRoles('instructor', 'admin'), (req: AuthedRequest, res) => {
    const { title, author, category, edition, year, isbn, pages, callNumber, availability, copiesTotal, synopsis, courseRelevance } = req.body ?? {};
    if (!title || !author || !category) {
      res.status(400).json({ error: 'Title, author, and category are required.' });
      return;
    }
    const db = loadDb();
    const book: Book = {
      id: `bk-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      author: String(author).trim(),
      category: String(category).trim(),
      edition: String(edition || '1st Edition').trim(),
      year: Number(year) || 2026,
      isbn: String(isbn || '978-0-000-00000-0').trim(),
      pages: Number(pages) || 280,
      callNumber: String(callNumber || 'QA76 .C26').trim(),
      availability: ['Available', 'Digital Copy', 'Reference Only'].includes(availability)
        ? availability
        : 'Available',
      copiesTotal: Math.max(1, Number(copiesTotal) || 4),
      copiesBorrowed: 0,
      synopsis: String(synopsis || 'Departmental reference volume added to the CampusLedger library.').trim(),
      chapters: ['1. Core Foundations', '2. Applied Concepts & Labs', '3. Case Studies & Review'],
      keyTakeaways: ['Aligns with departmental coursework and IT213 learning objectives.'],
      courseRelevance: String(courseRelevance || 'Department of Information Technology Reference').trim(),
    };
    db.books.unshift(book);
    logAudit(db, req.user!, 'BOOK_ADDED', `Added "${book.title}" to ${book.category}.`);
    saveDb(db);
    res.status(201).json({ book });
  });

  app.delete('/api/books/:id', requireRoles('instructor', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const idx = db.books.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    const [removed] = db.books.splice(idx, 1);
    db.users.forEach((u) => {
      u.borrowedBookIds = u.borrowedBookIds.filter((id) => id !== removed.id);
      u.bookmarkedBookIds = u.bookmarkedBookIds.filter((id) => id !== removed.id);
    });
    logAudit(db, req.user!, 'BOOK_REMOVED', `Removed "${removed.title}" from library.`);
    saveDb(db);
    res.json({ ok: true });
  });

  app.post('/api/books/:id/borrow', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const book = db.books.find((b) => b.id === req.params.id);
    const user = db.users.find((u) => u.id === req.user!.id);
    if (!book || !user) {
      res.status(404).json({ error: 'Book or user not found.' });
      return;
    }
    if (book.availability === 'Reference Only') {
      res.status(400).json({ error: 'This volume is Reference Only and must remain in the library.' });
      return;
    }
    if (user.borrowedBookIds.includes(book.id)) {
      res.status(400).json({ error: 'You already have this book checked out.' });
      return;
    }
    if (book.copiesBorrowed >= book.copiesTotal) {
      res.status(400).json({ error: 'No copies are currently available.' });
      return;
    }
    book.copiesBorrowed += 1;
    user.borrowedBookIds.push(book.id);
    logAudit(db, user, 'BOOK_BORROWED', `Borrowed "${book.title}".`);
    saveDb(db);
    res.json({ book, user: user.role === 'admin' ? user : sanitizeUser(user) });
  });

  app.post('/api/books/:id/return', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const book = db.books.find((b) => b.id === req.params.id);
    const user = db.users.find((u) => u.id === req.user!.id);
    if (!book || !user) {
      res.status(404).json({ error: 'Book or user not found.' });
      return;
    }
    if (!user.borrowedBookIds.includes(book.id)) {
      res.status(400).json({ error: 'This book is not in your borrowed list.' });
      return;
    }
    book.copiesBorrowed = Math.max(0, book.copiesBorrowed - 1);
    user.borrowedBookIds = user.borrowedBookIds.filter((id) => id !== book.id);
    logAudit(db, user, 'BOOK_RETURNED', `Returned "${book.title}".`);
    saveDb(db);
    res.json({ book, user: user.role === 'admin' ? user : sanitizeUser(user) });
  });

  app.post('/api/books/:id/bookmark', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.bookmarkedBookIds.includes(req.params.id)) {
      user.bookmarkedBookIds = user.bookmarkedBookIds.filter((id) => id !== req.params.id);
    } else {
      user.bookmarkedBookIds.push(req.params.id);
    }
    saveDb(db);
    res.json({ user: user.role === 'admin' ? user : sanitizeUser(user) });
  });

  // Announcements / Deliverables
  app.get('/api/announcements', requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ announcements: db.announcements });
  });

  app.post('/api/announcements', requireRoles('instructor', 'president', 'admin'), (req: AuthedRequest, res) => {
    const { title, body, courseCode, category } = req.body ?? {};
    if (!title || !body) {
      res.status(400).json({ error: 'Title and message are required.' });
      return;
    }
    const db = loadDb();
    const ann = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      body: String(body).trim(),
      courseCode: String(courseCode || 'ALL').trim().toUpperCase(),
      authorId: req.user!.id,
      authorName: req.user!.fullName,
      authorRole: req.user!.role,
      category: ['Notice', 'Submission', 'Reading', 'Schedule'].includes(category) ? category : 'Notice',
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(ann);
    logAudit(db, req.user!, 'ANNOUNCEMENT_POSTED', `Posted "${ann.title}" (${ann.courseCode}).`);
    saveDb(db);
    res.status(201).json({ announcement: ann });
  });

  app.delete('/api/announcements/:id', requireRoles('instructor', 'president', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDb();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    db.announcements.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // Admin audit log
  app.get('/api/admin/audit', requireRoles('admin'), (_req, res) => {
    const db = loadDb();
    res.json({ audit: db.audit });
  });

  // Static / Vite middleware
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusLedger server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CampusLedger server:', err);
  process.exit(1);
});
