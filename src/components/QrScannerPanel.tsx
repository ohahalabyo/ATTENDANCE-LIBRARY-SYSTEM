import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Upload, ScanLine, CheckCircle2, AlertCircle } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, Course, UserAccount } from '../types';
import { buildStudentQrPayload } from '../lib/format';
import { apiRequest } from '../lib/api';

interface QrScannerPanelProps {
  courses: Course[];
  students: UserAccount[];
  defaultCourseId?: string;
  title?: string;
  subtitle?: string;
  onScanSuccess: (result: { record: AttendanceRecord; student: UserAccount; updated: boolean }) => void;
}

export function QrScannerPanel({
  courses,
  students,
  defaultCourseId,
  title = 'QR Attendance Scanner',
  subtitle = 'Scan a student’s 2026-series CampusLedger QR pass using camera, image upload, or direct ID detection.',
  onScanSuccess,
}: QrScannerPanelProps) {
  const scannerDomId = useId().replace(/:/g, '');
  const html5QrRef = useRef<Html5Qrcode | null>(null);
  const lastDecodedRef = useRef<{ value: string; time: number }>({ value: '', time: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [courseId, setCourseId] = useState(defaultCourseId || courses[0]?.id || 'crs-it213');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [scanStatus, setScanStatus] = useState<AttendanceStatus>('present');
  const [manualInput, setManualInput] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    student?: UserAccount;
    record?: AttendanceRecord;
    updated?: boolean;
  } | null>(null);

  useEffect(() => {
    if (defaultCourseId) setCourseId(defaultCourseId);
  }, [defaultCourseId]);

  const stopCamera = async () => {
    if (html5QrRef.current) {
      try {
        if (html5QrRef.current.isScanning) {
          await html5QrRef.current.stop();
        }
        await html5QrRef.current.clear();
      } catch {
        // Ignore teardown noise
      }
      html5QrRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const submitPayload = async (rawPayload: string) => {
    const trimmed = rawPayload.trim();
    if (!trimmed || submitting) return;

    // Prevent rapid duplicate scans of same QR within 2.5s
    const now = Date.now();
    if (lastDecodedRef.current.value === trimmed && now - lastDecodedRef.current.time < 2500) {
      return;
    }
    lastDecodedRef.current = { value: trimmed, time: now };

    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await apiRequest<{
        record: AttendanceRecord;
        student: UserAccount;
        updated: boolean;
      }>('/api/attendance/scan', {
        method: 'POST',
        body: JSON.stringify({
          qrPayload: trimmed,
          courseId,
          date,
          status: scanStatus,
          remarks,
        }),
      });
      setFeedback({
        type: 'success',
        message: result.updated
          ? `Updated existing record for ${result.student.fullName} (${result.student.id})`
          : `Detected & logged ${result.student.fullName} (${result.student.id})`,
        student: result.student,
        record: result.record,
        updated: result.updated,
      });
      setManualInput('');
      setRemarks('');
      onScanSuccess(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to verify QR code.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setFeedback(null);
    try {
      await stopCamera();
      const instance = new Html5Qrcode(scannerDomId);
      html5QrRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void submitPayload(decodedText);
        },
        () => {
          // Continuous scan frame misses are normal
        }
      );
      setCameraActive(true);
    } catch {
      setCameraActive(false);
      setCameraError(
        'Camera preview is unavailable in this browser or permission was declined. Use Upload QR Image, manual ID entry, or Quick-Detect Roster below.'
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    try {
      const tempId = `${scannerDomId}-file`;
      const container = document.getElementById(tempId);
      if (!container) return;
      const qr = new Html5Qrcode(tempId);
      const decoded = await qr.scanFile(file, false);
      await qr.clear();
      await submitPayload(decoded);
    } catch {
      setFeedback({
        type: 'error',
        message: 'No readable CampusLedger QR code was detected in the selected image.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const scannableStudents = students.filter((u) => u.role === 'student' || u.role === 'president');

  return (
    <div className="bg-white border border-slate-200 p-6">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#0F1B2D]">{title}</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!cameraActive ? (
            <button
              type="button"
              onClick={() => void startCamera()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Start Camera Scan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#991B1B] hover:bg-[#7F1D1D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CameraOff className="w-3.5 h-3.5" />
              Stop Camera
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Scan Image
          </button>
        </div>
      </div>

      {/* Hidden container for file QR decoding */}
      <div id={`${scannerDomId}-file`} className="hidden" />

      {/* Session Context Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-5 border-b border-slate-200">
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">Target Course</span>
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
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
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] font-mono tabular-nums focus:outline-none focus:border-[#1E3A8A]"
          />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">Default Mark</span>
          <select
            value={scanStatus}
            onChange={(e) => setScanStatus(e.target.value as AttendanceStatus)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
          >
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="excused">Excused</option>
          </select>
        </label>
      </div>

      {/* Scanner Viewport + Direct Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-stretch">
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex-1 min-h-[240px] bg-[#0F1B2D] flex flex-col items-center justify-center relative overflow-hidden p-4">
            <div
              id={scannerDomId}
              className={`w-full max-w-[300px] ${cameraActive ? 'block' : 'hidden'}`}
            />
            {!cameraActive && (
              <div className="text-center px-4">
                <ScanLine className="w-10 h-10 text-slate-300 mx-auto mb-3 stroke-[1.5]" />
                <p className="text-sm font-medium text-white">Scanner Ready</p>
                <p className="text-xs text-slate-300 mt-1 max-w-[260px] mx-auto leading-relaxed">
                  Click Start Camera Scan to detect student QR codes live, or upload a saved QR pass image.
                </p>
              </div>
            )}
          </div>
          {cameraError && (
            <p className="mt-2.5 text-xs text-[#92400E] leading-relaxed">{cameraError}</p>
          )}
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-5">
          <div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitPayload(manualInput);
              }}
              className="space-y-3"
            >
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">
                  Direct QR Payload or Student ID (2026-series)
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="e.g., 20261234 or CAMPUSLEDGER|20261234|CL26-..."
                    className="flex-1 px-3 py-2 text-sm font-mono bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !manualInput.trim()}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#0F1B2D] hover:bg-[#1E293B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {submitting ? 'Detecting…' : 'Detect & Log'}
                  </button>
                </div>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">Optional Note</span>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Room check, late arrival reason, lab seat, etc."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>
            </form>

            {/* Quick-Detect Student Roster (useful for desktop demos & video walkthrough) */}
            <div className="mt-5 pt-4 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-600 mb-2">
                Quick-Detect Registered Pass (simulate barcode reader)
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-[108px] overflow-y-auto pr-1">
                {scannableStudents.slice(0, 10).map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitPayload(buildStudentQrPayload(stu.id, stu.qrToken))}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 hover:border-[#1E3A8A] hover:text-[#1E3A8A] text-[#0F1B2D] transition-colors font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {stu.id} · {stu.fullName.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Detection Feedback */}
          {feedback && (
            <div
              className={`p-4 border flex items-start gap-3 ${
                feedback.type === 'success'
                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              )}
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{feedback.message}</p>
                {feedback.student && feedback.record && (
                  <p className="text-xs mt-1 font-mono tabular-nums opacity-90">
                    {feedback.student.yearSection} · {feedback.record.courseCode} · {feedback.record.date}{' '}
                    {feedback.record.timeLogged} · {feedback.record.status.toUpperCase()}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
