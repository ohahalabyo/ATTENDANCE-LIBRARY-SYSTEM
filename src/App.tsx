import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  KeyRound,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  Server,
  X,
} from 'lucide-react';
import type {
  Announcement,
  AttendanceRecord,
  AttendanceSubmission,
  Book,
  BookCategoryMeta,
  Course,
  QrSession,
  UserAccount,
} from './types';
import { apiRequest, getStoredToken, setStoredToken } from './lib/api';
import { roleLabel } from './lib/format';
import { LandingPage } from './components/LandingPage';
import { StudentPortal } from './components/StudentPortal';
import { PresidentPortal } from './components/PresidentPortal';
import { InstructorPortal } from './components/InstructorPortal';
import { AdminDirectory } from './components/AdminDirectory';
import { BooksLibrary } from './components/BooksLibrary';
import { PitGuideView } from './components/PitGuideView';

type ActiveSection = 'dashboard' | 'credentials' | 'ledger' | 'scanner' | 'library' | 'pit';

interface NavItem {
  id: ActiveSection;
  label: string;
  icon: typeof QrCode;
}

function defaultSectionForRole(role: UserAccount['role']): ActiveSection {
  if (role === 'admin') return 'credentials';
  if (role === 'instructor') return 'ledger';
  if (role === 'president') return 'scanner';
  return 'dashboard';
}

