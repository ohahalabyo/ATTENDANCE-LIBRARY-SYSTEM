import type { AttendanceSource, AttendanceStatus, UserRole } from '../types';

export function roleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrator';
    case 'president':
      return 'Department President';
    case 'instructor':
      return 'Instructor';
    case 'student':
      return 'Student';
  }
}

export function statusLabel(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'Present';
    case 'late':
      return 'Late';
    case 'excused':
      return 'Excused';
    case 'absent':
      return 'Absent';
  }
}

export function statusTextClass(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'text-[#166534]';
    case 'late':
      return 'text-[#92400E]';
    case 'excused':
      return 'text-[#1E40AF]';
    case 'absent':
      return 'text-[#991B1B]';
  }
}

export function sourceLabel(source: AttendanceSource): string {
  switch (source) {
    case 'qr_president':
      return 'QR · President';
    case 'qr_instructor':
      return 'QR · Instructor';
    case 'manual_instructor':
      return 'Manual · Instructor';
    case 'self_qr_session':
      return 'QR · Self Check-In';
  }
}

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return '';
  const datePart = isoOrDate.includes('T') ? isoOrDate.slice(0, 10) : isoOrDate;
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return isoOrDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildStudentQrPayload(id: string, qrToken: string): string {
  return `CAMPUSLEDGER|${id}|${qrToken}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
