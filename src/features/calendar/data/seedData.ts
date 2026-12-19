import type { CalendarState } from '../types';
import { getLocalDateKey } from '../../gym/utils/stats';

function offsetDateKey(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getLocalDateKey(d);
}

export function createSeedCalendarState(): CalendarState {
  return {
    events: [
      {
        id: 'cal-1',
        date: offsetDateKey(0),
        title: 'Day 1: Upper & Forearms',
        type: 'workout',
        time: '18:00',
        notes: 'Focus on controlled eccentric during hammer curls.',
        completed: false,
      },
      {
        id: 'cal-2',
        date: offsetDateKey(0),
        title: 'Read 25 pages before bed',
        type: 'reading',
        time: '21:30',
        completed: false,
      },
      {
        id: 'cal-3',
        date: offsetDateKey(1),
        title: 'Shoulder & wrist mobility',
        type: 'recovery',
        time: '08:00',
        notes: '10 minutes gentle stretching.',
        completed: false,
      },
      {
        id: 'cal-4',
        date: offsetDateKey(2),
        title: 'Day 2: Chest & Arms',
        type: 'workout',
        time: '18:00',
        notes: 'Try +1 kg on incline dumbbell curl if reps feel crisp.',
        completed: false,
      },
      {
        id: 'cal-5',
        date: offsetDateKey(4),
        title: 'Day 3: Legs & Core',
        type: 'workout',
        time: '09:30',
        completed: false,
      },
    ],
  };
}
