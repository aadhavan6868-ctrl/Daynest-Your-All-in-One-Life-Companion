import type { BooksState } from '../types';
import { getLocalDateKey } from '../../gym/utils/stats';

function daysAgoKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateKey(d);
}

export function createSeedBooksState(): BooksState {
  const now = new Date().toISOString();
  return {
    dailyPageGoal: 25,
    books: [
      {
        id: 'book-atomic-habits',
        title: 'Atomic Habits',
        author: 'James Clear',
        genre: 'Self-growth',
        status: 'reading',
        currentPage: 168,
        totalPages: 320,
        notes: 'Small repeatable cues beat bursts of motivation. Pair lifting days with a simple cue.',
        startedAt: daysAgoKey(12),
        lastUpdated: now,
      },
      {
        id: 'book-deep-work',
        title: 'Deep Work',
        author: 'Cal Newport',
        genre: 'Non-fiction',
        status: 'finished',
        currentPage: 296,
        totalPages: 296,
        rating: 5,
        notes: 'Scheduled distraction-free blocks work just like strength sessions.',
        startedAt: daysAgoKey(45),
        finishedAt: daysAgoKey(18),
        lastUpdated: now,
      },
      {
        id: 'book-meditations',
        title: 'Meditations',
        author: 'Marcus Aurelius',
        genre: 'Philosophy',
        status: 'want-to-read',
        currentPage: 0,
        totalPages: 254,
        notes: 'Recommended for quiet evening reading.',
        lastUpdated: now,
      },
      {
        id: 'book-outlive',
        title: 'Outlive',
        author: 'Peter Attia',
        genre: 'Science',
        status: 'reading',
        currentPage: 74,
        totalPages: 496,
        notes: 'Great chapter on grip strength, stability, and long-term training consistency.',
        startedAt: daysAgoKey(7),
        lastUpdated: now,
      },
    ],
    sessions: [
      { id: 'rs-1', bookId: 'book-deep-work', bookTitle: 'Deep Work', date: daysAgoKey(20), pagesRead: 34 },
      { id: 'rs-2', bookId: 'book-deep-work', bookTitle: 'Deep Work', date: daysAgoKey(18), pagesRead: 28 },
      { id: 'rs-3', bookId: 'book-atomic-habits', bookTitle: 'Atomic Habits', date: daysAgoKey(9), pagesRead: 26 },
      { id: 'rs-4', bookId: 'book-atomic-habits', bookTitle: 'Atomic Habits', date: daysAgoKey(6), pagesRead: 32 },
      { id: 'rs-5', bookId: 'book-outlive', bookTitle: 'Outlive', date: daysAgoKey(4), pagesRead: 24 },
      { id: 'rs-6', bookId: 'book-atomic-habits', bookTitle: 'Atomic Habits', date: daysAgoKey(2), pagesRead: 30 },
      { id: 'rs-7', bookId: 'book-outlive', bookTitle: 'Outlive', date: daysAgoKey(1), pagesRead: 28 },
    ],
  };
}