function navItemsForRole(role: UserAccount['role']): NavItem[] {
  if (role === 'admin') {
    return [
      { id: 'credentials', label: 'Credential Directory', icon: KeyRound },
      { id: 'ledger', label: 'Instructor Ledger', icon: ClipboardCheck },
      { id: 'scanner', label: 'QR Scanner & Monitor', icon: QrCode },
      { id: 'library', label: 'Books Library', icon: BookOpen },
      { id: 'pit', label: 'PIT Deployment Guide', icon: Server },
    ];
  }
  if (role === 'instructor') {
    return [
      { id: 'ledger', label: 'Attendance Ledger', icon: ClipboardCheck },
      { id: 'library', label: 'Books Library', icon: BookOpen },
      { id: 'pit', label: 'PIT Deployment Guide', icon: Server },
    ];
  }
  if (role === 'president') {
    return [
      { id: 'scanner', label: 'QR Scanner & Monitor', icon: QrCode },
      { id: 'library', label: 'Books Library', icon: BookOpen },
      { id: 'pit', label: 'PIT Deployment Guide', icon: Server },
    ];
  }
  return [
    { id: 'dashboard', label: 'My Attendance & QR', icon: QrCode },
    { id: 'library', label: 'Books Library', icon: BookOpen },
    { id: 'pit', label: 'PIT Deployment Guide', icon: Server },
  ];
}

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [booting, setBooting] = useState(true);
  const [section, setSection] = useState<ActiveSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Domain datasets
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [submissions, setSubmissions] = useState<AttendanceSubmission[]>([]);
  const [qrSessions, setQrSessions] = useState<QrSession[]>([]);
  const [categories, setCategories] = useState<BookCategoryMeta[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [uRes, cRes, aRes, sRes, qRes, bRes, nRes] = await Promise.all([
        apiRequest<{ users: UserAccount[] }>('/api/users'),
        apiRequest<{ courses: Course[] }>('/api/courses'),
        apiRequest<{ attendance: AttendanceRecord[] }>('/api/attendance'),
        apiRequest<{ submissions: AttendanceSubmission[] }>('/api/submissions'),
        apiRequest<{ sessions: QrSession[] }>('/api/qr-sessions'),
        apiRequest<{ categories: BookCategoryMeta[]; books: Book[] }>('/api/books'),
        apiRequest<{ announcements: Announcement[] }>('/api/announcements'),
      ]);
      setUsers(uRes.users || []);
      setCourses(cRes.courses || []);
      setAttendance(aRes.attendance || []);
      setSubmissions(sRes.submissions || []);
      setQrSessions(qRes.sessions || []);
      setCategories(bRes.categories || []);
      setBooks(bRes.books || []);
      setAnnouncements(nRes.announcements || []);
    } catch {
      // If session expired, return cleanly to sign-in
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Restore existing session on reload
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBooting(false);
      return;
    }
    apiRequest<{ user: UserAccount }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setSection(defaultSectionForRole(res.user.role));
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => {
        setBooting(false);
      });
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (userId) {
      void loadWorkspaceData();
    }
  }, [userId, loadWorkspaceData]);

  const handleAuthenticated = (authedUser: UserAccount, _token: string) => {
    setUser(authedUser);
    setSection(defaultSectionForRole(authedUser.role));
    setMobileNavOpen(false);
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network errors
    }
    setStoredToken(null);
    setUser(null);
    setUsers([]);
    setAttendance([]);
    setMobileNavOpen(false);
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center">
        <p className="font-serif text-lg text-[#0F1B2D]">Loading CampusLedger…</p>
      </div>
    );
  }

  if (!user) {
    return <LandingPage onAuthenticated={handleAuthenticated} />;
  }

  const navItems = navItemsForRole(user.role);
  const activeNavLabel = navItems.find((n) => n.id === section)?.label || 'Workspace';

  const handleSelectNav = (id: ActiveSection) => {
    setSection(id);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F1B2D] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[256px] shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen no-print">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-serif text-xl font-semibold tracking-tight text-[#0F1B2D] whitespace-nowrap">
            CampusLedger
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-[#0F1B2D] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F1B2D]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-[#FAFBFC]">
          <p className="text-xs text-slate-500">{roleLabel(user.role)}</p>
          <p className="text-sm font-semibold text-[#0F1B2D] truncate mt-0.5">{user.fullName}</p>
          <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">{user.id}</p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B2D]/50 lg:hidden no-print"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[268px] max-w-[85vw] h-full bg-white flex flex-col border-r border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-serif text-xl font-semibold text-[#0F1B2D]">CampusLedger</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="text-slate-500 hover:text-[#0F1B2D]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-left ${
                      active ? 'bg-[#0F1B2D] text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <p className="text-sm font-semibold text-[#0F1B2D] truncate">{user.fullName}</p>
              <p className="text-xs font-mono text-slate-500">
                {user.id} · {roleLabel(user.role)}
              </p>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#0F1B2D] border border-slate-300"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 text-slate-600 hover:text-[#0F1B2D]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-slate-500 truncate">
              <span>{roleLabel(user.role)}</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-medium text-[#0F1B2D]">{activeNavLabel}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {section === 'dashboard' && (
            <StudentPortal
              user={user}
              courses={courses}
              attendance={attendance}
              qrSessions={qrSessions}
              announcements={announcements}
              onRefresh={() => void loadWorkspaceData()}
              onUserUpdated={(updated) => setUser(updated)}
              onOpenLibrary={() => handleSelectNav('library')}
            />
          )}

          {section === 'scanner' && (
            <PresidentPortal
              user={user}
              users={users}
              courses={courses}
              attendance={attendance}
              announcements={announcements}
              onRefresh={() => void loadWorkspaceData()}
            />
          )}

          {section === 'ledger' && (
            <InstructorPortal
              user={user}
              users={users}
              courses={courses}
              attendance={attendance}
              submissions={submissions}
              qrSessions={qrSessions}
              announcements={announcements}
              onRefresh={() => void loadWorkspaceData()}
            />
          )}

          {section === 'credentials' && user.role === 'admin' && (
            <AdminDirectory
              currentUser={user}
              users={users}
              onRefresh={() => void loadWorkspaceData()}
            />
          )}

          {section === 'library' && (
            <BooksLibrary
              user={user}
              categories={categories}
              books={books}
              onRefresh={() => void loadWorkspaceData()}
              onUserUpdated={(updated) => setUser(updated)}
            />
          )}

          {section === 'pit' && <PitGuideView />}
        </main>
      </div>
    </div>
  );
}
