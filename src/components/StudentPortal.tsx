import { useMemo, useState } from 'react';
import { Printer, RefreshCw, CheckCircle2, AlertCircle, KeyRound } from 'lucide-react';
import type { Announcement, AttendanceRecord, Course, QrSession, UserAccount } from '../types';
import { QrCodeCanvas } from './QrCodeCanvas';
import {
  buildStudentQrPayload,
  formatDateTime,
  formatShortDate,
  sourceLabel,
  statusLabel,
  statusTextClass,
} from '../lib/format';
import { apiRequest } from '../lib/api';

interface StudentPortalProps {
  user: UserAccount;
  courses: Course[];
  attendance: AttendanceRecord[];
  qrSessions: QrSession[];
  announcements: Announcement[];
  onRefresh: () => void;
  onUserUpdated: (user: UserAccount) => void;
  onOpenLibrary: () => void;
}

export function StudentPortal({
  user,
  courses,
  attendance,
  qrSessions,
  announcements,
  onRefresh,
  onUserUpdated,
  onOpenLibrary,
}: StudentPortalProps) {
  const [courseFilter, setCourseFilter] = useState('all');
  const [sessionCodeInput, setSessionCodeInput] = useState('');
  const [checkInMsg, setCheckInMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);

  // Account settings
  const [showPassForm, setShowPassForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState(user.email);
  const [accountMsg, setAccountMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [rotatingQr, setRotatingQr] = useState(false);

  const myRecords = useMemo(() => {
    return attendance
      .filter((r) => r.studentId === user.id)
      .filter((r) => courseFilter === 'all' || r.courseId === courseFilter);
  }, [attendance, user.id, courseFilter]);

  const counts = useMemo(() => {
    const allMine = attendance.filter((r) => r.studentId === user.id);
    const present = allMine.filter((r) => r.status === 'present').length;
    const late = allMine.filter((r) => r.status === 'late').length;
    const excused = allMine.filter((r) => r.status === 'excused').length;
    const absent = allMine.filter((r) => r.status === 'absent').length;
    const total = allMine.length;
    const rate = total > 0 ? Math.round(((present + late + excused) / total) * 100) : 100;
    return { present, late, excused, absent, total, rate };
  }, [attendance, user.id]);

  const activeSessions = qrSessions.filter((s) => s.active);
  const qrPayload = buildStudentQrPayload(user.id, user.qrToken);

  const handleSessionCheckIn = async (e: React.SyntheticEvent, codeOverride?: string) => {
    e.preventDefault();
    const code = (codeOverride ?? sessionCodeInput).trim();
    if (!code) return;
    setCheckingIn(true);
    setCheckInMsg(null);
    try {
      const res = await apiRequest<{ ok: boolean; session: QrSession }>('/api/qr-sessions/checkin', {
        method: 'POST',
        body: JSON.stringify({ sessionCode: code }),
      });
      setCheckInMsg({
        type: 'ok',
        text: `Checked in to ${res.session.courseCode} (${res.session.sessionCode}).`,
      });
      setSessionCodeInput('');
      onRefresh();
    } catch (err) {
      setCheckInMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to check in.',
      });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleRotateQr = async () => {
    setRotatingQr(true);
    try {
      const res = await apiRequest<{ user: UserAccount }>(`/api/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ rotateQr: true }),
      });
      onUserUpdated(res.user);
      setAccountMsg({ type: 'ok', text: 'Your QR pass token has been refreshed.' });
    } catch (err) {
      setAccountMsg({ type: 'err', text: err instanceof Error ? err.message : 'Failed to refresh QR pass.' });
    } finally {
      setRotatingQr(false);
    }
  };

  const handleUpdateAccount = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAccountMsg(null);
    try {
      const body: Record<string, string> = { email: newEmail.trim() };
      if (newPassword.trim()) body.password = newPassword.trim();
      const res = await apiRequest<{ user: UserAccount }>(`/api/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      onUserUpdated(res.user);
      setNewPassword('');
      setShowPassForm(false);
      setAccountMsg({ type: 'ok', text: 'Account settings saved successfully.' });
    } catch (err) {
      setAccountMsg({ type: 'err', text: err instanceof Error ? err.message : 'Unable to save settings.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Student Account · <span className="font-mono tabular-nums">{user.id}</span> · {user.yearSection}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#0F1B2D] mt-1">{user.fullName}</h1>
          <p className="text-sm text-slate-600 mt-1">{user.program} · {user.department}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={onOpenLibrary}
            className="px-4 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Books Library ({user.borrowedBookIds.length} borrowed)
          </button>
          <button
            type="button"
            onClick={() => setShowPassForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F1B2D] hover:bg-[#1E293B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Account Settings
          </button>
        </div>
      </div>

      {accountMsg && (
        <div
          className={`px-4 py-3 border text-sm flex items-center gap-2 ${
            accountMsg.type === 'ok'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {accountMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{accountMsg.text}</span>
        </div>
      )}

      {showPassForm && (
        <form onSubmit={(e) => void handleUpdateAccount(e)} className="bg-white border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-end no-print">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">Email Address</span>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1">New Password (leave blank to keep)</span>
            <input
              type="password"
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 4 characters"
              className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] cursor-pointer"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={() => setShowPassForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Attendance Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 bg-white border border-slate-200 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs text-slate-500">Attendance Rate</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">{counts.rate}%</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Present</p>
          <p className="font-serif text-2xl font-semibold text-[#166534] tabular-nums mt-1">{counts.present}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Late</p>
          <p className="font-serif text-2xl font-semibold text-[#92400E] tabular-nums mt-1">{counts.late}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Excused</p>
          <p className="font-serif text-2xl font-semibold text-[#1E40AF] tabular-nums mt-1">{counts.excused}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Absent</p>
          <p className="font-serif text-2xl font-semibold text-[#991B1B] tabular-nums mt-1">{counts.absent}</p>
        </div>
      </div>

      {/* Main Split: Digital QR Pass + Optional Check-In / Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Student Digital Attendance Pass */}
        <div className="lg:col-span-5 bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-slate-200">
              <p className="text-xs text-slate-500">Personal Attendance Pass</p>
              <h2 className="font-serif text-xl font-semibold text-[#0F1B2D] mt-0.5">
                Scannable Student QR Code
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Present this QR pass to the Department President during class roll call for instant attendance logging.
              </p>
            </div>

            <div className="py-6 flex flex-col items-center">
              <QrCodeCanvas
                value={qrPayload}
                size={196}
                label={qrPayload}
                downloadName={`CampusLedger-QR-${user.id}.png`}
                showDownload
              />
            </div>

            <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-xs">
              <div>
                <dt className="text-slate-500">Student ID</dt>
                <dd className="font-mono font-medium text-[#0F1B2D] mt-0.5 tabular-nums">{user.id}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Section</dt>
                <dd className="font-medium text-[#0F1B2D] mt-0.5">{user.yearSection}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Pass
            </button>
            <button
              type="button"
              disabled={rotatingQr}
              onClick={() => void handleRotateQr()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {rotatingQr ? 'Refreshing…' : 'Rotate Token'}
            </button>
          </div>
        </div>

        {/* Right Column: Optional QR Session Check-In & Notices */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-white border border-slate-200 p-6 no-print">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">
              Optional Instructor QR Session Check-In
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              When an instructor opens an optional QR session, enter the session code below to mark yourself present.
            </p>

            <form onSubmit={(e) => void handleSessionCheckIn(e)} className="mt-4 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={sessionCodeInput}
                onChange={(e) => setSessionCodeInput(e.target.value)}
                placeholder="e.g., CL-IT213-2026"
                className="flex-1 px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
              <button
                type="submit"
                disabled={checkingIn || !sessionCodeInput.trim()}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {checkingIn ? 'Checking In…' : 'Check In'}
              </button>
            </form>

            {activeSessions.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-medium text-slate-500">Active Sessions</p>
                {activeSessions.map((sess) => {
                  const alreadyIn = sess.attendeeIds.includes(user.id);
                  return (
                    <div
                      key={sess.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs py-2 border-b border-slate-100 last:border-b-0"
                    >
                      <div>
                        <p className="font-medium text-[#0F1B2D]">
                          {sess.courseCode} · {sess.topic}
                        </p>
                        <p className="text-slate-500 font-mono mt-0.5">{sess.sessionCode}</p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyIn || checkingIn}
                        onClick={(e) => void handleSessionCheckIn(e, sess.sessionCode)}
                        className="px-3 py-1.5 text-xs font-medium border border-slate-300 text-[#0F1B2D] hover:bg-slate-50 disabled:text-[#166534] disabled:border-[#BBF7D0] disabled:bg-[#F0FDF4] self-start sm:self-center whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {alreadyIn ? 'Checked In' : 'Quick Check-In'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {checkInMsg && (
              <p
                className={`mt-3 text-xs px-3 py-2 border ${
                  checkInMsg.type === 'ok'
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                {checkInMsg.text}
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 p-6 flex-1">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D] pb-3 border-b border-slate-200">
              Department Notices &amp; Deadlines
            </h2>
            <div className="divide-y divide-slate-100">
              {announcements.slice(0, 4).map((ann) => (
                <div key={ann.id} className="py-3.5">
                  <p className="text-xs text-slate-500">
                    {ann.courseCode} · {ann.category} · {formatDateTime(ann.createdAt)}
                  </p>
                  <p className="text-sm font-semibold text-[#0F1B2D] mt-0.5">{ann.title}</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Attendance History Table */}
      <div className="bg-white border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">My Attendance History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every record logged by the Department President or course Instructor.
            </p>
          </div>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
          >
            <option value="all">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <th className="text-left font-medium px-6 py-3">Date</th>
                <th className="text-left font-medium px-4 py-3">Time</th>
                <th className="text-left font-medium px-4 py-3">Course</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="text-left font-medium px-4 py-3">Method</th>
                <th className="text-left font-medium px-4 py-3">Verification</th>
                <th className="text-left font-medium px-6 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-slate-500">
                    No attendance records found for the selected course filter.
                  </td>
                </tr>
              ) : (
                myRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-[#0F1B2D] whitespace-nowrap">
                      {formatShortDate(rec.date)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {rec.timeLogged}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0F1B2D] whitespace-nowrap">
                      {rec.courseCode}
                    </td>
                    <td className={`px-4 py-3 font-semibold text-xs whitespace-nowrap ${statusTextClass(rec.status)}`}>
                      {statusLabel(rec.status)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {sourceLabel(rec.source)}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-slate-600">
                      {rec.verifiedByInstructor ? 'Confirmed' : 'Pending Review'}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600 max-w-xs truncate">
                      {rec.remarks || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
