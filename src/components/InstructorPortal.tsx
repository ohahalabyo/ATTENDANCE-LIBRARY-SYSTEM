import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Download, QrCode, Send, Trash2, X } from 'lucide-react';
import type {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSubmission,
  Course,
  QrSession,
  UserAccount,
} from '../types';
import { QrCodeCanvas } from './QrCodeCanvas';
import { QrScannerPanel } from './QrScannerPanel';
import { exportToCsv, formatDateTime, formatShortDate, sourceLabel } from '../lib/format';
import { apiRequest } from '../lib/api';

interface InstructorPortalProps {
  user: UserAccount;
  users: UserAccount[];
  courses: Course[];
  attendance: AttendanceRecord[];
  submissions: AttendanceSubmission[];
  qrSessions: QrSession[];
  announcements: Announcement[];
  onRefresh: () => void;
}

export function InstructorPortal({
  user,
  users,
  courses,
  attendance,
  submissions,
  qrSessions,
  announcements,
  onRefresh,
}: InstructorPortalProps) {
  const [subTab, setSubTab] = useState<'ledger' | 'submissions' | 'notices' | 'optional-qr'>('ledger');

  // Main Input & Submit state
  const [courseId, setCourseId] = useState(courses[0]?.id || 'crs-it213');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [rosterDraft, setRosterDraft] = useState<
    Record<string, { status: AttendanceStatus; remarks: string; fromPresident?: boolean }>
  >({});
  const [submittingBatch, setSubmittingBatch] = useState(false);
  const [batchMsg, setBatchMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Course Notice / Deliverable input & submit
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCourse, setAnnCourse] = useState(courses[0]?.code || 'IT213');
  const [annCategory, setAnnCategory] = useState<'Notice' | 'Submission' | 'Reading' | 'Schedule'>('Submission');
  const [postingAnn, setPostingAnn] = useState(false);
  const [annMsg, setAnnMsg] = useState('');

  // Optional QR Session creation
  const [qrTopic, setQrTopic] = useState('');
  const [qrDuration, setQrDuration] = useState('60');
  const [creatingQr, setCreatingQr] = useState(false);
  const [showOptionalScanner, setShowOptionalScanner] = useState(false);

  const selectedCourse = courses.find((c) => c.id === courseId) || courses[0];
  const students = useMemo(
    () => users.filter((u) => u.role === 'student' || u.role === 'president'),
    [users]
  );

  // Populate draft whenever course/date/attendance updates
  useEffect(() => {
    const nextDraft: Record<string, { status: AttendanceStatus; remarks: string; fromPresident?: boolean }> = {};
    students.forEach((stu) => {
      const existing = attendance.find(
        (r) => r.studentId === stu.id && r.courseId === courseId && r.date === sessionDate
      );
      if (existing) {
        nextDraft[stu.id] = {
          status: existing.status,
          remarks: existing.remarks || '',
          fromPresident: existing.source === 'qr_president',
        };
      } else {
        nextDraft[stu.id] = {
          status: 'present',
          remarks: '',
          fromPresident: false,
        };
      }
    });
    setRosterDraft(nextDraft);
  }, [courseId, sessionDate, attendance, students]);

  const draftCounts = useMemo(() => {
    const vals = Object.values(rosterDraft);
    return {
      present: vals.filter((v) => v.status === 'present').length,
      late: vals.filter((v) => v.status === 'late').length,
      excused: vals.filter((v) => v.status === 'excused').length,
      absent: vals.filter((v) => v.status === 'absent').length,
      presidentScans: vals.filter((v) => v.fromPresident).length,
    };
  }, [rosterDraft]);

  const updateRow = (studentId: string, patch: Partial<{ status: AttendanceStatus; remarks: string }>) => {
    setRosterDraft((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], ...patch },
    }));
  };

  const markAll = (status: AttendanceStatus) => {
    setRosterDraft((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((id) => {
        next[id] = { ...next[id], status };
      });
      return next;
    });
  };

  const handleSubmitOfficialLedger = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmittingBatch(true);
    setBatchMsg(null);
    try {
      const entries = students.map((stu) => ({
        studentId: stu.id,
        status: rosterDraft[stu.id]?.status || 'present',
        remarks: rosterDraft[stu.id]?.remarks || '',
      }));
      await apiRequest('/api/attendance/batch', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          date: sessionDate,
          topic: topic.trim() || `${selectedCourse?.code || ''} Regular Lecture & Lab`,
          notes: batchNotes.trim(),
          entries,
        }),
      });
      setBatchMsg({
        type: 'ok',
        text: `Official attendance ledger submitted for ${selectedCourse?.code} on ${formatShortDate(sessionDate)}.`,
      });
      setTopic('');
      setBatchNotes('');
      onRefresh();
    } catch (err) {
      setBatchMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit attendance record.',
      });
    } finally {
      setSubmittingBatch(false);
    }
  };

  const handleSubmitNotice = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setPostingAnn(true);
    setAnnMsg('');
    try {
      await apiRequest('/api/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle.trim(),
          body: annBody.trim(),
          courseCode: annCourse,
          category: annCategory,
        }),
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnMsg('Announcement submitted and visible to students and officers.');
      onRefresh();
    } finally {
      setPostingAnn(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    await apiRequest(`/api/announcements/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const handleCreateQrSession = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreatingQr(true);
    try {
      await apiRequest('/api/qr-sessions', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          date: sessionDate,
          topic: qrTopic.trim() || `${selectedCourse?.code} Optional QR Check-In`,
          durationMinutes: Number(qrDuration) || 60,
        }),
      });
      setQrTopic('');
      onRefresh();
    } finally {
      setCreatingQr(false);
    }
  };

  const handleCloseQrSession = async (id: string) => {
    await apiRequest(`/api/qr-sessions/${id}/close`, { method: 'PATCH' });
    onRefresh();
  };

  const handleExportSubmissions = () => {
    exportToCsv(
      `campusledger-official-submissions-${sessionDate}.csv`,
      ['Date', 'Course', 'Section', 'Topic', 'Present', 'Late', 'Excused', 'Absent', 'Total', 'Submitted By'],
      submissions.map((s) => [
        s.date,
        s.courseCode,
        s.section,
        s.topic,
        s.presentCount,
        s.lateCount,
        s.excusedCount,
        s.absentCount,
        s.totalStudents,
        s.submittedByName,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Instructor Portal · <span className="font-mono tabular-nums">{user.id}</span>
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#0F1B2D] mt-1">{user.fullName}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Input, verify, and submit official course attendance records. Optional QR check-in is available separately.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportSubmissions}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Submissions CSV
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 self-start">
        {([
          { id: 'ledger', label: 'Input & Submit Attendance' },
          { id: 'submissions', label: `Submitted Records (${submissions.length})` },
          { id: 'notices', label: 'Submit Course Notices' },
          { id: 'optional-qr', label: 'Optional QR Session' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === tab.id ? 'bg-white text-[#0F1B2D]' : 'text-slate-600 hover:text-[#0F1B2D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Main Input & Submit Attendance Ledger */}
      {subTab === 'ledger' && (
        <form onSubmit={(e) => void handleSubmitOfficialLedger(e)} className="space-y-5">
          <div className="bg-white border border-slate-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-5 border-b border-slate-200">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">Course</span>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.title} ({c.section})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">Session Date</span>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">Lecture / Lab Topic</span>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Phase 4 VPS Deployment & UFW Lab"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>
            </div>

            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                <span className="font-medium text-[#166534]">Present: {draftCounts.present}</span>
                <span className="font-medium text-[#92400E]">Late: {draftCounts.late}</span>
                <span className="font-medium text-[#1E40AF]">Excused: {draftCounts.excused}</span>
                <span className="font-medium text-[#991B1B]">Absent: {draftCounts.absent}</span>
                <span aria-hidden="true" className="text-slate-300">|</span>
                <span>Pre-filled from President QR: {draftCounts.presidentScans}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => markAll('present')}
                  className="px-3 py-1.5 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  onClick={() => markAll('absent')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Mark All Absent
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <th className="text-left font-medium px-4 py-3">Student ID</th>
                    <th className="text-left font-medium px-4 py-3">Student Name</th>
                    <th className="text-left font-medium px-4 py-3">Source</th>
                    <th className="text-left font-medium px-4 py-3">Attendance Status</th>
                    <th className="text-left font-medium px-4 py-3">Remarks / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((stu) => {
                    const row = rosterDraft[stu.id] || { status: 'present' as AttendanceStatus, remarks: '' };
                    const existing = attendance.find(
                      (r) => r.studentId === stu.id && r.courseId === courseId && r.date === sessionDate
                    );
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#0F1B2D] whitespace-nowrap">
                          {stu.id}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="font-medium text-[#0F1B2D] text-sm">{stu.fullName}</p>
                          <p className="text-[11px] text-slate-500">{stu.yearSection}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {existing ? sourceLabel(existing.source) : 'Manual Input'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="inline-flex border border-slate-200 divide-x divide-slate-200 bg-white">
                            {(['present', 'late', 'excused', 'absent'] as AttendanceStatus[]).map((st) => {
                              const active = row.status === st;
                              const activeCls =
                                st === 'present'
                                  ? 'bg-[#166534] text-white'
                                  : st === 'late'
                                  ? 'bg-[#92400E] text-white'
                                  : st === 'excused'
                                  ? 'bg-[#1E40AF] text-white'
                                  : 'bg-[#991B1B] text-white';
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => updateRow(stu.id, { status: st })}
                                  className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                    active ? activeCls : 'text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {st.charAt(0).toUpperCase() + st.slice(1)}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-3 min-w-[200px]">
                          <input
                            type="text"
                            value={row.remarks}
                            onChange={(e) => updateRow(stu.id, { remarks: e.target.value })}
                            placeholder="Optional note…"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col md:flex-row gap-4 md:items-end justify-between">
              <label className="block flex-1 max-w-xl">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">
                  Submission Summary Note
                </span>
                <input
                  type="text"
                  value={batchNotes}
                  onChange={(e) => setBatchNotes(e.target.value)}
                  placeholder="Optional instructor verification note recorded with this batch..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>

              <button
                type="submit"
                disabled={submittingBatch}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                {submittingBatch ? 'Submitting…' : 'Submit Official Attendance Record'}
              </button>
            </div>

            {batchMsg && (
              <div
                className={`mt-4 px-4 py-3 border text-sm flex items-center gap-2 ${
                  batchMsg.type === 'ok'
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{batchMsg.text}</span>
              </div>
            )}
          </div>
        </form>
      )}

      {/* TAB 2: Official Submissions Archive */}
      {subTab === 'submissions' && (
        <div className="bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">
              Official Submitted Attendance Batches
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Immutable timestamped log of every finalized sheet submitted by course instructors.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="text-left font-medium px-6 py-3">Date</th>
                  <th className="text-left font-medium px-4 py-3">Course &amp; Topic</th>
                  <th className="text-right font-medium px-4 py-3">Present</th>
                  <th className="text-right font-medium px-4 py-3">Late</th>
                  <th className="text-right font-medium px-4 py-3">Excused</th>
                  <th className="text-right font-medium px-4 py-3">Absent</th>
                  <th className="text-left font-medium px-6 py-3">Submitted By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-sm text-slate-500">
                      No official attendance batches have been submitted yet.
                    </td>
                  </tr>
                ) : (
                  submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3 font-mono text-xs tabular-nums text-[#0F1B2D] whitespace-nowrap">
                        {formatShortDate(sub.date)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0F1B2D]">
                          {sub.courseCode} · {sub.topic}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {sub.section} · {sub.notes || 'Official batch submission'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#166534] font-medium">
                        {sub.presentCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#92400E] font-medium">
                        {sub.lateCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1E40AF] font-medium">
                        {sub.excusedCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#991B1B] font-medium">
                        {sub.absentCount}
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-600 whitespace-nowrap">
                        <p className="font-medium text-[#0F1B2D]">{sub.submittedByName}</p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(sub.submittedAt)}</p>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Input & Submit Course Announcements / Deliverables */}
      {subTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleSubmitNotice(e)} className="lg:col-span-5 bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">
              Submit Announcement or Deliverable
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Course</span>
                <select
                  value={annCourse}
                  onChange={(e) => setAnnCourse(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                >
                  <option value="ALL">All Courses</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Type</span>
                <select
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as 'Notice' | 'Submission' | 'Reading' | 'Schedule')}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                >
                  <option value="Submission">Submission</option>
                  <option value="Notice">Notice</option>
                  <option value="Reading">Reading</option>
                  <option value="Schedule">Schedule</option>
                </select>
              </label>
            </div>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Title</span>
              <input
                required
                type="text"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g., Lab 4 Docker Compose Submission"
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Instructions / Body</span>
              <textarea
                required
                rows={4}
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Include submission instructions, due date, and referenced book chapter..."
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <button
              type="submit"
              disabled={postingAnn}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {postingAnn ? 'Submitting…' : 'Submit Notice'}
            </button>
            {annMsg && <p className="text-xs text-[#166534]">{annMsg}</p>}
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 p-6">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D] pb-3 border-b border-slate-200">
              Published Course Notices ({announcements.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {announcements.map((ann) => (
                <div key={ann.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {ann.courseCode} · {ann.category} · {ann.authorName} · {formatDateTime(ann.createdAt)}
                    </p>
                    <p className="text-sm font-semibold text-[#0F1B2D] mt-0.5">{ann.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteNotice(ann.id)}
                    className="p-1 text-slate-400 hover:text-[#991B1B] shrink-0 cursor-pointer"
                    aria-label="Delete notice"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Optional QR Session */}
      {subTab === 'optional-qr' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Optional Secondary Method</p>
                <h2 className="font-serif text-xl font-semibold text-[#0F1B2D] mt-0.5">
                  Optional Instructor QR Attendance Session
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Manual input &amp; submission remains the primary workflow. Optionally open a session QR code for students to check in themselves.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOptionalScanner((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                {showOptionalScanner ? 'Hide Pass Scanner' : 'Open Pass Scanner'}
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateQrSession(e)} className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-5 items-end">
              <label className="block md:col-span-4">
                <span className="block text-xs font-medium text-slate-600 mb-1">Course</span>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} · {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block md:col-span-4">
                <span className="block text-xs font-medium text-slate-600 mb-1">Session Topic</span>
                <input
                  type="text"
                  value={qrTopic}
                  onChange={(e) => setQrTopic(e.target.value)}
                  placeholder="Optional check-in label"
                  className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="block text-xs font-medium text-slate-600 mb-1">Minutes</span>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={qrDuration}
                  onChange={(e) => setQrDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>
              <button
                type="submit"
                disabled={creatingQr}
                className="md:col-span-2 px-4 py-2 text-xs font-medium text-white bg-[#0F1B2D] hover:bg-[#1E293B] whitespace-nowrap cursor-pointer"
              >
                {creatingQr ? 'Opening…' : 'Open QR Session'}
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {qrSessions.map((sess) => (
              <div key={sess.id} className="bg-white border border-slate-200 p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                <QrCodeCanvas
                  value={`CAMPUSLEDGER-SESSION|${sess.sessionCode}|${sess.courseCode}`}
                  size={130}
                  label={sess.sessionCode}
                />
                <div className="flex-1 min-w-0 text-center sm:text-left">
                  <p className="text-xs text-slate-500">
                    {sess.courseCode} · {sess.active ? 'Open' : 'Closed'} · {formatShortDate(sess.date)}
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-[#0F1B2D] mt-0.5">{sess.topic}</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Session Code: <span className="font-mono font-semibold text-[#0F1B2D]">{sess.sessionCode}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {sess.attendeeIds.length} checked in · Expires {formatDateTime(sess.expiresAt)}
                  </p>
                  {sess.active && (
                    <button
                      type="button"
                      onClick={() => void handleCloseQrSession(sess.id)}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991B1B] border border-[#FECACA] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Close Session
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {showOptionalScanner && (
            <QrScannerPanel
              courses={courses}
              students={users}
              defaultCourseId={courseId}
              title="Optional Instructor QR Pass Scanner"
              subtitle="Optionally scan a student QR pass directly to verify and mark them confirmed."
              onScanSuccess={() => onRefresh()}
            />
          )}
        </div>
      )}
    </div>
  );
}
