import { useMemo, useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import type { BookEntry, BookStatus, BooksState } from '../types';
import { BOOK_STATUS_META } from '../types';
import { BookCard } from '../components/BookCard';
import { BookModal } from '../components/BookModal';
import { getLocalDateKey } from '../../gym/utils/stats';

interface BooksScreenProps {
  state: BooksState;
  onSaveBook: (data: Omit<BookEntry, 'id' | 'lastUpdated'>, existingId?: string) => void;
  onDeleteBook: (bookId: string) => void;
  onUpdatePage: (bookId: string, nextPage: number) => void;
  onMarkFinished: (bookId: string) => void;
  onUpdateDailyGoal: (goal: number) => void;
}

type FilterOption = 'all' | BookStatus;

export function BooksScreen({
  state,
  onSaveBook,
  onDeleteBook,
  onUpdatePage,
  onMarkFinished,
  onUpdateDailyGoal,
}: BooksScreenProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookEntry | null>(null);

  const todayKey = getLocalDateKey();

  const stats = useMemo(() => {
    const reading = state.books.filter((b) => b.status === 'reading').length;
    const finished = state.books.filter((b) => b.status === 'finished').length;
    const wantToRead = state.books.filter((b) => b.status === 'want-to-read').length;
    const pagesToday = state.sessions
      .filter((s) => s.date === todayKey)
      .reduce((sum, s) => sum + s.pagesRead, 0);
    const totalPagesLogged = state.sessions.reduce((sum, s) => sum + s.pagesRead, 0);
    return { reading, finished, wantToRead, pagesToday, totalPagesLogged };
  }, [state.books, state.sessions, todayKey]);

  const filteredBooks = useMemo(() => {
    const list =
      filter === 'all' ? state.books : state.books.filter((b) => b.status === filter);
    return [...list].sort((a, b) => {
      const order: Record<BookStatus, number> = {
        reading: 0,
        'want-to-read': 1,
        finished: 2,
      };
      return order[a.status] - order[b.status] || b.lastUpdated.localeCompare(a.lastUpdated);
    });
  }, [state.books, filter]);

  const goalPct = Math.min(100, Math.round((stats.pagesToday / Math.max(1, state.dailyPageGoal)) * 100));

  const openAdd = () => {
    setEditingBook(null);
    setModalOpen(true);
  };

  const openEdit = (book: BookEntry) => {
    setEditingBook(book);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Card */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#EADBCE] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#44352E] leading-tight">
              Books &amp; Reading
            </h1>
            <p className="mt-1 text-sm text-[#766359] tabular-nums">
              {stats.reading} reading · {stats.finished} finished · {stats.wantToRead} queued
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE] px-4 py-3.5 sm:min-w-[280px]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#766359]">Today’s reading goal</div>
                <div className="mt-1 text-lg font-semibold tabular-nums text-[#44352E]">
                  {stats.pagesToday}{' '}
                  <span className="text-xs font-normal text-[#766359]">
                    / {state.dailyPageGoal} pages
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next =
                    state.dailyPageGoal === 20
                      ? 25
                      : state.dailyPageGoal === 25
                        ? 40
                        : state.dailyPageGoal === 40
                          ? 15
                          : 20;
                  onUpdateDailyGoal(next);
                }}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#FFFDF9] border border-[#EADBCE] text-[11px] font-medium text-[#5C4B42] hover:bg-[#F3ECE2] cursor-pointer whitespace-nowrap"
                title="Cycle daily page target"
              >
                Goal: {state.dailyPageGoal}p
              </button>
            </div>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#EAE0D3] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#B3A2C7] transition-[width] duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Filter pills + Add Book */}
        <div className="mt-4 pt-4 border-t border-[#EADBCE]/80 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {([
              { id: 'all', label: `All (${state.books.length})` },
              { id: 'reading', label: `${BOOK_STATUS_META.reading.label} (${stats.reading})` },
              { id: 'want-to-read', label: `${BOOK_STATUS_META['want-to-read'].label} (${stats.wantToRead})` },
              { id: 'finished', label: `${BOOK_STATUS_META.finished.label} (${stats.finished})` },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  filter === opt.id
                    ? 'bg-[#5C4B42] text-[#FFFDF9] border-[#5C4B42]'
                    : 'bg-[#FAF5EE] text-[#5C4B42] border-[#EADBCE] hover:bg-[#F3ECE2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="min-h-[38px] px-4 rounded-xl bg-[#5C4B42] text-[#FFFDF9] text-xs font-semibold hover:bg-[#44352E] transition-colors inline-flex items-center gap-1.5 ml-auto cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book</span>
          </button>
        </div>
      </section>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFDF9] border border-dashed border-[#DAC6B4] p-10 text-center">
          <BookOpen className="w-6 h-6 text-[#948278] mx-auto mb-2" />
          <p className="text-base font-medium text-[#44352E]">No books on this shelf yet</p>
          <p className="mt-1 text-sm text-[#766359]">
            Add a book to track your reading progress, page logs, and favorite takeaways.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 min-h-[44px] px-5 rounded-full bg-[#5C4B42] text-[#FFFDF9] text-sm font-medium hover:bg-[#44352E] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onEdit={openEdit}
              onUpdatePage={onUpdatePage}
              onMarkFinished={onMarkFinished}
            />
          ))}
        </div>
      )}

      {/* Floating + button matching Gym tab */}
      <button
        type="button"
        onClick={openAdd}
        aria-label="Add new book"
        className="fixed right-5 bottom-22 sm:right-8 sm:bottom-24 z-30 w-13 h-13 rounded-full bg-[#5C4B42] text-[#FFFDF9] shadow-[0_6px_20px_rgba(68,53,46,0.22)] hover:bg-[#44352E] active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>

      <BookModal
        isOpen={modalOpen}
        initialBook={editingBook}
        onClose={() => setModalOpen(false)}
        onSave={onSaveBook}
        onDelete={onDeleteBook}
      />
    </div>
  );
}
