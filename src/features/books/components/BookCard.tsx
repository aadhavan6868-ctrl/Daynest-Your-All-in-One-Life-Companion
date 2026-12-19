import { useEffect, useState } from 'react';
import { Check, Minus, Pencil, Plus, Star } from 'lucide-react';
import type { BookEntry } from '../types';
import { BOOK_STATUS_META } from '../types';

interface BookCardProps {
  book: BookEntry;
  onEdit: (book: BookEntry) => void;
  onUpdatePage: (bookId: string, nextPage: number) => void;
  onMarkFinished: (bookId: string) => void;
}

export function BookCard({
  book,
  onEdit,
  onUpdatePage,
  onMarkFinished,
}: BookCardProps) {
  const [editingPage, setEditingPage] = useState(false);
  const [draftPage, setDraftPage] = useState(String(book.currentPage));

  useEffect(() => {
    if (!editingPage) {
      setDraftPage(String(book.currentPage));
    }
  }, [book.currentPage, editingPage]);

  const statusMeta = BOOK_STATUS_META[book.status];
  const progressPct =
    book.totalPages > 0
      ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100))
      : 0;

  const commitPage = () => {
    setEditingPage(false);
    const parsed = parseInt(draftPage, 10);
    if (Number.isFinite(parsed)) {
      const clamped = Math.max(0, Math.min(book.totalPages, parsed));
      if (clamped !== book.currentPage) onUpdatePage(book.id, clamped);
    } else {
      setDraftPage(String(book.currentPage));
    }
  };

  return (
    <article className="rounded-2xl bg-[#FFFDF9] border border-[#EADBCE] hover:border-[#DAC6B4] p-4 sm:p-5 transition-colors flex flex-col">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${statusMeta.bg} ${statusMeta.text}`}
            >
              {statusMeta.label}
            </span>
            {book.genre && (
              <span className="text-xs text-[#766359]">{book.genre}</span>
            )}
          </div>

          <h3 className="text-base font-semibold text-[#44352E] leading-snug">
            {book.title}
          </h3>
          <p className="text-xs text-[#766359] mt-0.5">{book.author}</p>
        </div>

        <button
          type="button"
          onClick={() => onEdit(book)}
          aria-label={`Edit ${book.title}`}
          className="min-h-[38px] min-w-[38px] -mr-1 -mt-1 rounded-xl flex items-center justify-center text-[#8D7C72] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors shrink-0 cursor-pointer"
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>

      {/* Optional rating on finished books */}
      {book.status === 'finished' && book.rating ? (
        <div className="mt-2.5 flex items-center gap-1" aria-label={`Rated ${book.rating} out of 5`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`w-3.5 h-3.5 ${
                n <= (book.rating ?? 0)
                  ? 'fill-[#D9B694] text-[#B58963]'
                  : 'text-[#EADBCE]'
              }`}
            />
          ))}
          {book.finishedAt && (
            <span className="ml-1.5 text-[11px] text-[#766359]">
              Finished {book.finishedAt}
            </span>
          )}
        </div>
      ) : null}

      {book.notes && (
        <p className="mt-2.5 text-xs leading-relaxed text-[#766359] line-clamp-2">
          {book.notes}
        </p>
      )}

      {/* Progress & inline page controls */}
      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between text-xs text-[#766359] mb-1.5 tabular-nums">
          <span>
            {book.currentPage} / {book.totalPages} pages
          </span>
          <span className="font-medium text-[#5C4B42]">{progressPct}%</span>
        </div>

        <div className="h-2 w-full rounded-full bg-[#EFE6DA] overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-250 ${statusMeta.bar}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {book.status !== 'finished' && (
          <div className="mt-3.5 pt-3 border-t border-[#EADBCE]/80 flex flex-wrap items-center justify-between gap-2">
            {/* Inline page stepper */}
            <div className="inline-flex items-center rounded-xl bg-[#FAF5EE] border border-[#EADBCE] p-0.5">
              <button
                type="button"
                onClick={() => onUpdatePage(book.id, Math.max(0, book.currentPage - 5))}
                aria-label="Subtract 5 pages"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#5C4B42] hover:bg-[#EAE0D3] transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              {editingPage ? (
                <input
                  type="number"
                  min="0"
                  max={book.totalPages}
                  autoFocus
                  value={draftPage}
                  onChange={(e) => setDraftPage(e.target.value)}
                  onBlur={commitPage}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitPage();
                    if (e.key === 'Escape') {
                      setDraftPage(String(book.currentPage));
                      setEditingPage(false);
                    }
                  }}
                  aria-label="Current page"
                  className="w-16 text-center text-xs font-semibold tabular-nums bg-[#FFFDF9] border border-[#B3A2C7] rounded-lg py-1 text-[#44352E] focus:outline-none mx-1"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingPage(true)}
                  className="min-h-[36px] px-2.5 text-xs font-semibold tabular-nums text-[#44352E] hover:bg-[#EAE0D3]/60 rounded-lg transition-colors cursor-pointer"
                >
                  p. {book.currentPage}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onUpdatePage(book.id, Math.min(book.totalPages, book.currentPage + 5))
                }
                aria-label="Add 5 pages"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#5C4B42] hover:bg-[#EAE0D3] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdatePage(book.id, Math.min(book.totalPages, book.currentPage + 10))
                }
                className="min-h-[36px] px-3 rounded-xl bg-[#F1EDF6] text-[#554569] text-xs font-medium hover:bg-[#E5DDF0] transition-colors tabular-nums cursor-pointer"
              >
                +10 pg
              </button>
              <button
                type="button"
                onClick={() => onMarkFinished(book.id)}
                className="min-h-[36px] px-3 rounded-xl bg-[#EDF3EE] text-[#3F5945] text-xs font-medium hover:bg-[#DDE9DF] transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Finish</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
