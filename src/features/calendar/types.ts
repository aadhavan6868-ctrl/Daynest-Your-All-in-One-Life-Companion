export type CalendarEventType = 'workout' | 'reading' | 'personal' | 'recovery';

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  type: CalendarEventType;
  time?: string; // e.g. "07:30" or "18:00"
  notes?: string;
  completed: boolean;
}

export interface CalendarState {
  events: CalendarEvent[];
}

export const CALENDAR_EVENT_META: Record<
  CalendarEventType,
  { label: string; bg: string; text: string; dot: string }
> = {
  workout: {
    label: 'Workout',
    bg: 'bg-[#EDF3EE]',
    text: 'text-[#3F5945]',
    dot: 'bg-[#7E9A84]',
  },
  reading: {
    label: 'Reading',
    bg: 'bg-[#F1EDF6]',
    text: 'text-[#554569]',
    dot: 'bg-[#B3A2C7]',
  },
  recovery: {
    label: 'Recovery',
    bg: 'bg-[#F8EDEC]',
    text: 'text-[#7A4642]',
    dot: 'bg-[#D8A5A1]',
  },
  personal: {
    label: 'Note',
    bg: 'bg-[#F7EFE6]',
    text: 'text-[#704E30]',
    dot: 'bg-[#D9B694]',
  },
};
