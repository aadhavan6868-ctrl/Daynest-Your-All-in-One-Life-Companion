export interface DailyHabit {
  id: string;
  name: string;
  category: string;
  target: string;
  completedDates: string[]; // YYYY-MM-DD local keys
  linkedSource?: 'gym-workout' | 'reading';
}

export interface HabitsState {
  habits: DailyHabit[];
}
