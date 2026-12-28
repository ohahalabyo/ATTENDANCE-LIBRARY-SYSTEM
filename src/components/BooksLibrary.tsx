import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Plus, Search, Trash2, X, Check } from 'lucide-react';
import type { Book, BookCategoryMeta, UserAccount } from '../types';
import { apiRequest } from '../lib/api';

interface BooksLibraryProps {
  user: UserAccount;
  categories: BookCategoryMeta[];
  books: Book[];
  onRefresh: () => void;
  onUserUpdated: (user: UserAccount) => void;
}

export function BooksLibrary({
  user,
  categories,
  books,
  onRefresh,
  onUserUpdated,
}: BooksLibraryProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shelfFilter, setShelfFilter] = useState<'all' | 'borrowed' | 'saved'>('all');
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add Book Form
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState(categories[0]?.id || 'platform-devops');
  const [newEdition, setNewEdition] = useState('1st Edition');
  const [newYear, setNewYear] = useState('2026');
  const [newIsbn, setNewIsbn] = useState('');
  const [newAvailability, setNewAvailability] = useState<'Available' | 'Digital Copy' | 'Reference Only'>('Available');
  const [newSynopsis, setNewSynopsis] = useState('');
  const [adding, setAdding] = useState(false);

  const canManageBooks = user.role === 'admin' || user.role === 'instructor';

  const categoryMap = useMemo(() => {
    const map: Record<string, BookCategoryMeta> = {};
    categories.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [categories]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedCategory !== 'all' && b.category !== selectedCategory) return false;
      if (shelfFilter === 'borrowed' && !user.borrowedBookIds.includes(b.id)) return false;
      if (shelfFilter === 'saved' && !user.bookmarkedBookIds.includes(b.id)) return false;
      if (q) {
        const hay = `${b.title} ${b.author} ${b.callNumber} ${b.isbn} ${b.courseRelevance}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [books, selectedCategory, shelfFilter, searchQuery, user.borrowedBookIds, user.bookmarkedBookIds]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setActionMessage({ type, text });
    window.setTimeout(() => setActionMessage(null), 4000);
  };

  const handleBorrowToggle = async (book: Book) => {
    setBusyId(book.id);
    const isBorrowed = user.borrowedBookIds.includes(book.id);
    try {
      const res = await apiRequest<{ book: Book; user: UserAccount }>(
        `/api/books/${book.id}/${isBorrowed ? 'return' : 'borrow'}`,
        { method: 'POST' }
      );
      onUserUpdated(res.user);
      onRefresh();
      if (activeBook?.id === book.id) setActiveBook(res.book);
      showNotice(
        'ok',
        isBorrowed ? `Returned "${book.title}".` : `Checked out "${book.title}" to your account.`
      );
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Unable to update book loan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBookmarkToggle = async (book: Book) => {
    setBusyId(book.id);
    try {
      const res = await apiRequest<{ user: UserAccount }>(`/api/books/${book.id}/bookmark`, {
        method: 'POST',
      });
      onUserUpdated(res.user);
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Unable to update bookmark.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddBook = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAdding(true);
    try {
      await apiRequest('/api/books', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          author: newAuthor,
          category: newCategory,
          edition: newEdition,
          year: Number(newYear) || 2026,
          isbn: newIsbn,
          availability: newAvailability,
          synopsis: newSynopsis,
        }),
      });
      setNewTitle('');
      setNewAuthor('');
      setNewIsbn('');
      setNewSynopsis('');
      setShowAddForm(false);
      onRefresh();
      showNotice('ok', 'Added new book to the departmental catalog.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Unable to add book.');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteBook = async (book: Book) => {
    try {
      await apiRequest(`/api/books/${book.id}`, { method: 'DELETE' });
      if (activeBook?.id === book.id) setActiveBook(null);
      onRefresh();
      showNotice('ok', `Removed "${book.title}" from the catalog.`);
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Unable to delete book.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">Departmental Reference Archive</p>
          <h1 className="font-serif text-3xl font-semibold text-[#0F1B2D] mt-1">
            Academic Books Library
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            {books.length} curated volumes across {categories.length} IT categories ·{' '}
            {user.borrowedBookIds.length} borrowed · {user.bookmarkedBookIds.length} saved to your reading list
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canManageBooks && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Book Volume
            </button>
          )}
        </div>
      </div>

      {actionMessage && (
        <div
          className={`px-4 py-3 border text-sm flex items-center gap-2 ${
            actionMessage.type === 'ok'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Optional Add Book Drawer for Instructor/Admin */}
      {showAddForm && canManageBooks && (
        <form onSubmit={(e) => void handleAddBook(e)} className="bg-white border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="font-serif text-lg font-semibold text-[#0F1B2D]">Register New Library Volume</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-[#0F1B2D] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Title</span>
              <input
                required
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Author(s)</span>
              <input
                required
                type="text"
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Category</span>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Edition</span>
              <input
                type="text"
                value={newEdition}
                onChange={(e) => setNewEdition(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Publication Year</span>
              <input
                type="number"
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">Availability</span>
              <select
                value={newAvailability}
                onChange={(e) => setNewAvailability(e.target.value as 'Available' | 'Digital Copy' | 'Reference Only')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="Available">Available</option>
                <option value="Digital Copy">Digital Copy</option>
                <option value="Reference Only">Reference Only</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-600 mb-1">ISBN</span>
              <input
                type="text"
                value={newIsbn}
                onChange={(e) => setNewIsbn(e.target.value)}
                placeholder="978-..."
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
            <label className="block md:col-span-2">
              <span className="block text-xs font-medium text-slate-600 mb-1">Synopsis</span>
              <input
                type="text"
                value={newSynopsis}
                onChange={(e) => setNewSynopsis(e.target.value)}
                placeholder="Brief academic overview of this textbook or reference..."
                className="w-full px-3 py-2 text-sm border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0F1B2D] hover:bg-[#1E293B] cursor-pointer"
            >
              {adding ? 'Saving…' : 'Save Volume'}
            </button>
          </div>
        </form>
      )}

      {/* Search + Shelf Filter Bar */}
      <div className="flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, author, ISBN, or call number…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 self-start">
          {([
            { id: 'all', label: 'All Volumes' },
            { id: 'borrowed', label: `Borrowed (${user.borrowedBookIds.length})` },
            { id: 'saved', label: `Reading List (${user.bookmarkedBookIds.length})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setShelfFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                shelfFilter === tab.id ? 'bg-white text-[#0F1B2D]' : 'text-slate-600 hover:text-[#0F1B2D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#0F1B2D] text-white border-[#0F1B2D]'
              : 'bg-white text-slate-600 border-slate-300 hover:text-[#0F1B2D]'
          }`}
        >
          All Categories ({books.length})
        </button>
        {categories.map((cat) => {
          const count = books.filter((b) => b.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-white text-slate-600 border-slate-300 hover:text-[#0F1B2D]'
              }`}
            >
              {cat.shortLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="bg-white border border-slate-200 p-10 text-center">
          <p className="font-serif text-lg text-[#0F1B2D]">No matching books found</p>
          <p className="text-sm text-slate-500 mt-1">
            Adjust your category filter or search query to explore other departmental references.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setShelfFilter('all');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredBooks.map((book) => {
            const cat = categoryMap[book.category];
            const isBorrowed = user.borrowedBookIds.includes(book.id);
            const isSaved = user.bookmarkedBookIds.includes(book.id);
            const availableCopies = Math.max(0, book.copiesTotal - book.copiesBorrowed);

            return (
              <article
                key={book.id}
                className="bg-white border border-slate-200 flex flex-col justify-between transition-colors hover:border-slate-300"
              >
                {/* Clothbound Institutional Book Cover Header */}
                <div className="p-5 flex gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveBook(book)}
                    className="w-[82px] h-[116px] shrink-0 p-2.5 flex flex-col justify-between text-left cursor-pointer transition-transform hover:-translate-y-0.5"
                    style={{ backgroundColor: cat?.spineColor || '#0F1B2D' }}
                    aria-label={`Inspect ${book.title}`}
                  >
                    <span
                      className="text-[9px] font-mono tracking-wider uppercase opacity-80 block truncate"
                      style={{ color: cat?.accentColor || '#E2E8F0' }}
                    >
                      {book.year}
                    </span>
                    <div>
                      <div
                        className="h-px w-6 mb-1.5 opacity-60"
                        style={{ backgroundColor: cat?.accentColor || '#E2E8F0' }}
                      />
                      <p className="font-serif text-[10px] leading-[1.25] font-semibold text-white line-clamp-3">
                        {book.title}
                      </p>
                    </div>
                  </button>

                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {cat?.shortLabel || book.category} · {book.callNumber}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveBook(book)}
                        className="text-left font-serif text-base font-semibold text-[#0F1B2D] leading-snug mt-1 hover:text-[#1E3A8A] transition-colors line-clamp-2 cursor-pointer"
                      >
                        {book.title}
                      </button>
                      <p className="text-xs text-slate-600 mt-1 truncate">{book.author}</p>
                    </div>

                    <p className="text-xs text-slate-500 mt-3">
                      {book.edition} · {book.pages} pp ·{' '}
                      <span
                        className={
                          book.availability === 'Reference Only'
                            ? 'text-[#92400E] font-medium'
                            : availableCopies > 0
                            ? 'text-[#166534] font-medium'
                            : 'text-[#991B1B] font-medium'
                        }
                      >
                        {book.availability === 'Reference Only'
                          ? 'Reference Only'
                          : isBorrowed
                          ? 'Checked Out'
                          : `${availableCopies}/${book.copiesTotal} Available`}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-[#FAFBFC]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveBook(book)}
                      className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View Details
                    </button>
                    {book.availability !== 'Reference Only' && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <button
                          type="button"
                          disabled={busyId === book.id || (!isBorrowed && availableCopies === 0)}
                          onClick={() => void handleBorrowToggle(book)}
                          className="text-xs font-medium text-[#0F1B2D] hover:text-[#1E3A8A] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isBorrowed ? 'Return' : 'Borrow'}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === book.id}
                      onClick={() => void handleBookmarkToggle(book)}
                      aria-label={isSaved ? 'Remove bookmark' : 'Save to reading list'}
                      className="p-1 text-slate-500 hover:text-[#1E3A8A] transition-colors cursor-pointer"
                    >
                      {isSaved ? (
                        <BookmarkCheck className="w-4 h-4 text-[#1E3A8A]" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                    {canManageBooks && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteBook(book)}
                        aria-label={`Delete ${book.title}`}
                        className="p-1 text-slate-400 hover:text-[#991B1B] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Book Accession Detail Modal */}
      {activeBook && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B2D]/50 flex items-center justify-center p-4"
          onClick={() => setActiveBook(null)}
        >
          <div
            className="bg-white border border-slate-200 max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 md:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">
                  {categoryMap[activeBook.category]?.name} · {activeBook.callNumber}
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#0F1B2D] mt-1">
                  {activeBook.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {activeBook.author} · {activeBook.edition} ({activeBook.year})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveBook(null)}
                className="p-1 text-slate-400 hover:text-[#0F1B2D] cursor-pointer"
                aria-label="Close detail view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-5 space-y-5 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Synopsis</h3>
                <p className="text-slate-700 leading-relaxed">{activeBook.synopsis}</p>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 text-xs">
                <div>
                  <dt className="text-slate-500">ISBN</dt>
                  <dd className="font-mono text-[#0F1B2D] mt-0.5 tabular-nums">{activeBook.isbn}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Length</dt>
                  <dd className="font-mono text-[#0F1B2D] mt-0.5 tabular-nums">{activeBook.pages} pages</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Status</dt>
                  <dd className="text-[#0F1B2D] font-medium mt-0.5">{activeBook.availability}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Copies</dt>
                  <dd className="font-mono text-[#0F1B2D] mt-0.5 tabular-nums">
                    {activeBook.copiesTotal - activeBook.copiesBorrowed} / {activeBook.copiesTotal} free
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Course Relevance</h3>
                <p className="text-slate-700">{activeBook.courseRelevance}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Selected Chapters</h3>
                <ul className="space-y-1.5 text-slate-700">
                  {activeBook.chapters.map((ch) => (
                    <li key={ch} className="pb-1.5 border-b border-slate-100 last:border-b-0">
                      {ch}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Key Study Takeaways</h3>
                <ul className="list-disc pl-5 space-y-1 text-slate-700">
                  {activeBook.keyTakeaways.map((kt) => (
                    <li key={kt}>{kt}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void handleBookmarkToggle(activeBook)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#0F1B2D] border border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                {user.bookmarkedBookIds.includes(activeBook.id) ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 text-[#1E3A8A]" />
                    Saved in Reading List
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    Save to Reading List
                  </>
                )}
              </button>

              {activeBook.availability !== 'Reference Only' && (
                <button
                  type="button"
                  disabled={busyId === activeBook.id}
                  onClick={() => void handleBorrowToggle(activeBook)}
                  className="px-5 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] cursor-pointer"
                >
                  {user.borrowedBookIds.includes(activeBook.id)
                    ? 'Return Volume'
                    : 'Borrow Volume'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
