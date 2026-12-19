import { Check, Clock, Trash2, X } from 'lucide-react';
import type { WorkoutSessionLog } from '../types';
import { getMuscleTagStyle } from '../types';
import { formatDurationCompact, formatLongDate, formatWeightLabel } from '../utils/stats';

interface SessionDetailModalProps {
  session: WorkoutSessionLog | null;
  onClose: () => void;
  onDelete: (sessionId: string) => void;
}

export function SessionDetailModal({
  session,
  onClose,
  onDelete,
}: SessionDetailModalProps) {
  if (!session) return null;

  const completedCount = session.exercises.filter((e) => e.completed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#44352E]/35 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[88vh] flex flex-col bg-[#FFFDF9] rounded-t-3xl sm:rounded-3xl border border-[#EADBCE] animate-sheet-up">
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#DAC6B4] mx-auto mt-3" />

        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-4 pb-3 border-b border-[#EADBCE]/80">
          <div>
            <p className="text-xs text-[#766359]">{formatLongDate(session.date)}</p>
            <h2 id="session-detail-title" className="text-xl font-semibold text-[#44352E] mt-0.5">
              {session.workoutDayName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close session details"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#766359] hover:text-[#44352E] hover:bg-[#F3ECE2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Summary strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3">
              <div className="text-[11px] text-[#766359]">Duration</div>
              <div className="mt-1 text-sm font-semibold tabular-nums text-[#44352E] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#7E9A84]" />
                <span>{formatDurationCompact(session.durationSec)}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3">
              <div className="text-[11px] text-[#766359]">Completed</div>
              <div className="mt-1 text-sm font-semibold tabular-nums text-[#44352E]">
                {completedCount} / {session.exercises.length}
              </div>
            </div>
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3">
              <div className="text-[11px] text-[#766359]">Volume</div>
              <div className="mt-1 text-sm font-semibold tabular-nums text-[#44352E]">
                {Math.round(session.totalVolumeKg).toLocaleString()} kg
              </div>
            </div>
          </div>

          {session.notes && (
            <div className="rounded-2xl bg-[#FAF5EE] border border-[#EADBCE]/80 p-3.5 text-sm text-[#5C4B42]">
              <div className="text-xs font-medium text-[#766359] mb-1">Session note</div>
              <p className="leading-relaxed">{session.notes}</p>
            </div>
          )}

          {/* Exercise log breakdown */}
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-[#5C4B42]">Exercises logged</h3>
            <div className="divide-y divide-[#EADBCE]/80 rounded-2xl border border-[#EADBCE] bg-[#FAF5EE]/50 overflow-hidden">
              {session.exercises.map((ex, i) => {
                const tag = getMuscleTagStyle(ex.muscleGroup);
                return (
                  <div key={`${ex.exerciseId}-${i}`} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                          ex.completed
                            ? 'bg-[#7E9A84] border-[#7E9A84] text-[#FFFDF9]'
                            : 'bg-[#FFFDF9] border-[#CBB9AA]'
                        }`}
                      >
                        {ex.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#44352E] truncate">
                          {ex.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-[#766359]">
                          {ex.muscleGroup && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${tag.bg} ${tag.text}`}>
                              {ex.muscleGroup}
                            </span>
                          )}
                          {(ex.sets || ex.reps) && (
                            <span className="tabular-nums">
                              {ex.sets ? `${ex.sets}×` : ''}
                              {ex.reps ?? ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-sm font-semibold tabular-nums text-[#44352E] shrink-0">
                      {formatWeightLabel(ex.weight, ex.unit)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-1 pb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onDelete(session.id);
                onClose();
              }}
              className="min-h-[42px] px-3.5 rounded-xl text-sm font-medium text-[#8E4B46] bg-[#F8EDEC] hover:bg-[#F2DFDD] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Session</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 rounded-xl text-sm font-medium bg-[#5C4B42] text-[#FFFDF9] hover:bg-[#44352E] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
