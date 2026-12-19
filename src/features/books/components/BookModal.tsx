import { useEffect, useState } from 'react';
import { Star, Trash2, X } from 'lucide-react';
import type { BookEntry, BookStatus } from '../types';
import { BOOK_GENRE_LIST, MANHWA_GENRE_LIST, BOOK_STATUS_META } from '../types';
import { getLocalDateKey } from '../../gym/utils/stats';

interface BookModalProps {
  isOpen: boolean;
  initialBook?: BookEntry | null;
  onClose: () => void;
  onSave: (
    data: Omit<BookEntry, 'id' | 'lastUpdated'>,
    existingId?: string
  ) => void;
  onDelete?: (id: string) => void;
}

export function BookModal({
  isOpen,
  initialBook,
  onClose,
  onSave,
  onDelete,
}: BookModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('');
  const [status, setStatus] = useState<BookStatus>('reading');
  const [currentPage, setCurrentPage] = useState('0');
  const [totalPages, setTotalPages] = useState('250');
  const [rating, setRating] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialBook) {
      setTitle(initialBook.title);
      setAuthor(initialBook.author);
      setGenre(initialBook.genre ?? '');
      setStatus(initialBook.status);
      setCurrentPage(String(initialBook.currentPage));
      setTotalPages(String(initialBook.totalPages));
      setRating(initialBook.rating ?? 0);
      setNotes(initialBook.notes ?? '');
    } else {
      setTitle('');
      setAuthor('');
      setGenre('Non-fiction');
      setStatus('reading');
      setCurrentPage('0');
      setTotalPages('250');
      setRating(0);
      setNotes('');
    }
    setError('');
  }, [isOpen, initialBook]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a book title.');
      return;
    }
    const safeTotal = Math.max(1, parseInt(totalPages, 10) || 1);
    const safeCurrent =
      status === 'finished'
        ? safeTotal
        : Math.max(0, Math.min(safeTotal, parseInt(currentPage, 10) || 0));

    onSave(
      {
        title: trimmedTitle,
        author: author.trim() || 'Unknown author',
        genre: genre.trim() || undefined,
        status,
        currentPage: safeCurrent,
        totalPages: safeTotal,
        rating: status === 'finished' && rating > 0 ? rating : undefined,
        notes: notes.trim() || undefined,
        startedAt:
          initialBook?.startedAt ??
          (status !== 'want-to-read' ? getLocalDateKey() : undefined),
        finishedAt:
          status === 'finished'
            ? initialBook?.finishedAt ?? getLocalDateKey()
            : undefined,
      },
      initialBook?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#44352E]/35 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] flex flex-col bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-[#EADBCE] animate-sheet-up">
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#DAC6B4] mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 sm:px-6 pt-4 pb-3 border-b border-[#EADBCE]/80">
          <h2 id="book-modal-title" className="text-xl font-semibold text-[#44352E]">
            {initialBook ? 'Edit Book' : 'Add Book'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#766359] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          <div>
            <label htmlFor="book-title" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Title <span className="text-[#B56E68]">*</span>
            </label>
            <input
              id="book-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Atomic Habits"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
            />
            {error && <p className="mt-1.5 text-xs text-[#8E4B46]">{error}</p>}
          </div>

          <div>
            <label htmlFor="book-author" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Author
            </label>
            <input
              id="book-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g., James Clear"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
            />
          </div>

          {/* Status */}
          <div>
            <span className="block text-xs font-medium text-[#5C4B42] mb-1.5">Shelf status</span>
            <div className="flex items-center p-1 rounded-xl bg-[#FAF5EE] border border-[#EADBCE]">
              {(['reading', 'want-to-read', 'finished'] as BookStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`flex-1 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap px-2 ${
                    status === s
                      ? 'bg-[#FFFDF9] text-[#44352E] border border-[#EADBCE]'
                      : 'text-[#766359] hover:text-[#44352E]'
                  }`}
                >
                  {BOOK_STATUS_META[s].label}
                </button>
              ))}
            </div>
          </div>

          {/* Genre tags */}
          <div>
            <span className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Genre <span className="text-[#948278] font-normal">(optional)</span>
            </span>
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-medium text-[#766359] mb-1.5">Books &amp; Manga</p>
                <div className="flex flex-wrap gap-1.5">
                  {BOOK_GENRE_LIST.map((g) => {
                    const selected = genre === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenre(selected ? '' : g)}
                        className={`min-h-[32px] px-2.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#F1EDF6] text-[#554569] border-[#B3A2C7]'
                            : 'bg-[#FAF5EE] text-[#766359] border-[#EADBCE] hover:bg-[#F3ECE2]'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[#766359] mb-1.5">Manhwa</p>
                <div className="flex flex-wrap gap-1.5">
                  {MANHWA_GENRE_LIST.map((g) => {
                    const selected = genre === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenre(selected ? '' : g)}
                        className={`min-h-[32px] px-2.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#F8EDEC] text-[#7A4642] border-[#D8A5A1]'
                            : 'bg-[#FAF5EE] text-[#766359] border-[#EADBCE] hover:bg-[#F3ECE2]'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Pages */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="book-current" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
                Current page
              </label>
              <input
                id="book-current"
                type="number"
                min="0"
                value={status === 'finished' ? totalPages : currentPage}
                disabled={status === 'finished'}
                onChange={(e) => setCurrentPage(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm tabular-nums text-[#44352E] disabled:opacity-60 focus:border-[#7E9A84] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="book-total" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
                Total pages
              </label>
              <input
                id="book-total"
                type="number"
                min="1"
                value={totalPages}
                onChange={(e) => setTotalPages(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm tabular-nums text-[#44352E] focus:border-[#7E9A84] focus:outline-none"
              />
            </div>
          </div>

          {/* Rating for finished books */}
          {status === 'finished' && (
            <div>
              <span className="block text-xs font-medium text-[#5C4B42] mb-1.5">Rating</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(rating === n ? 0 : n)}
                    aria-label={`Rate ${n} stars`}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[#FAF5EE] border border-[#EADBCE] flex items-center justify-center hover:bg-[#F3ECE2] cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        n <= rating
                          ? 'fill-[#D9B694] text-[#B58963]'
                          : 'text-[#CBB9AA]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="book-notes" className="block text-xs font-medium text-[#5C4B42] mb-1.5">
              Notes / favorite takeaway <span className="text-[#948278] font-normal">(optional)</span>
            </label>
            <textarea
              id="book-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write a short note or quote to remember..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none resize-none"
            />
          </div>

          <div className="pt-2 pb-1 flex items-center justify-between gap-3">
            {initialBook && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialBook.id);
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-[#8E4B46] bg-[#F8EDEC] hover:bg-[#F2DFDD] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium bg-[#FAF5EE] border border-[#EADBCE] text-[#5C4B42] hover:bg-[#F3ECE2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl text-sm font-medium bg-[#5C4B42] text-[#FFFDF9] hover:bg-[#44352E] cursor-pointer"
              >
                {initialBook ? 'Save Changes' : 'Add Book'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
