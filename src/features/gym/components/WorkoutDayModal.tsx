import { useEffect, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type { WorkoutDay } from '../types';

interface WorkoutDayModalProps {
  isOpen: boolean;
  mode: 'add' | 'manage';
  days: WorkoutDay[];
  onClose: () => void;
  onAddDay: (name: string) => void;
  onRenameDay: (id: string, name: string) => void;
  onDeleteDay: (id: string) => void;
}

export function WorkoutDayModal({
  isOpen,
  mode,
  days,
  onClose,
  onAddDay,
  onRenameDay,
  onDeleteDay,
}: WorkoutDayModalProps) {
  const [newDayName, setNewDayName] = useState('');
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const map: Record<string, string> = {};
    days.forEach((d) => {
      map[d.id] = d.name;
    });
    setDraftNames(map);
    setNewDayName('');
    setSavedId(null);
  }, [isOpen, days]);

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDayName.trim();
    if (!trimmed) return;
    onAddDay(trimmed);
    setNewDayName('');
    if (mode === 'add') onClose();
  };

  const handleRename = (id: string) => {
    const trimmed = (draftNames[id] ?? '').trim();
    if (!trimmed) return;
    onRenameDay(id, trimmed);
    setSavedId(id);
    window.setTimeout(() => setSavedId((curr) => (curr === id ? null : curr)), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#44352E]/35 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[85vh] flex flex-col bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-[#EADBCE] animate-sheet-up">
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#DAC6B4] mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 sm:px-6 pt-4 pb-3 border-b border-[#EADBCE]/80">
          <h2 id="day-modal-title" className="text-xl font-semibold text-[#44352E]">
            {mode === 'add' ? 'New Workout Day' : 'Manage Workout Split'}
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

        <div className="overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
          <form onSubmit={handleAdd} className="space-y-2">
            <label htmlFor="new-day-name" className="block text-xs font-medium text-[#5C4B42]">
              {mode === 'add' ? 'Split day name' : 'Add another workout day'}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="new-day-name"
                type="text"
                autoFocus={mode === 'add'}
                value={newDayName}
                onChange={(e) => setNewDayName(e.target.value)}
                placeholder="e.g., Day 4: Back & Mobility"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#FAF5EE] border border-[#EADBCE] text-sm text-[#44352E] placeholder:text-[#9A8A80] focus:border-[#7E9A84] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#5C4B42] text-[#FFFDF9] text-sm font-medium hover:bg-[#44352E] transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>
          </form>

          {mode === 'manage' && (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#5C4B42]">Your workout days</p>
              {days.map((day) => (
                <div
                  key={day.id}
                  className="flex items-center gap-2 p-2 rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]"
                >
                  <input
                    type="text"
                    value={draftNames[day.id] ?? day.name}
                    onChange={(e) =>
                      setDraftNames((prev) => ({ ...prev, [day.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRename(day.id);
                    }}
                    aria-label={`Rename ${day.name}`}
                    className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#FFFDF9] border border-[#EADBCE] text-sm text-[#44352E] focus:border-[#7E9A84] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRename(day.id)}
                    aria-label={`Save name for ${day.name}`}
                    className={`min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      savedId === day.id
                        ? 'bg-[#7E9A84] text-[#FFFDF9]'
                        : 'bg-[#EDF3EE] text-[#3F5945] hover:bg-[#DDE9DF]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDay(day.id)}
                    disabled={days.length <= 1}
                    aria-label={`Delete ${day.name}`}
                    title={days.length <= 1 ? 'Keep at least one workout day' : 'Delete day'}
                    className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center bg-[#F8EDEC] text-[#8E4B46] hover:bg-[#F2DFDD] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
