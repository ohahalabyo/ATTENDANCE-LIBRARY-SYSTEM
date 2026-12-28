import { useMemo, useState } from 'react';
import { Download, Trash2, QrCode, Send } from 'lucide-react';
import type { Announcement, AttendanceRecord, AttendanceStatus, Course, UserAccount } from '../types';
import { QrScannerPanel } from './QrScannerPanel';
import { QrCodeCanvas } from './QrCodeCanvas';
import {
  buildStudentQrPayload,
  exportToCsv,
  formatShortDate,
  sourceLabel,
  statusLabel,
  statusTextClass,
} from '../lib/format';
import { apiRequest } from '../lib/api';

interface PresidentPortalProps {
  user: UserAccount;
  users: UserAccount[];
  courses: Course[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  onRefresh: () => void;
}

export function PresidentPortal({
  user,
  users,
  courses,
  attendance,
  announcements,
  onRefresh,
}: PresidentPortalProps) {
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMyPass, setShowMyPass] = useState(false);

  // Notice submission
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeCourse, setNoticeCourse] = useState('ALL');
  const [posting, setPosting] = useState(false);
  const [noticeFeedback, setNoticeFeedback] = useState('');

  const today = new Date().toISOString().slice(0, 10);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendance.filter((r) => {
      if (courseFilter !== 'all' && r.courseId !== courseFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dateFilter && r.date !== dateFilter) return false;
      if (q && !`${r.studentId} ${r.studentName} ${r.courseCode} ${r.yearSection}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [attendance, courseFilter, statusFilter, dateFilter, searchQuery]);

  const todayStats = useMemo(() => {
    const todays = attendance.filter((r) => r.date === today);
    return {
      totalToday: todays.length,
      present: todays.filter((r) => r.status === 'present').length,
      late: todays.filter((r) => r.status === 'late').length,
      awaiting: attendance.filter((r) => !r.verifiedByInstructor).length,
    };
  }, [attendance, today]);

  const handleStatusChange = async (record: AttendanceRecord, status: AttendanceStatus) => {
    await apiRequest(`/api/attendance/${record.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/attendance/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const handleExportCsv = () => {
    exportToCsv(
      `campusledger-department-attendance-${today}.csv`,
      ['Date', 'Time', 'Student ID', 'Name', 'Section', 'Course', 'Status', 'Method', 'Verified', 'Remarks'],
      filteredRecords.map((r) => [
        r.date,
        r.timeLogged,
        r.studentId,
        r.studentName,
        r.yearSection,
        r.courseCode,
        statusLabel(r.status),
        sourceLabel(r.source),
        r.verifiedByInstructor ? 'Confirmed' : 'Pending',
        r.remarks,
      ])
    );
  };

  const handlePostNotice = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    setPosting(true);
    setNoticeFeedback('');
    try {
      await apiRequest('/api/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: noticeTitle.trim(),
          body: noticeBody.trim(),
          courseCode: noticeCourse,
          category: 'Notice',
        }),
      });
      setNoticeTitle('');
      setNoticeBody('');
      setNoticeFeedback('Department notice posted.');
      onRefresh();
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Department President Console · <span className="font-mono tabular-nums">{user.id}</span>
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#0F1B2D] mt-1">{user.fullName}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Primary QR pass scanner &amp; live attendance monitoring for the IT Department.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMyPass((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            {showMyPass ? 'Hide My Pass' : 'My Student Pass'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F1B2D] hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs text-slate-500">Logged Today</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">
            {todayStats.totalToday}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Present Today</p>
          <p className="font-serif text-2xl font-semibold text-[#166534] tabular-nums mt-1">
            {todayStats.present}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Late Today</p>
          <p className="font-serif text-2xl font-semibold text-[#92400E] tabular-nums mt-1">
            {todayStats.late}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Awaiting Instructor Verification</p>
          <p className="font-serif text-2xl font-semibold text-[#1E40AF] tabular-nums mt-1">
            {todayStats.awaiting}
          </p>
        </div>
      </div>

      {/* Optional My Student QR Pass */}
      {showMyPass && (
        <div className="bg-white border border-slate-200 p-6 flex flex-col sm:flex-row items-center gap-6">
          <QrCodeCanvas
            value={buildStudentQrPayload(user.id, user.qrToken)}
            size={140}
            downloadName={`CampusLedger-QR-${user.id}.png`}
            showDownload
          />
          <div>
            <p className="text-xs text-slate-500">Department President Personal Pass</p>
            <h2 className="font-serif text-xl font-semibold text-[#0F1B2D] mt-0.5">{user.fullName}</h2>
            <p className="font-mono text-xs text-slate-600 mt-1 tabular-nums">{buildStudentQrPayload(user.id, user.qrToken)}</p>
            <p className="text-xs text-slate-500 mt-2 max-w-md">
              Use this pass when checking into classes where an instructor records attendance manually or scans passes directly.
            </p>
          </div>
        </div>
      )}

      {/* Primary Feature: QR Scanner & Live Detection */}
      <QrScannerPanel
        courses={courses}
        students={users}
        title="Department President QR Scanner & Detector"
        subtitle="Detect student 2026-series QR passes on arrival to record live attendance for instructor review and final submission."
        onScanSuccess={() => onRefresh()}
      />

      {/* Department Attendance Monitoring Table */}
      <div className="bg-white border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">
              Department Attendance Log ({filteredRecords.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review, adjust, or export attendance entries detected across IT sections.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID or name…"
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A] w-44"
            />
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="all">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="excused">Excused</option>
              <option value="absent">Absent</option>
            </select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <th className="text-left font-medium px-6 py-3">Date / Time</th>
                <th className="text-left font-medium px-4 py-3">ID</th>
                <th className="text-left font-medium px-4 py-3">Student</th>
                <th className="text-left font-medium px-4 py-3">Course</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="text-left font-medium px-4 py-3">Method</th>
                <th className="text-left font-medium px-4 py-3">Instructor Review</th>
                <th className="text-right font-medium px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-sm text-slate-500">
                    No attendance logs match the active filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {formatShortDate(rec.date)} · {rec.timeLogged}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#0F1B2D] whitespace-nowrap">
                      {rec.studentId}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-sm font-medium text-[#0F1B2D]">{rec.studentName}</p>
                      <p className="text-[11px] text-slate-500">{rec.yearSection}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-xs text-[#0F1B2D] whitespace-nowrap">
                      {rec.courseCode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={rec.status}
                        onChange={(e) => void handleStatusChange(rec, e.target.value as AttendanceStatus)}
                        className={`text-xs font-semibold bg-transparent border border-slate-200 px-2 py-1 focus:outline-none focus:border-[#1E3A8A] ${statusTextClass(rec.status)}`}
                      >
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="excused">Excused</option>
                        <option value="absent">Absent</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {sourceLabel(rec.source)}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className={rec.verifiedByInstructor ? 'text-[#166534] font-medium' : 'text-slate-500'}>
                        {rec.verifiedByInstructor ? 'Confirmed' : 'Pending Review'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleDelete(rec.id)}
                        className="p-1 text-slate-400 hover:text-[#991B1B] cursor-pointer"
                        aria-label={`Delete record for ${rec.studentName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Post Departmental Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={(e) => void handlePostNotice(e)} className="lg:col-span-5 bg-white border border-slate-200 p-6 space-y-3.5">
          <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">Post Department Notice</h2>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Course Scope</span>
            <select
              value={noticeCourse}
              onChange={(e) => setNoticeCourse(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="ALL">All IT Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Title</span>
            <input
              required
              type="text"
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="e.g., Lab 304 Early QR Check-In"
              className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Message</span>
            <textarea
              required
              rows={3}
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="Details for students and section officers..."
              className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {posting ? 'Posting…' : 'Publish Notice'}
          </button>
          {noticeFeedback && <p className="text-xs text-[#166534]">{noticeFeedback}</p>}
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 p-6">
          <h2 className="font-serif text-lg font-semibold text-[#0F1B2D] pb-3 border-b border-slate-200">
            Recent Department Notices
          </h2>
          <div className="divide-y divide-slate-100">
            {announcements.slice(0, 5).map((ann) => (
              <div key={ann.id} className="py-3">
                <p className="text-xs text-slate-500">
                  {ann.courseCode} · {ann.authorName} · {ann.category}
                </p>
                <p className="text-sm font-semibold text-[#0F1B2D] mt-0.5">{ann.title}</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
