import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  FileText,
  Heading2,
  List,
  ListOrdered,
  Plus,
  Quote,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  DailyReflectionFields,
  DailyReviewAnswers,
  DailyReviewEntry,
  JournalCategory,
  JournalMood,
  WorkspaceData,
} from '../../types/productivity';
import {
  DAILY_REVIEW_QUESTIONS,
  getJournalCategoryStyle,
  getJournalMoodStyle,
  JOURNAL_CATEGORIES,
  JOURNAL_MOODS,
} from '../../utils/categoryTheme';
import {
  computeDailyReviewSummaryForDate,
  formatShortDate,
  getActiveFirstDayOfWeek,
  getMonthGridStartOffset,
  getTodayIsoDate,
  getWeekdayLabelsOrdered,
  parseIsoDate,
  toIsoDate,
} from '../../utils/productivityStore';

interface DailyReviewJournalViewProps {
  data: WorkspaceData;
  initialDate?: string | null;
  onSaveReview: (entry: Omit<DailyReviewEntry, 'id' | 'savedAt'>) => void;
  onDeleteReview: (id: string) => void;
}

const EMPTY_REFLECTION: DailyReflectionFields = {
  highlightOfTheDay: '',
  biggestAchievement: '',
  biggestChallenge: '',
  lessonLearned: '',
  tomorrowsFocus: '',
};

const EMPTY_ANSWERS: DailyReviewAnswers = {
  accomplished: '',
  wentWell: '',
  challenges: '',
  learned: '',
  improveTomorrow: '',
  gratefulFor: '',
};

const SUGGESTED_TAGS = ['deep-work', 'gratitude', 'focus', 'learning', 'habits', 'clarity'];

function renderInlineFormatting(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let tokenIndex = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}_b_${tokenIndex}`} className="font-semibold text-[#F8FAFC]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}_i_${tokenIndex}`} className="italic text-[#E2E8F0]">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIdx = tokenRegex.lastIndex;
    tokenIndex += 1;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }
  return parts;
}

/**
 * Pure React Markdown-lite formatter (headings, bullets, numbered lists, quotes, bold, italic).
 * Never uses dangerouslySetInnerHTML.
 */
const RichJournalContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx];
    const trimmed = line.trim();

    if (!trimmed) {
      blocks.push(<div key={`sp_${idx}`} className="h-2" />);
      idx += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3
          key={`h2_${idx}`}
          className="font-display text-sm font-semibold text-[#38BDF8] pt-1"
        >
          {renderInlineFormatting(trimmed.slice(3), `h2_${idx}`)}
        </h3>,
      );
      idx += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`q_${idx}`}
          className="border-l-2 border-[#38BDF8]/60 pl-3.5 py-0.5 text-sm italic text-[#CBD5E1]"
        >
          {renderInlineFormatting(trimmed.slice(2), `q_${idx}`)}
        </blockquote>,
      );
      idx += 1;
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: string[] = [];
      const start = idx;
      while (idx < lines.length) {
        const t = lines[idx].trim();
        if (t.startsWith('- ') || t.startsWith('* ')) {
          items.push(t.slice(2));
          idx += 1;
        } else {
          break;
        }
      }
      blocks.push(
        <ul key={`ul_${start}`} className="list-disc pl-5 space-y-1 text-sm text-[#E2E8F0]">
          {items.map((item, liIdx) => (
            <li key={`ul_${start}_${liIdx}`}>
              {renderInlineFormatting(item, `ul_${start}_${liIdx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      const start = idx;
      while (idx < lines.length) {
        const t = lines[idx].trim();
        if (/^\d+\.\s+/.test(t)) {
          items.push(t.replace(/^\d+\.\s+/, ''));
          idx += 1;
        } else {
          break;
        }
      }
      blocks.push(
        <ol key={`ol_${start}`} className="list-decimal pl-5 space-y-1 text-sm text-[#E2E8F0]">
          {items.map((item, liIdx) => (
            <li key={`ol_${start}_${liIdx}`}>
              {renderInlineFormatting(item, `ol_${start}_${liIdx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    blocks.push(
      <p key={`p_${idx}`} className="text-sm text-[#E2E8F0] leading-relaxed">
        {renderInlineFormatting(trimmed, `p_${idx}`)}
      </p>,
    );
    idx += 1;
  }

  return <div className="space-y-2">{blocks}</div>;
};

export const DailyReviewJournalView: React.FC<DailyReviewJournalViewProps> = ({
  data,
  initialDate,
  onSaveReview,
  onDeleteReview,
}) => {
  const todayIso = getTodayIsoDate();
  const firstDayOfWeek = getActiveFirstDayOfWeek();
  const weekdayLabels = getWeekdayLabelsOrdered(firstDayOfWeek);
  const [activeTab, setActiveTab] = useState<'write' | 'history'>('write');

  // Editor state
  const [formDate, setFormDate] = useState<string>(initialDate || todayIso);
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [mood, setMood] = useState<JournalMood>('Good');
  const [category, setCategory] = useState<JournalCategory>('Personal');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState<string>('');
  const [reflection, setReflection] = useState<DailyReflectionFields>(EMPTY_REFLECTION);
  const [reviewAnswers, setReviewAnswers] = useState<DailyReviewAnswers>(EMPTY_ANSWERS);
  const [editorPreviewMode, setEditorPreviewMode] = useState<'write' | 'preview'>('write');
  const [formError, setFormError] = useState<string>('');
  const [saveFeedback, setSaveFeedback] = useState<string>('');

  const contentRef = useRef<HTMLTextAreaElement>(null);

  // History & calendar filter state
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; month: number }>(() => {
    const d = parseIsoDate(initialDate || todayIso);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedHistoryDate, setSelectedHistoryDate] = useState<string>(() => {
    if (initialDate) return initialDate;
    const todayEntry = data.reviews.find((r) => r.date === todayIso);
    if (todayEntry) return todayEntry.date;
    const latest = [...data.reviews].sort((a, b) => b.date.localeCompare(a.date))[0];
    return latest ? latest.date : todayIso;
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [moodFilter, setMoodFilter] = useState<'All' | JournalMood>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | JournalCategory>('All');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [deleteTarget, setDeleteTarget] = useState<DailyReviewEntry | null>(null);

  const reviewByDate = useMemo(() => {
    const map = new Map<string, DailyReviewEntry>();
    for (const r of data.reviews) {
      map.set(r.date, r);
    }
    return map;
  }, [data.reviews]);

  const loadEntryIntoEditor = (dateIso: string) => {
    const existing = reviewByDate.get(dateIso);
    setFormDate(dateIso);
    setFormError('');
    setSaveFeedback('');
    if (existing) {
      setTitle(existing.title);
      setContent(existing.content);
      setMood(existing.mood);
      setCategory(existing.category);
      setTags(existing.tags);
      setReflection({ ...existing.reflection });
      setReviewAnswers({ ...existing.reviewAnswers });
    } else {
      setTitle('');
      setContent('');
      setMood('Good');
      setCategory('Personal');
      setTags([]);
      setReflection({ ...EMPTY_REFLECTION });
      setReviewAnswers({ ...EMPTY_ANSWERS });
    }
  };

  // Sync when initialDate changes externally (e.g., clicked from Dashboard widget)
  useEffect(() => {
    if (!initialDate) return;
    loadEntryIntoEditor(initialDate);
    setSelectedHistoryDate(initialDate);
    const d = parseIsoDate(initialDate);
    setCalendarMonth({ year: d.getFullYear(), month: d.getMonth() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDate]);

  // Initialize editor on mount for today's entry if present
  useEffect(() => {
    loadEntryIntoEditor(formDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const existingEntryForFormDate = reviewByDate.get(formDate);
  const liveSummary = useMemo(
    () => computeDailyReviewSummaryForDate(data, formDate),
    [data, formDate],
  );

  // All tags across user journals for filter dropdown
  const allAvailableTags = useMemo(() => {
    const set = new Set<string>();
    for (const r of data.reviews) {
      for (const t of r.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [data.reviews]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...data.reviews]
      .filter((entry) => {
        if (moodFilter !== 'All' && entry.mood !== moodFilter) return false;
        if (categoryFilter !== 'All' && entry.category !== categoryFilter) return false;
        if (tagFilter !== 'All' && !entry.tags.includes(tagFilter)) return false;
        if (!q) return true;
        const haystack = [
          entry.date,
          entry.title,
          entry.content,
          entry.category,
          entry.mood,
          entry.tags.join(' '),
          entry.reflection.highlightOfTheDay,
          entry.reflection.biggestAchievement,
          entry.reflection.biggestChallenge,
          entry.reflection.lessonLearned,
          entry.reflection.tomorrowsFocus,
          entry.reviewAnswers.accomplished,
          entry.reviewAnswers.wentWell,
          entry.reviewAnswers.challenges,
          entry.reviewAnswers.learned,
          entry.reviewAnswers.improveTomorrow,
          entry.reviewAnswers.gratefulFor,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const d = b.date.localeCompare(a.date);
        if (d !== 0) return d;
        return b.savedAt.localeCompare(a.savedAt);
      });
  }, [data.reviews, searchQuery, moodFilter, categoryFilter, tagFilter]);

  const selectedHistoryEntry = useMemo(
    () => reviewByDate.get(selectedHistoryDate) || null,
    [reviewByDate, selectedHistoryDate],
  );

  const selectedHistorySummary = useMemo(
    () => computeDailyReviewSummaryForDate(data, selectedHistoryDate),
    [data, selectedHistoryDate],
  );

  // Build monthly calendar cells respecting first-day-of-week preference
  const calendarCells = useMemo(() => {
    const startOffset = getMonthGridStartOffset(
      calendarMonth.year,
      calendarMonth.month,
      firstDayOfWeek,
    );
    const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();

    const cells: { iso: string; dayNum: number; inMonth: boolean }[] = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(calendarMonth.year, calendarMonth.month, -i);
      cells.push({ iso: toIsoDate(d), dayNum: d.getDate(), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(calendarMonth.year, calendarMonth.month, day);
      cells.push({ iso: toIsoDate(d), dayNum: day, inMonth: true });
    }
    const trailing = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(calendarMonth.year, calendarMonth.month + 1, i);
      cells.push({ iso: toIsoDate(d), dayNum: d.getDate(), inMonth: false });
    }
    return cells;
  }, [calendarMonth, firstDayOfWeek]);

  const monthHeading = new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric' },
  );

  const shiftMonth = (delta: number) => {
    setCalendarMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  /* ---------------- EDITOR TOOLBAR HELPERS ---------------- */
  const applyFormat = (kind: 'bold' | 'italic' | 'heading' | 'bullet' | 'numbered' | 'quote') => {
    const textarea = contentRef.current;
    if (!textarea) {
      const snippet =
        kind === 'bold'
          ? '**bold text**'
          : kind === 'italic'
            ? '*italic text*'
            : kind === 'heading'
              ? '\n## Section Heading\n'
              : kind === 'bullet'
                ? '\n- Bullet point'
                : kind === 'numbered'
                  ? '\n1. Numbered point'
                  : '\n> Key thought';
      setContent((prev) => prev + snippet);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.slice(start, end);
    let replacement = '';

    if (kind === 'bold') {
      replacement = `**${selected || 'key insight'}**`;
    } else if (kind === 'italic') {
      replacement = `*${selected || 'emphasis'}*`;
    } else if (kind === 'heading') {
      const prefix = start === 0 || content[start - 1] === '\n' ? '' : '\n';
      replacement = `${prefix}## ${selected || 'Section Heading'}`;
    } else if (kind === 'bullet') {
      const prefix = start === 0 || content[start - 1] === '\n' ? '' : '\n';
      replacement = `${prefix}- ${selected || 'Note item'}`;
    } else if (kind === 'numbered') {
      const prefix = start === 0 || content[start - 1] === '\n' ? '' : '\n';
      replacement = `${prefix}1. ${selected || 'Action item'}`;
    } else {
      const prefix = start === 0 || content[start - 1] === '\n' ? '' : '\n';
      replacement = `${prefix}> ${selected || 'Reflection quote'}`;
    }

    const next = content.slice(0, start) + replacement + content.slice(end);
    setContent(next);
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + replacement.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const addTag = (raw: string) => {
    const cleaned = raw.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-');
    if (!cleaned) return;
    if (tags.includes(cleaned) || tags.length >= 10) {
      setTagDraft('');
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagDraft('');
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(formDate)) {
      setFormError('Please select a valid journal date.');
      return;
    }
    if (trimmedTitle.length < 2) {
      setFormError('Please enter a journal title (at least 2 characters).');
      return;
    }

    const hasAnyReflection = Object.values(reflection).some((v) => v.trim().length > 0);
    const hasAnyAnswer = Object.values(reviewAnswers).some((v) => v.trim().length > 0);

    if (!trimmedContent && !hasAnyReflection && !hasAnyAnswer) {
      setFormError(
        'Write journal notes or fill in at least one reflection or daily review response before saving.',
      );
      return;
    }

    const sanitizedReflection: DailyReflectionFields = {
      highlightOfTheDay: reflection.highlightOfTheDay.trim(),
      biggestAchievement: reflection.biggestAchievement.trim(),
      biggestChallenge: reflection.biggestChallenge.trim(),
      lessonLearned: reflection.lessonLearned.trim(),
      tomorrowsFocus: reflection.tomorrowsFocus.trim(),
    };

    const sanitizedAnswers: DailyReviewAnswers = {
      accomplished: reviewAnswers.accomplished.trim(),
      wentWell: reviewAnswers.wentWell.trim(),
      challenges: reviewAnswers.challenges.trim(),
      learned: reviewAnswers.learned.trim(),
      improveTomorrow: reviewAnswers.improveTomorrow.trim(),
      gratefulFor: reviewAnswers.gratefulFor.trim(),
    };

    onSaveReview({
      date: formDate,
      title: trimmedTitle,
      content: trimmedContent,
      mood,
      category,
      tags,
      reflection: sanitizedReflection,
      reviewAnswers: sanitizedAnswers,
    });

    setFormError('');
    setSaveFeedback(
      existingEntryForFormDate
        ? `Updated journal & reflection for ${formatShortDate(formDate)}.`
        : `Saved new journal & reflection for ${formatShortDate(formDate)}.`,
    );
    setSelectedHistoryDate(formDate);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const deletedDate = deleteTarget.date;
    onDeleteReview(deleteTarget.id);
    if (formDate === deletedDate) {
      loadEntryIntoEditor(deletedDate);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F8FAFC]">
            Daily Review &amp; Journal
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Personal reflection space to review your day, track mood, and shape tomorrow&apos;s focus
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Journal workspace view"
            className="inline-flex p-1 rounded-xl bg-[#0D1B30] border border-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'write'}
              onClick={() => setActiveTab('write')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'write'
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Write &amp; Reflect</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>History &amp; Calendar</span>
              <span className="font-mono text-[11px] tabular-nums opacity-85">
                ({data.reviews.length})
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              loadEntryIntoEditor(todayIso);
              setActiveTab('write');
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-[#38BDF8]/35 bg-[#2563EB]/15 hover:bg-[#2563EB]/25 text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{reviewByDate.has(todayIso) ? "Edit Today's Entry" : "Reflect Today"}</span>
          </button>
        </div>
      </div>

      {activeTab === 'write' ? (
        <form onSubmit={handleSaveSubmit} className="space-y-6">
          {/* Live Daily Review Summary Banner */}
          <section
            aria-label="Daily review summary"
            className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#38BDF8]" />
                <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Daily Review Summary · {formatShortDate(formDate)}
                </h2>
              </div>
              <span className="text-[11px] text-[#94A3B8]">
                Live metrics pulled from your workspace before reflecting
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                <p className="text-[11px] text-[#94A3B8]">Tasks Completed</p>
                <p className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                  {liveSummary.tasksCompleted}
                </p>
                <p className="text-[11px] text-[#94A3B8]">Completed overall</p>
              </div>

              <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                <p className="text-[11px] text-[#94A3B8]">Tasks Remaining</p>
                <p className="font-mono text-lg font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                  {liveSummary.tasksRemaining}
                </p>
                <p className="text-[11px] text-[#94A3B8]">Open in Task Manager</p>
              </div>

              <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                <p className="text-[11px] text-[#94A3B8]">Habits Completed</p>
                <p className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                  {liveSummary.habitsCompleted}/{liveSummary.habitsScheduled}
                </p>
                <p className="text-[11px] text-[#94A3B8]">Scheduled on this date</p>
              </div>

              <div className="rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                <p className="text-[11px] text-[#94A3B8]">Active Goals Progress</p>
                <p className="font-mono text-lg font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                  {liveSummary.activeGoalsProgressPct}%
                </p>
                <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                  {liveSummary.activeGoalsCount} active · {liveSummary.completedGoalsCount} done
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#071426] border border-white/10 px-4 py-3">
                <p className="text-[11px] text-[#94A3B8]">Scheduled Activities</p>
                <p className="font-mono text-lg font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                  {liveSummary.activitiesCompleted}/{liveSummary.activitiesTotal}
                </p>
                <p className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                  {liveSummary.productiveHours.toFixed(1)}h completed
                </p>
              </div>
            </div>
          </section>

          {/* Status Feedback & Validation */}
          {formError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {saveFeedback && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#38BDF8]/40 bg-[#2563EB]/15 px-4 py-3 text-xs text-[#F8FAFC]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <span>{saveFeedback}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className="text-[#38BDF8] font-medium hover:underline cursor-pointer"
              >
                View in History &amp; Calendar
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 Cols: Daily Journal Editor */}
            <section
              aria-label="Daily journal editor"
              className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#38BDF8]" />
                  <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                    Daily Journal
                  </h2>
                </div>
                <span className="text-[11px] text-[#94A3B8]">
                  {existingEntryForFormDate ? (
                    <span className="text-[#38BDF8]">
                      Editing saved journal for {formDate}
                    </span>
                  ) : (
                    <span>New primary entry for {formDate}</span>
                  )}
                </span>
              </div>

              {/* Date + Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="journal-date" className="block text-xs font-medium text-[#F8FAFC]">
                    Journal Date
                  </label>
                  <input
                    id="journal-date"
                    type="date"
                    value={formDate}
                    onChange={(e) => loadEntryIntoEditor(e.target.value || todayIso)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="journal-category"
                    className="block text-xs font-medium text-[#F8FAFC]"
                  >
                    Category
                  </label>
                  <select
                    id="journal-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as JournalCategory)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  >
                    {JOURNAL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mood Tracker */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#F8FAFC]">Mood Tracker</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {JOURNAL_MOODS.map((m) => {
                    const style = getJournalMoodStyle(m);
                    const active = mood === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMood(m)}
                        className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? `${style.accentBgClass} ${style.borderClass} text-[#F8FAFC]`
                            : 'bg-[#071426] border-white/10 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/25'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${style.dotClass}`} />
                        <span>{m}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <label htmlFor="journal-title" className="block text-xs font-medium text-[#F8FAFC]">
                  Journal Title
                </label>
                <input
                  id="journal-title"
                  type="text"
                  placeholder="Give today's journal a clear headline..."
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError('');
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <label htmlFor="journal-tags" className="block text-xs font-medium text-[#F8FAFC]">
                  Tags
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="journal-tags"
                      type="text"
                      placeholder="Add a tag and press Enter (e.g. deep-work)"
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addTag(tagDraft);
                        }
                      }}
                      className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => addTag(tagDraft)}
                    className="min-h-[40px] px-3.5 rounded-xl border border-white/15 bg-[#071426] hover:border-[#38BDF8]/40 text-xs font-medium text-[#F8FAFC] cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>

                {tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#071426] border border-white/10 text-xs text-[#38BDF8]"
                      >
                        <span>#{t}</span>
                        <button
                          type="button"
                          aria-label={`Remove tag ${t}`}
                          onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                          className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                  <span>Quick tags:</span>
                  {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).map((sTag) => (
                    <button
                      key={sTag}
                      type="button"
                      onClick={() => addTag(sTag)}
                      className="text-[#94A3B8] hover:text-[#38BDF8] transition-colors cursor-pointer"
                    >
                      +{sTag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rich Text / Markdown Notes Editor */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="journal-content"
                    className="block text-xs font-medium text-[#F8FAFC]"
                  >
                    Journal Notes
                  </label>

                  <div className="inline-flex rounded-lg bg-[#071426] border border-white/10 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setEditorPreviewMode('write')}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        editorPreviewMode === 'write'
                          ? 'bg-[#2563EB] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      <span>Editor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorPreviewMode('preview')}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        editorPreviewMode === 'preview'
                          ? 'bg-[#2563EB] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      <Eye className="w-3 h-3" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>

                {editorPreviewMode === 'write' ? (
                  <div className="rounded-xl border border-white/15 bg-[#071426] overflow-hidden focus-within:border-[#38BDF8]">
                    <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-white/10 bg-[#0D1B30]/60">
                      {[
                        { kind: 'heading' as const, label: 'Heading', icon: Heading2 },
                        { kind: 'bold' as const, label: 'Bold', text: 'B' },
                        { kind: 'italic' as const, label: 'Italic', text: 'I' },
                        { kind: 'bullet' as const, label: 'Bullet list', icon: List },
                        { kind: 'numbered' as const, label: 'Numbered list', icon: ListOrdered },
                        { kind: 'quote' as const, label: 'Quote', icon: Quote },
                      ].map((tool) => {
                        const Icon = tool.icon;
                        return (
                          <button
                            key={tool.kind}
                            type="button"
                            onClick={() => applyFormat(tool.kind)}
                            title={tool.label}
                            aria-label={tool.label}
                            className="min-w-[32px] min-h-[30px] px-2 rounded-lg text-xs text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/10 inline-flex items-center justify-center cursor-pointer"
                          >
                            {Icon ? (
                              <Icon className="w-3.5 h-3.5" />
                            ) : (
                              <span
                                className={
                                  tool.kind === 'bold'
                                    ? 'font-bold'
                                    : 'italic font-serif'
                                }
                              >
                                {tool.text}
                              </span>
                            )}
                          </button>
                        );
                      })}
                      <span className="ml-auto text-[10px] text-[#94A3B8] hidden sm:inline pr-1">
                        Supports ## headings, **bold**, *italic*, lists
                      </span>
                    </div>

                    <textarea
                      ref={contentRef}
                      id="journal-content"
                      rows={9}
                      placeholder="Write freely about how your day unfolded, thoughts, breakthroughs, or quiet observations..."
                      value={content}
                      onChange={(e) => {
                        setContent(e.target.value);
                        if (formError) setFormError('');
                      }}
                      className="w-full px-4 py-3 text-sm bg-transparent text-[#F8FAFC] placeholder-[#94A3B8]/60 leading-relaxed focus:outline-none resize-y"
                    />
                  </div>
                ) : (
                  <div className="min-h-[228px] rounded-xl border border-white/15 bg-[#071426] p-4">
                    {content.trim() ? (
                      <RichJournalContent content={content} />
                    ) : (
                      <p className="text-xs text-[#94A3B8] italic">
                        Nothing written yet in journal notes. Switch to Editor to begin writing.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Right 5 Cols: Daily Reflection Key Fields */}
            <section
              aria-label="Daily reflection summary fields"
              className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5 sm:p-6 space-y-4"
            >
              <div className="pb-3 border-b border-white/10">
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Daily Reflection
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Distill the core takeaways and next-day focus for this date
                </p>
              </div>

              {(
                [
                  {
                    key: 'highlightOfTheDay',
                    label: 'Highlight of the Day',
                    placeholder: 'Best moment or most meaningful progress today...',
                  },
                  {
                    key: 'biggestAchievement',
                    label: 'Biggest Achievement',
                    placeholder: 'Milestone, completed task, or habit win...',
                  },
                  {
                    key: 'biggestChallenge',
                    label: 'Biggest Challenge',
                    placeholder: 'Main obstacle or friction point faced...',
                  },
                  {
                    key: 'lessonLearned',
                    label: 'Lesson Learned',
                    placeholder: 'Core insight worth carrying forward...',
                  },
                  {
                    key: 'tomorrowsFocus',
                    label: "Tomorrow's Focus",
                    placeholder: 'Single highest-leverage priority for tomorrow...',
                  },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label
                    htmlFor={`refl-${field.key}`}
                    className="block text-xs font-medium text-[#F8FAFC]"
                  >
                    {field.label}
                  </label>
                  <textarea
                    id={`refl-${field.key}`}
                    rows={2}
                    placeholder={field.placeholder}
                    value={reflection[field.key]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReflection((prev) => ({ ...prev, [field.key]: val }));
                      if (formError) setFormError('');
                    }}
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8] resize-y"
                  />
                </div>
              ))}
            </section>
          </div>

          {/* 6-Question Daily Review Template */}
          <section
            aria-label="Daily review evaluation template"
            className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Daily Review Template
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Guided self-evaluation to close the loop on today and refine tomorrow
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#38BDF8]">
                {Object.values(reviewAnswers).filter((v) => v.trim().length > 0).length}/6 answered
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DAILY_REVIEW_QUESTIONS.map((q) => (
                <div key={q.key} className="space-y-1.5">
                  <label
                    htmlFor={`rev-q-${q.key}`}
                    className="block text-xs font-medium text-[#F8FAFC]"
                  >
                    {q.label}
                  </label>
                  <textarea
                    id={`rev-q-${q.key}`}
                    rows={3}
                    placeholder={q.placeholder}
                    value={reviewAnswers[q.key]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setReviewAnswers((prev) => ({ ...prev, [q.key]: val }));
                      if (formError) setFormError('');
                    }}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8] resize-y"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div>
                {existingEntryForFormDate && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(existingEntryForFormDate)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Entry</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 ml-auto">
                <button
                  type="button"
                  onClick={() => loadEntryIntoEditor(formDate)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Reset Changes
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-6 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-[#F8FAFC] inline-flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {existingEntryForFormDate ? 'Update Journal & Review' : 'Save Journal & Review'}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </form>
      ) : (
        /* ---------------- TAB 2: JOURNAL HISTORY & CALENDAR ---------------- */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 Cols: Calendar + Search/Filters + Entry List */}
          <div className="lg:col-span-5 space-y-5">
            {/* Journal Calendar */}
            <section
              aria-label="Journal history calendar"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  {monthHeading}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const d = parseIsoDate(todayIso);
                      setCalendarMonth({ year: d.getFullYear(), month: d.getMonth() });
                      setSelectedHistoryDate(todayIso);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-white/10 text-[11px] font-medium text-[#38BDF8] hover:bg-white/5 cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => shiftMonth(-1)}
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-white/10 flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => shiftMonth(1)}
                    className="min-w-[32px] min-h-[32px] rounded-lg border border-white/10 flex items-center justify-center text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#94A3B8]">
                {weekdayLabels.map((wd) => (
                  <div key={wd} className="py-1">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell) => {
                  const entry = reviewByDate.get(cell.iso);
                  const isSelected = selectedHistoryDate === cell.iso;
                  const isToday = cell.iso === todayIso;
                  const moodStyle = entry ? getJournalMoodStyle(entry.mood) : null;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedHistoryDate(cell.iso)}
                      aria-label={`Select ${cell.iso}${entry ? ` (${entry.mood} journal)` : ''}`}
                      className={`min-h-[42px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#2563EB]/25 border-[#38BDF8]/60 text-[#F8FAFC]'
                          : isToday
                            ? 'bg-[#071426] border-[#38BDF8]/35 text-[#F8FAFC]'
                            : cell.inMonth
                              ? 'bg-[#071426]/80 border-white/5 text-[#E2E8F0] hover:border-white/20'
                              : 'bg-transparent border-transparent text-[#94A3B8]/40 hover:border-white/10'
                      }`}
                    >
                      <span className="font-mono text-xs tabular-nums">{cell.dayNum}</span>
                      {moodStyle ? (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${moodStyle.dotClass}`}
                          title={`${entry?.mood}: ${entry?.title}`}
                        />
                      ) : (
                        <span className="w-1.5 h-1.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-white/10 text-[11px] text-[#94A3B8]">
                {JOURNAL_MOODS.map((m) => {
                  const st = getJournalMoodStyle(m);
                  return (
                    <span key={m} className="inline-flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${st.dotClass}`} />
                      <span>{m}</span>
                    </span>
                  );
                })}
              </div>
            </section>

            {/* Search & Filters */}
            <section
              aria-label="Search and filter journals"
              className="rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-5 space-y-4"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search journal entries"
                  placeholder="Search title, notes, reflections, or tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  aria-label="Filter by mood"
                  value={moodFilter}
                  onChange={(e) => setMoodFilter(e.target.value as 'All' | JournalMood)}
                  className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                >
                  <option value="All">All Moods</option>
                  {JOURNAL_MOODS.map((m) => (
                    <option key={m} value={m}>
                      Mood: {m}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'All' | JournalCategory)
                  }
                  className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                >
                  <option value="All">All Categories</option>
                  {JOURNAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by tag"
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className="min-h-[38px] px-3 py-1.5 text-xs rounded-xl bg-[#071426] border border-white/15 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                >
                  <option value="All">All Tags</option>
                  {allAvailableTags.map((t) => (
                    <option key={t} value={t}>
                      #{t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Entry List */}
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredReviews.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-xs font-medium text-[#F8FAFC]">
                      No matching journal entries found
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">
                      Adjust search filters or write a new reflection for {selectedHistoryDate}.
                    </p>
                  </div>
                ) : (
                  filteredReviews.map((entry) => {
                    const moodStyle = getJournalMoodStyle(entry.mood);
                    const catStyle = getJournalCategoryStyle(entry.category);
                    const isSelected = entry.date === selectedHistoryDate;

                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          setSelectedHistoryDate(entry.date);
                          const d = parseIsoDate(entry.date);
                          setCalendarMonth({ year: d.getFullYear(), month: d.getMonth() });
                        }}
                        className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'bg-[#2563EB]/15 border-[#38BDF8]/50'
                            : 'bg-[#071426] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono tabular-nums text-[#38BDF8]">
                            {formatShortDate(entry.date)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                            <span className={`w-1.5 h-1.5 rounded-full ${moodStyle.dotClass}`} />
                            <span className={moodStyle.textClass}>{entry.mood}</span>
                            <span>·</span>
                            <span className={catStyle.textClass}>{entry.category}</span>
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                          {entry.title}
                        </p>
                        {(entry.reflection.highlightOfTheDay || entry.content) && (
                          <p className="text-[11px] text-[#94A3B8] line-clamp-2">
                            {entry.reflection.highlightOfTheDay || entry.content}
                          </p>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          {/* Right 7 Cols: Detailed Journal & Reflection Panel */}
          <section
            aria-label="Selected journal detail"
            className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0D1B30]/90 backdrop-blur-md p-6 space-y-6"
          >
            {selectedHistoryEntry ? (
              <>
                {/* Detail Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono tabular-nums text-[#38BDF8]">
                        {formatShortDate(selectedHistoryEntry.date)}
                      </span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            getJournalMoodStyle(selectedHistoryEntry.mood).dotClass
                          }`}
                        />
                        <span
                          className={
                            getJournalMoodStyle(selectedHistoryEntry.mood).textClass
                          }
                        >
                          {selectedHistoryEntry.mood}
                        </span>
                      </span>
                      <span className="text-[#94A3B8]">·</span>
                      <span
                        className={
                          getJournalCategoryStyle(selectedHistoryEntry.category).textClass
                        }
                      >
                        {selectedHistoryEntry.category}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-[#F8FAFC]">
                      {selectedHistoryEntry.title}
                    </h2>

                    {selectedHistoryEntry.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#94A3B8]">
                        {selectedHistoryEntry.tags.map((t) => (
                          <span key={t} className="text-[#38BDF8]">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        loadEntryIntoEditor(selectedHistoryEntry.date);
                        setActiveTab('write');
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-white/15 bg-[#071426] hover:border-[#38BDF8]/40 text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selectedHistoryEntry)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {/* Date Activity Snapshot */}
                <div className="rounded-xl bg-[#071426] border border-white/10 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-[#94A3B8]">Schedule Done</span>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                      {selectedHistorySummary.activitiesCompleted}/
                      {selectedHistorySummary.activitiesTotal}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8]">Habits Done</span>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                      {selectedHistorySummary.habitsCompleted}/
                      {selectedHistorySummary.habitsScheduled}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8]">Tasks Completed</span>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                      {selectedHistorySummary.tasksCompleted}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#94A3B8]">Active Goals</span>
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#38BDF8] mt-0.5">
                      {selectedHistorySummary.activeGoalsProgressPct}%
                    </p>
                  </div>
                </div>

                {/* Journal Content */}
                {selectedHistoryEntry.content.trim() && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Journal Notes
                    </h3>
                    <div className="rounded-xl bg-[#071426] border border-white/10 p-4">
                      <RichJournalContent content={selectedHistoryEntry.content} />
                    </div>
                  </div>
                )}

                {/* Daily Reflection Summary */}
                {Object.values(selectedHistoryEntry.reflection).some((v) => v.trim()) && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Daily Reflection Summary
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          { key: 'highlightOfTheDay', label: 'Highlight of the Day' },
                          { key: 'biggestAchievement', label: 'Biggest Achievement' },
                          { key: 'biggestChallenge', label: 'Biggest Challenge' },
                          { key: 'lessonLearned', label: 'Lesson Learned' },
                          { key: 'tomorrowsFocus', label: "Tomorrow's Focus" },
                        ] as const
                      )
                        .filter((f) => selectedHistoryEntry.reflection[f.key].trim())
                        .map((f) => (
                          <div
                            key={f.key}
                            className={`rounded-xl bg-[#071426] border border-white/10 p-3.5 space-y-1 ${
                              f.key === 'tomorrowsFocus' ? 'sm:col-span-2' : ''
                            }`}
                          >
                            <p className="text-[11px] font-medium text-[#38BDF8]">{f.label}</p>
                            <p className="text-xs text-[#E2E8F0] leading-relaxed">
                              {selectedHistoryEntry.reflection[f.key]}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* Structured Daily Review Q&A */}
                {Object.values(selectedHistoryEntry.reviewAnswers).some((v) => v.trim()) && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Daily Review Evaluation
                    </h3>
                    <div className="space-y-2.5">
                      {DAILY_REVIEW_QUESTIONS.filter((q) =>
                        selectedHistoryEntry.reviewAnswers[q.key].trim(),
                      ).map((q) => (
                        <div
                          key={q.key}
                          className="rounded-xl bg-[#071426] border border-white/10 p-3.5 space-y-1"
                        >
                          <p className="text-[11px] font-medium text-[#94A3B8]">{q.label}</p>
                          <p className="text-xs text-[#F8FAFC] leading-relaxed">
                            {selectedHistoryEntry.reviewAnswers[q.key]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-16 text-center space-y-4">
                <BookOpen className="w-8 h-8 text-[#38BDF8] mx-auto opacity-80" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    No journal entry for {formatShortDate(selectedHistoryDate)}
                  </p>
                  <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
                    Capture your reflections, mood, and daily evaluation for this date, or pick a highlighted date on the calendar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    loadEntryIntoEditor(selectedHistoryDate);
                    setActiveTab('write');
                  }}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-medium text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Write Journal for {formatShortDate(selectedHistoryDate)}</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-journal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0D1B30] p-6 space-y-4 shadow-2xl">
            <div className="space-y-1">
              <h2
                id="delete-journal-title"
                className="font-display text-base font-semibold text-[#F8FAFC]"
              >
                Delete Journal Entry?
              </h2>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                This will permanently remove{' '}
                <strong className="text-[#F8FAFC]">{deleteTarget.title}</strong> ({deleteTarget.date}) and its daily review answers.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-white/15 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
              >
                Delete Journal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
