export type BookStatus = 'reading' | 'want-to-read' | 'finished';

export interface BookEntry {
  id: string;
  title: string;
  author: string;
  genre?: string;
  status: BookStatus;
  currentPage: number;
  totalPages: number;
  rating?: number; // 1..5
  notes?: string;
  startedAt?: string; // YYYY-MM-DD
  finishedAt?: string; // YYYY-MM-DD
  lastUpdated: string;
}

export interface ReadingSessionLog {
  id: string;
  bookId: string;
  bookTitle: string;
  date: string; // YYYY-MM-DD
  pagesRead: number;
}

export interface BooksState {
  books: BookEntry[];
  sessions: ReadingSessionLog[];
  dailyPageGoal: number;
}

export const BOOK_STATUS_META: Record<
  BookStatus,
  { label: string; bg: string; text: string; bar: string }
> = {
  reading: {
    label: 'Reading',
    bg: 'bg-[#F1EDF6]',
    text: 'text-[#554569]',
    bar: 'bg-[#B3A2C7]',
  },
  'want-to-read': {
    label: 'Want to Read',
    bg: 'bg-[#F7EFE6]',
    text: 'text-[#704E30]',
    bar: 'bg-[#D9B694]',
  },
  finished: {
    label: 'Finished',
    bg: 'bg-[#EDF3EE]',
    text: 'text-[#3F5945]',
    bar: 'bg-[#7E9A84]',
  },
};

export const BOOK_GENRE_LIST = [
  'Non-fiction',
  'Fiction',
  'Fantasy',
  'Sci-Fi',
  'Mystery',
  'Thriller',
  'Romance',
  'Horror',
  'Science',
  'Biography',
  'Memoir',
  'Philosophy',
  'Self-growth',
  'Psychology',
  'History',
  'Business',
  'Poetry',
  'Manga',
];

export const MANHWA_GENRE_LIST = [
  'Manhwa',
  'Action',
  'Murim',
  'Regression',
  'Isekai',
  'Dungeon / Gate',
  'System / Hunter',
  'Martial Arts',
  'Reincarnation',
  'Otome / Villainess',
  'Slice of Life',
  'School / Drama',
  'Supernatural',
  'Sports',
  'Historical',
];

export const BOOK_GENRES = [...BOOK_GENRE_LIST, ...MANHWA_GENRE_LIST];
