import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Eye, EyeOff, KeyRound, QrCode, ClipboardCheck, ShieldCheck } from 'lucide-react';
import type { Book, BookCategoryMeta, UserAccount } from '../types';
import { apiRequest, setStoredToken } from '../lib/api';

interface LandingPageProps {
  onAuthenticated: (user: UserAccount, token: string) => void;
}

interface BootstrapStats {
  students: number;
  officers: number;
  instructors: number;
  books: number;
  categories: number;
  submissions: number;
}

const QUICK_REFERENCE_ACCOUNTS = [
  { role: 'Student', id: '20261234', pass: 'Stud@2026', note: 'Juan Carlos Reyes · QR Pass & Books' },
  { role: 'Dept. President', id: '20260001', pass: 'Pres@2026', note: 'Elena M. Navarro · QR Scanner & Monitor' },
  { role: 'Instructor', id: '20269001', pass: 'Prof@2026', note: 'Prof. Ricardo D. Santos · Input & Submit' },
  { role: 'Administrator', id: '20260000', pass: 'Admin@2026', note: 'Dr. Arturo B. Soriano · View All IDs & Passwords' },
];

export function LandingPage({ onAuthenticated }: LandingPageProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [idInput, setIdInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [regId, setRegId] = useState('');
  const [regName, setRegName] = useState('');
  const [regSection, setRegSection] = useState('BSIT 2-A');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showDemoRef, setShowDemoRef] = useState(false);

  const [categories, setCategories] = useState<BookCategoryMeta[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [stats, setStats] = useState<BootstrapStats>({
    students: 10,
    officers: 1,
    instructors: 2,
    books: 18,
    categories: 6,
    submissions: 2,
  });

  useEffect(() => {
    apiRequest<{ stats: BootstrapStats; categories: BookCategoryMeta[] }>('/api/bootstrap')
      .then((res) => {
        if (res?.stats) setStats(res.stats);
        if (res?.categories) setCategories(res.categories);
      })
      .catch(() => {});

    apiRequest<{ books: Book[]; categories: BookCategoryMeta[] }>('/api/books')
      .then((res) => {
        if (res?.books) setBooks(res.books);
        if (res?.categories) setCategories(res.categories);
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ id: idInput.trim(), password: passwordInput }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: UserAccount }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          id: regId.trim() || undefined,
          fullName: regName.trim(),
          yearSection: regSection.trim(),
          email: regEmail.trim() || undefined,
          password: regPassword,
        }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create student account.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillCredential = (id: string, pass: string) => {
    setAuthTab('login');
    setIdInput(id);
    setPasswordInput(pass);
    setError('');
    const el = document.getElementById('portal-signin');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F1B2D] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1240px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="font-serif text-xl font-semibold tracking-tight text-[#0F1B2D] whitespace-nowrap shrink-0"
          >
            CampusLedger
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#overview" className="hover:text-[#0F1B2D] transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#roles" className="hover:text-[#0F1B2D] transition-colors whitespace-nowrap shrink-0">
              Roles
            </a>
            <a href="#library" className="hover:text-[#0F1B2D] transition-colors whitespace-nowrap shrink-0">
              Library
            </a>
            <a href="#deployment" className="hover:text-[#0F1B2D] transition-colors whitespace-nowrap shrink-0">
              PIT Guide
            </a>
          </nav>

          <a
            href="#portal-signin"
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section id="overview" className="max-w-[1240px] mx-auto px-6 pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Left Institutional Narrative */}
            <div className="lg:col-span-7 flex flex-col justify-center py-4">
              <p className="text-xs font-medium text-slate-500 tracking-wide mb-4">
                Department of Information Technology · Academic Year 2026–2027 · IT213 PIT
              </p>
              <h1 className="font-serif text-[clamp(2.25rem,3.8vw,3.4rem)] font-semibold leading-[1.12] tracking-tight text-[#0F1B2D] max-w-2xl">
                Formal Attendance Monitoring &amp; Academic Library System
              </h1>
              <p className="mt-5 text-base leading-[1.7] text-slate-600 max-w-xl">
                A unified institutional portal where every student holds a verified{' '}
                <span className="font-mono text-[#0F1B2D]">2026</span>-series account and personal QR
                attendance pass, the Department President scans and logs attendance on arrival,
                instructors record and submit finalized sheets, and administrators oversee credentials
                and departmental book archives.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#portal-signin"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F1B2D] hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
                >
                  Access Portal
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#library"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#0F1B2D] bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Reference Books
                </a>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>ID Format: <span className="font-mono text-[#0F1B2D]">20261234</span></span>
                <span aria-hidden="true">·</span>
                <span>Student QR Pass &amp; Live Scanner</span>
                <span aria-hidden="true">·</span>
                <span>Docker &amp; VPS Deployment Ready</span>
              </div>
            </div>

            {/* Right Sign In / Student Registration Panel */}
            <div id="portal-signin" className="lg:col-span-5 flex flex-col">
              <div className="bg-white border border-slate-200 p-7 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                      <h2 className="font-serif text-xl font-semibold text-[#0F1B2D]">
                        {authTab === 'login' ? 'Portal Sign In' : 'Student Account Registration'}
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {authTab === 'login'
                          ? 'Use your 2026-series ID number and password.'
                          : 'Create a student account starting with 2026.'}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Auth Mode Selector */}
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 mt-5 mb-5">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('login');
                        setError('');
                      }}
                      className={`py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        authTab === 'login'
                          ? 'bg-white text-[#0F1B2D] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F1B2D]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('register');
                        setError('');
                      }}
                      className={`py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        authTab === 'register'
                          ? 'bg-white text-[#0F1B2D] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F1B2D]'
                      }`}
                    >
                      Register Student
                    </button>
                  </div>

                  {authTab === 'login' ? (
                    <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          University ID Number
                        </span>
                        <input
                          type="text"
                          required
                          autoComplete="username"
                          value={idInput}
                          onChange={(e) => setIdInput(e.target.value)}
                          placeholder="20261234"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1.5">
                          Password
                        </span>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F1B2D] cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </label>

                      {error && (
                        <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {submitting ? 'Verifying Credentials…' : 'Sign In to Portal'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={(e) => void handleRegister(e)} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-700 mb-1">
                            Student ID (Optional)
                          </span>
                          <input
                            type="text"
                            value={regId}
                            onChange={(e) => setRegId(e.target.value)}
                            placeholder="Auto (20261010)"
                            className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs font-medium text-slate-700 mb-1">
                            Year &amp; Section
                          </span>
                          <select
                            value={regSection}
                            onChange={(e) => setRegSection(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                          >
                            <option value="BSIT 2-A">BSIT 2-A</option>
                            <option value="BSIT 2-B">BSIT 2-B</option>
                            <option value="BSIT 2-C">BSIT 2-C</option>
                          </select>
                        </label>
                      </div>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1">Full Name</span>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="e.g., Gabriel Santos"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1">
                          Email Address (Optional)
                        </span>
                        <input
                          type="email"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="student@campusledger.edu"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                        />
                      </label>

                      <label className="block">
                        <span className="block text-xs font-medium text-slate-700 mb-1">Password</span>
                        <input
                          type="password"
                          required
                          minLength={4}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Minimum 4 characters"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 text-[#0F1B2D] focus:outline-none focus:border-[#1E3A8A]"
                        />
                      </label>

                      {error && (
                        <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {submitting ? 'Creating Account…' : 'Create Student Account'}
                      </button>
                    </form>
                  )}
                </div>

                {/* PIT Evaluator Reference Drawer Toggle */}
                <div className="mt-6 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowDemoRef((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-medium text-slate-600 hover:text-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5" />
                      {showDemoRef ? 'Hide' : 'Show'} PIT Demo Account Reference
                    </span>
                    <span>{showDemoRef ? '−' : '+'}</span>
                  </button>

                  {showDemoRef && (
                    <div className="mt-3 divide-y divide-slate-200 border border-slate-200 bg-[#F8FAFC]">
                      {QUICK_REFERENCE_ACCOUNTS.map((acct) => (
                        <button
                          key={acct.id}
                          type="button"
                          onClick={() => fillCredential(acct.id, acct.pass)}
                          className="w-full text-left px-3 py-2 hover:bg-white transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#0F1B2D]">{acct.role}</p>
                            <p className="text-[11px] text-slate-500 truncate">{acct.note}</p>
                          </div>
                          <span className="font-mono text-xs text-[#1E3A8A] tabular-nums whitespace-nowrap shrink-0">
                            {acct.id}
                          </span>
                        </button>
                      ))}
                      <p className="px-3 py-2 text-[11px] text-slate-500 leading-relaxed">
                        Sign in as Administrator (<span className="font-mono">20260000</span>) to view and manage every user ID and password.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column Institutional Summary Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5">
              <p className="text-xs text-slate-500">Registered Students</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-[#0F1B2D] tabular-nums">
                {stats.students}
              </p>
              <p className="mt-1 text-xs text-slate-500">2026-series accounts with QR passes</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">President &amp; Faculty</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-[#0F1B2D] tabular-nums">
                {stats.officers + stats.instructors}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats.officers} Dept. President · {stats.instructors} Instructors
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Library Volumes</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-[#0F1B2D] tabular-nums">
                {stats.books}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {stats.categories} academic categories
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Official Submissions</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-[#0F1B2D] tabular-nums">
                {stats.submissions}
              </p>
              <p className="mt-1 text-xs text-slate-500">Verified instructor attendance batches</p>
            </div>
          </div>
        </section>

        {/* Roles & Workflow Section */}
        <section id="roles" className="max-w-[1240px] mx-auto px-6 py-14 border-t border-slate-200">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-slate-500 mb-2">Role Architecture</p>
            <h2 className="font-serif text-3xl font-semibold text-[#0F1B2D]">
              Four structured portals for academic accountability
            </h2>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Each account authenticates with a unique 2026-series ID and receives focused tools aligned with classroom attendance governance.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <QrCode className="w-5 h-5 text-[#1E3A8A] mb-4 stroke-[1.75]" />
                <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">01. Student</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Personal attendance history, downloadable QR attendance pass for scanning, optional session check-in, and categorized book borrowing.
                </p>
              </div>
              <p className="mt-5 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500">
                Sample ID: 20261234
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <QrCode className="w-5 h-5 text-[#0F1B2D] mb-4 stroke-[1.75]" />
                <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">02. Dept. President</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Primary QR scanner and pass detector for room roll calls, live scan verification card, departmental attendance monitoring, and CSV export.
                </p>
              </div>
              <p className="mt-5 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500">
                Sample ID: 20260001
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <ClipboardCheck className="w-5 h-5 text-[#1E3A8A] mb-4 stroke-[1.75]" />
                <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">03. Instructor</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Main input and submission ledger to record attendance, verify president scans, post course notices, and open an optional QR session.
                </p>
              </div>
              <p className="mt-5 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500">
                Sample ID: 20269001
              </p>
            </div>

            <div className="bg-white border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <ShieldCheck className="w-5 h-5 text-[#0F1B2D] mb-4 stroke-[1.75]" />
                <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">04. Administrator</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Complete credential directory showing every user ID and password (maskable for recording), account provisioning, audit trail, and catalog control.
                </p>
              </div>
              <p className="mt-5 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500">
                Sample ID: 20260000
              </p>
            </div>
          </div>
        </section>

        {/* Books Library Preview Section */}
        <section id="library" className="max-w-[1240px] mx-auto px-6 py-14 border-t border-slate-200">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-500 mb-2">Departmental Collection</p>
              <h2 className="font-serif text-3xl font-semibold text-[#0F1B2D]">
                Reference books curated in every category
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Every student, officer, and instructor account includes access to our six-category IT library covering Docker, Linux servers, algorithms, databases, networking, and research ethics.
              </p>
            </div>
            <a
              href="#portal-signin"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              Sign in to borrow &amp; bookmark
            </a>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => {
              const catBooks = books.filter((b) => b.category === cat.id);
              return (
                <div key={cat.id} className="bg-white border border-slate-200 p-6 flex flex-col">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span
                      className="w-3 h-3 shrink-0"
                      style={{ backgroundColor: cat.spineColor }}
                      aria-hidden="true"
                    />
                    <span className="text-xs text-slate-500 font-mono tabular-nums ml-auto">
                      {catBooks.length} {catBooks.length === 1 ? 'Volume' : 'Volumes'}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#0F1B2D]">{cat.name}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{cat.description}</p>
                  <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-[#0F1B2D] flex-1">
                    {catBooks.slice(0, 3).map((b) => (
                      <li key={b.id} className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-medium">{b.title}</span>
                        <span className="text-slate-500 font-mono tabular-nums shrink-0">{b.year}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* PIT Deployment Overview */}
        <section id="deployment" className="max-w-[1240px] mx-auto px-6 py-14 border-t border-slate-200">
          <div className="bg-white border border-slate-200 p-8 md:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-slate-500 mb-2">IT213 Platform Technologies</p>
                <h2 className="font-serif text-2xl font-semibold text-[#0F1B2D]">
                  Built for GitHub, Docker, and Remote Server Deployment
                </h2>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  The repository includes a production <span className="font-mono text-[#0F1B2D]">Dockerfile</span>,{' '}
                  <span className="font-mono text-[#0F1B2D]">.dockerignore</span>, and step-by-step{' '}
                  <span className="font-mono text-[#0F1B2D]">README.md</span> aligned with the five implementation phases in the IT213 Performance Individual Task guide.
                </p>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
                {[
                  { num: '01', title: 'Application Preparation', desc: 'Full-stack React + Express app listening on configurable port 3000 with JSON persistence.' },
                  { num: '02', title: 'GitHub Repository', desc: 'Clean project structure with README.md, .gitignore, and zero committed secrets.' },
                  { num: '03', title: 'Docker Containerization', desc: 'Multi-stage Node.js Dockerfile bundling the frontend and Express server.' },
                  { num: '04', title: 'Remote Linux Server', desc: 'Clone on VPS, build image, map container port (-p 8080:3000), and allow via UFW.' },
                ].map((step) => (
                  <div key={step.num} className="pt-3 border-t border-slate-200">
                    <p className="font-mono text-xs text-slate-500 tabular-nums">{step.num}</p>
                    <p className="font-semibold text-[#0F1B2D] mt-1">{step.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1240px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-serif text-sm text-[#0F1B2D]">CampusLedger</p>
          <p>Department of Information Technology · IT213 Attendance Monitoring System · 2026</p>
        </div>
      </footer>
    </div>
  );
}
