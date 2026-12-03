import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { DailyReviewEntry } from '../../types/productivity';
import { getJournalMoodStyle } from '../../utils/categoryTheme';
import {
  computeWeeklyReflectionActivity,
  formatShortDate,
} from '../../utils/productivityStore';

interface DashboardReflectionWidgetProps {
  reviews: DailyReviewEntry[];
  onOpenJournal: (targetDate?: string) => void;
}

export const DashboardReflectionWidget: React.FC<DashboardReflectionWidgetProps> = ({
  reviews,
  onOpenJournal,
}) => {
  const activity = useMemo(() => computeWeeklyReflectionActivity(reviews), [reviews]);
  const todayMoodStyle = activity.todayEntry
    ? getJournalMoodStyle(activity.todayEntry.mood)
    : null;
  const latestMoodStyle = activity.latestEntry
    ? getJournalMoodStyle(activity.latestEntry.mood)
    : null;

  return (
    <section
      aria-label="Daily reflection widget"
      className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-4 h-4 text-[#38BDF8]" />
          <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
            Daily Reflection &amp; Journal
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
            · {activity.totalEntries} {activity.totalEntries === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenJournal()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <span>{activity.todayEntry ? 'Open Journal' : 'Reflect Today'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. Today's Mood */}
        <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-col justify-between gap-1.5">
          <span className="text-[11px] text-[#94A3B8]">Today&apos;s Mood</span>
          {activity.todayEntry && todayMoodStyle ? (
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${todayMoodStyle.dotClass}`} />
              <span className={`font-display text-base font-semibold ${todayMoodStyle.textClass}`}>
                {activity.todayEntry.mood}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenJournal()}
              className="text-left text-sm font-medium text-[#94A3B8] hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              Not logged yet
            </button>
          )}
          <span className="text-[11px] text-[#94A3B8]">
            {activity.todayEntry ? activity.todayEntry.category : 'Tap to log mood'}
          </span>
        </div>

        {/* 2. Daily Reflection Status */}
        <button
          type="button"
          onClick={() => onOpenJournal()}
          className="rounded-xl bg-[#071426] border border-white/10 hover:border-[#38BDF8]/35 px-4 py-3 text-left flex flex-col justify-between gap-1.5 transition-colors cursor-pointer"
        >
          <span className="text-[11px] text-[#94A3B8]">Daily Reflection Status</span>
          {activity.todayEntry ? (
            <div className="flex items-center gap-2 text-[#38BDF8]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="font-display text-base font-semibold text-[#F8FAFC]">
                Completed
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-amber-300">
              <Clock className="w-4 h-4 shrink-0" />
              <span className="font-display text-base font-semibold text-[#F8FAFC]">
                Pending Today
              </span>
            </div>
          )}
          <span className="text-[11px] text-[#94A3B8]">
            {activity.todayEntry ? 'Click to review or edit' : 'Write today’s review'}
          </span>
        </button>

        {/* 3. Latest Journal */}
        <button
          type="button"
          onClick={() => onOpenJournal(activity.latestEntry?.date)}
          className="rounded-xl bg-[#071426] border border-white/10 hover:border-[#38BDF8]/35 px-4 py-3 text-left flex flex-col justify-between gap-1.5 transition-colors cursor-pointer"
        >
          <span className="text-[11px] text-[#94A3B8]">Latest Journal</span>
          {activity.latestEntry && latestMoodStyle ? (
            <>
              <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                {activity.latestEntry.title}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#94A3B8] flex items-center gap-1.5">
                <span className="text-[#38BDF8]">
                  {formatShortDate(activity.latestEntry.date)}
                </span>
                <span>·</span>
                <span className={`w-1.5 h-1.5 rounded-full ${latestMoodStyle.dotClass}`} />
                <span>{activity.latestEntry.mood}</span>
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-[#F8FAFC]">No journal entries yet</p>
              <p className="text-[11px] text-[#94A3B8]">Start your first reflection</p>
            </>
          )}
        </button>

        {/* 4. Weekly Reflection Activity */}
        <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">Weekly Reflection</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#38BDF8]">
              {activity.completedThisWeek}/7 days
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {activity.days.map((d) => {
              const st = d.mood ? getJournalMoodStyle(d.mood) : null;
              return (
                <button
                  key={d.dateIso}
                  type="button"
                  onClick={() => onOpenJournal(d.dateIso)}
                  title={`${d.label} (${d.dateIso})${d.mood ? ` · ${d.mood}` : ''}`}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className={`w-full h-2.5 rounded-sm transition-colors ${
                      st
                        ? st.dotClass
                        : d.isToday
                          ? 'bg-white/25 ring-1 ring-[#38BDF8]/50'
                          : d.isFuture
                            ? 'bg-white/5'
                            : 'bg-white/10 group-hover:bg-white/25'
                    }`}
                  />
                  <span
                    className={`text-[9px] font-mono ${
                      d.isToday ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {d.label.charAt(0)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
