import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type { AuditEntry, UserAccount, UserRole } from '../types';
import { exportToCsv, formatDateTime, roleLabel } from '../lib/format';
import { apiRequest } from '../lib/api';

interface AdminDirectoryProps {
  currentUser: UserAccount;
  users: UserAccount[];
  onRefresh: () => void;
}

export function AdminDirectory({ currentUser, users, onRefresh }: AdminDirectoryProps) {
  const [activeTab, setActiveTab] = useState<'credentials' | 'audit'>('credentials');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [revealAll, setRevealAll] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  // Add/Edit modal
  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('student');
  const [formSection, setFormSection] = useState('BSIT 2-A');
  const [formEmail, setFormEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activeTab === 'audit') {
      apiRequest<{ audit: AuditEntry[] }>('/api/admin/audit')
        .then((res) => setAudit(res.audit || []))
        .catch(() => {});
    }
  }, [activeTab]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q && !`${u.id} ${u.fullName} ${u.yearSection} ${u.email} ${u.role}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [users, roleFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      total: users.length,
      students: users.filter((u) => u.role === 'student').length,
      president: users.filter((u) => u.role === 'president').length,
      instructors: users.filter((u) => u.role === 'instructor').length,
      admin: users.filter((u) => u.role === 'admin').length,
    }),
    [users]
  );

  const toggleRowReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyText = (value: string, key: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const openCreate = () => {
    setEditingUser(null);
    setFormId('');
    setFormName('');
    setFormPassword('Pass@2026');
    setFormRole('student');
    setFormSection('BSIT 2-A');
    setFormEmail('');
    setFormError('');
    setShowCreate(true);
  };

  const openEdit = (u: UserAccount) => {
    setEditingUser(u);
    setFormId(u.id);
    setFormName(u.fullName);
    setFormPassword(u.password || '');
    setFormRole(u.role);
    setFormSection(u.yearSection);
    setFormEmail(u.email);
    setFormError('');
    setShowCreate(true);
  };

  const handleSaveUser = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingUser) {
        await apiRequest(`/api/users/${editingUser.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: formName.trim(),
            password: formPassword.trim(),
            role: formRole,
            yearSection: formSection.trim(),
            email: formEmail.trim(),
          }),
        });
      } else {
        await apiRequest('/api/users', {
          method: 'POST',
          body: JSON.stringify({
            id: formId.trim() || undefined,
            fullName: formName.trim(),
            password: formPassword.trim(),
            role: formRole,
            yearSection: formSection.trim(),
            email: formEmail.trim() || undefined,
          }),
        });
      }
      setShowCreate(false);
      onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (u: UserAccount) => {
    try {
      await apiRequest(`/api/users/${u.id}`, { method: 'DELETE' });
      onRefresh();
    } catch {
      // Ignored cleanly
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      'campusledger-pit-credentials.csv',
      ['ID Number', 'Full Name', 'Role', 'Year/Section', 'Email', 'Password'],
      filteredUsers.map((u) => [
        u.id,
        u.fullName,
        roleLabel(u.role),
        u.yearSection,
        u.email,
        revealAll ? u.password || '' : '••••••••',
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">
            Administrator Credential Directory · <span className="font-mono tabular-nums">{currentUser.id}</span>
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#0F1B2D] mt-1">
            Accounts, IDs &amp; Passwords
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Central directory to inspect every user ID and password for IT213 PIT administration and testing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRevealAll((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {revealAll ? 'Mask All Passwords' : 'Reveal All Passwords'}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Account
          </button>
        </div>
      </div>

      {/* Recording Safety Reminder matching IT213 Video Guideline #8 */}
      <div className="bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 flex items-start gap-3 text-xs text-[#92400E]">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          PIT Demo &amp; Video Safety Notice: Passwords are viewable here strictly for your IT213 project demonstration.
          Per IT213 Video Recording Guideline #8, keep passwords masked while recording your public tutorial video.
        </p>
      </div>

      {/* Summary Counts */}
      <div className="grid grid-cols-2 md:grid-cols-5 bg-white border border-slate-200 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs text-slate-500">Total Accounts</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">{counts.total}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Students</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">{counts.students}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Dept. President</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">{counts.president}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Instructors</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">{counts.instructors}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Admins</p>
          <p className="font-serif text-2xl font-semibold text-[#0F1B2D] tabular-nums mt-1">{counts.admin}</p>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70">
          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              activeTab === 'credentials' ? 'bg-white text-[#0F1B2D]' : 'text-slate-600 hover:text-[#0F1B2D]'
            }`}
          >
            Credential Directory ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              activeTab === 'audit' ? 'bg-white text-[#0F1B2D]' : 'text-slate-600 hover:text-[#0F1B2D]'
            }`}
          >
            System Audit Trail
          </button>
        </div>

        {activeTab === 'credentials' && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({revealAll ? 'Visible' : 'Masked'})
          </button>
        )}
      </div>

      {activeTab === 'credentials' ? (
        <div className="bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, name, role, or section…"
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['all', 'student', 'president', 'instructor', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    roleFilter === r
                      ? 'bg-[#0F1B2D] text-white border-[#0F1B2D]'
                      : 'bg-white text-slate-600 border-slate-300 hover:text-[#0F1B2D]'
                  }`}
                >
                  {r === 'all' ? 'All Roles' : roleLabel(r)}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="text-left font-medium px-6 py-3">ID Number</th>
                  <th className="text-left font-medium px-4 py-3">Full Name</th>
                  <th className="text-left font-medium px-4 py-3">Role</th>
                  <th className="text-left font-medium px-4 py-3">Section / Unit</th>
                  <th className="text-left font-medium px-4 py-3">Password</th>
                  <th className="text-right font-medium px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isVisible = revealAll || revealedIds[u.id];
                  const pwd = u.password || '';
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#0F1B2D]">
                            {u.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(u.id, `id-${u.id}`)}
                            className="text-slate-400 hover:text-[#1E3A8A] cursor-pointer"
                            aria-label={`Copy ID ${u.id}`}
                          >
                            {copiedKey === `id-${u.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#166534]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#0F1B2D]">{u.fullName}</p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap font-medium">
                        {roleLabel(u.role)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {u.yearSection}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono text-xs text-[#0F1B2D] min-w-[100px] inline-block">
                            {isVisible ? pwd : '••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleRowReveal(u.id)}
                            className="text-slate-400 hover:text-[#0F1B2D] cursor-pointer"
                            aria-label={isVisible ? 'Hide password' : 'Show password'}
                          >
                            {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(pwd, `pw-${u.id}`)}
                            className="text-slate-400 hover:text-[#1E3A8A] cursor-pointer"
                            aria-label={`Copy password for ${u.id}`}
                          >
                            {copiedKey === `pw-${u.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#166534]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(u)}
                            className="p-1 text-slate-400 hover:text-[#1E3A8A] cursor-pointer"
                            aria-label={`Edit ${u.fullName}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {u.id !== currentUser.id && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteUser(u)}
                              className="p-1 text-slate-400 hover:text-[#991B1B] cursor-pointer"
                              aria-label={`Delete ${u.fullName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">System Audit Trail</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Recent sign-ins, QR scans, submitted sheets, and credential edits.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <th className="text-left font-medium px-6 py-3">Timestamp</th>
                  <th className="text-left font-medium px-4 py-3">Actor</th>
                  <th className="text-left font-medium px-4 py-3">Action</th>
                  <th className="text-left font-medium px-6 py-3">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audit.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-6 py-3 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-xs font-medium text-[#0F1B2D]">{entry.actorName}</p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {entry.actorId} · {roleLabel(entry.actorRole)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#1E3A8A] whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Account Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B2D]/50 flex items-center justify-center p-4"
          onClick={() => setShowCreate(false)}
        >
          <form
            onSubmit={(e) => void handleSaveUser(e)}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="font-serif text-xl font-semibold text-[#0F1B2D]">
                {editingUser ? `Edit Account ${editingUser.id}` : 'Create New 2026 Account'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="text-slate-400 hover:text-[#0F1B2D] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">ID Number</span>
                <input
                  type="text"
                  disabled={Boolean(editingUser)}
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                  placeholder="Auto (2026XXXX)"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 disabled:bg-slate-50 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Role</span>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                >
                  <option value="student">Student</option>
                  <option value="president">Department President</option>
                  <option value="instructor">Instructor</option>
                  <option value="admin">Administrator</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Full Name</span>
              <input
                required
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Year / Section / Unit</span>
                <input
                  type="text"
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 mb-1">Password</span>
                <input
                  required
                  type="text"
                  minLength={4}
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Email</span>
              <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="name@campusledger.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>

            {formError && (
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] cursor-pointer"
              >
                {saving ? 'Saving…' : editingUser ? 'Update Account' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
