import {
  ActivityCategory,
  GoalCategory,
  GoalPriority,
  GoalStatus,
  HabitCategory,
  HabitFrequency,
  JournalCategory,
  JournalMood,
  TaskCategory,
  TaskPriority,
} from '../types/productivity';

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Personal',
  'Study',
  'Work',
  'Programming',
  'Health',
  'Worship',
  'Exercise',
  'Rest',
  'Other',
];

export const TASK_CATEGORIES: TaskCategory[] = [
  'Personal',
  'Study',
  'Work',
  'Programming',
  'Health',
  'Finance',
  'Other',
];

export const HABIT_CATEGORIES: HabitCategory[] = [
  'Personal',
  'Study',
  'Programming',
  'Health',
  'Fitness',
  'Finance',
  'Worship',
  'Other',
];

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Personal Development',
  'Education',
  'Career',
  'Programming',
  'Finance',
  'Health & Fitness',
  'Language Learning',
  'Other',
];

export const GOAL_PRIORITIES: GoalPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export const GOAL_STATUSES: GoalStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
  'On Hold',
];

export const HABIT_FREQUENCIES: HabitFrequency[] = ['Daily', 'Specific Days', 'Weekly'];

export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export const JOURNAL_MOODS: JournalMood[] = ['Excellent', 'Good', 'Normal', 'Bad', 'Terrible'];

export const JOURNAL_CATEGORIES: JournalCategory[] = [
  'Personal',
  'Work',
  'Study',
  'Programming',
  'Health',
  'Gratitude',
  'Mindset',
  'Other',
];

export const DAILY_REVIEW_QUESTIONS: {
  key: 'accomplished' | 'wentWell' | 'challenges' | 'learned' | 'improveTomorrow' | 'gratefulFor';
  label: string;
  placeholder: string;
}[] = [
  {
    key: 'accomplished',
    label: '1. What did I accomplish today?',
    placeholder: 'Key tasks, focus blocks, or milestones moved forward...',
  },
  {
    key: 'wentWell',
    label: '2. What went well today?',
    placeholder: 'Routines, decisions, or habits that worked smoothly...',
  },
  {
    key: 'challenges',
    label: '3. What challenges did I face?',
    placeholder: 'Distractions, blockers, or energy dips encountered...',
  },
  {
    key: 'learned',
    label: '4. What did I learn today?',
    placeholder: 'Technical insight, personal awareness, or lesson...',
  },
  {
    key: 'improveTomorrow',
    label: '5. What could I improve tomorrow?',
    placeholder: 'One concrete adjustment for tomorrow’s execution...',
  },
  {
    key: 'gratefulFor',
    label: '6. What am I grateful for today?',
    placeholder: 'People, opportunities, health, or quiet wins...',
  },
];

export interface CategoryStyle {
  hex: string;
  dotClass: string;
  textClass: string;
  blockBgClass: string;
  blockBorderClass: string;
}

export const CATEGORY_STYLES: Record<
  ActivityCategory | 'Finance' | 'Fitness' | GoalCategory,
  CategoryStyle
> = {
  Work: {
    hex: '#2563EB',
    dotClass: 'bg-[#2563EB]',
    textClass: 'text-[#60A5FA]',
    blockBgClass: 'bg-[#2563EB]/18',
    blockBorderClass: 'border-[#2563EB]/50',
  },
  Career: {
    hex: '#2563EB',
    dotClass: 'bg-[#2563EB]',
    textClass: 'text-[#60A5FA]',
    blockBgClass: 'bg-[#2563EB]/18',
    blockBorderClass: 'border-[#2563EB]/50',
  },
  Programming: {
    hex: '#38BDF8',
    dotClass: 'bg-[#38BDF8]',
    textClass: 'text-[#38BDF8]',
    blockBgClass: 'bg-[#38BDF8]/15',
    blockBorderClass: 'border-[#38BDF8]/45',
  },
  Study: {
    hex: '#818CF8',
    dotClass: 'bg-indigo-400',
    textClass: 'text-indigo-300',
    blockBgClass: 'bg-indigo-500/15',
    blockBorderClass: 'border-indigo-400/45',
  },
  Education: {
    hex: '#818CF8',
    dotClass: 'bg-indigo-400',
    textClass: 'text-indigo-300',
    blockBgClass: 'bg-indigo-500/15',
    blockBorderClass: 'border-indigo-400/45',
  },
  'Language Learning': {
    hex: '#C084FC',
    dotClass: 'bg-purple-400',
    textClass: 'text-purple-300',
    blockBgClass: 'bg-purple-500/15',
    blockBorderClass: 'border-purple-400/45',
  },
  Health: {
    hex: '#34D399',
    dotClass: 'bg-emerald-400',
    textClass: 'text-emerald-300',
    blockBgClass: 'bg-emerald-500/15',
    blockBorderClass: 'border-emerald-400/45',
  },
  'Health & Fitness': {
    hex: '#2DD4BF',
    dotClass: 'bg-teal-400',
    textClass: 'text-teal-300',
    blockBgClass: 'bg-teal-500/15',
    blockBorderClass: 'border-teal-400/45',
  },
  Fitness: {
    hex: '#2DD4BF',
    dotClass: 'bg-teal-400',
    textClass: 'text-teal-300',
    blockBgClass: 'bg-teal-500/15',
    blockBorderClass: 'border-teal-400/45',
  },
  Finance: {
    hex: '#38BDF8',
    dotClass: 'bg-sky-400',
    textClass: 'text-sky-300',
    blockBgClass: 'bg-sky-500/15',
    blockBorderClass: 'border-sky-400/45',
  },
  Exercise: {
    hex: '#2DD4BF',
    dotClass: 'bg-teal-400',
    textClass: 'text-teal-300',
    blockBgClass: 'bg-teal-500/15',
    blockBorderClass: 'border-teal-400/45',
  },
  Worship: {
    hex: '#FBBF24',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-300',
    blockBgClass: 'bg-amber-500/15',
    blockBorderClass: 'border-amber-400/45',
  },
  Personal: {
    hex: '#A78BFA',
    dotClass: 'bg-violet-400',
    textClass: 'text-violet-300',
    blockBgClass: 'bg-violet-500/15',
    blockBorderClass: 'border-violet-400/45',
  },
  'Personal Development': {
    hex: '#A78BFA',
    dotClass: 'bg-violet-400',
    textClass: 'text-violet-300',
    blockBgClass: 'bg-violet-500/15',
    blockBorderClass: 'border-violet-400/45',
  },
  Rest: {
    hex: '#94A3B8',
    dotClass: 'bg-slate-400',
    textClass: 'text-[#94A3B8]',
    blockBgClass: 'bg-slate-500/15',
    blockBorderClass: 'border-slate-400/40',
  },
  Other: {
    hex: '#F472B6',
    dotClass: 'bg-pink-400',
    textClass: 'text-pink-300',
    blockBgClass: 'bg-pink-500/15',
    blockBorderClass: 'border-pink-400/40',
  },
};

export function getCategoryStyle(
  category: ActivityCategory | TaskCategory | HabitCategory | GoalCategory,
): CategoryStyle {
  return CATEGORY_STYLES[category] || CATEGORY_STYLES.Other;
}

export function getTaskPriorityStyle(priority: TaskPriority | GoalPriority): {
  textClass: string;
  dotClass: string;
  weight: number;
} {
  switch (priority) {
    case 'Urgent':
      return { textClass: 'text-rose-300', dotClass: 'bg-rose-400', weight: 4 };
    case 'High':
      return { textClass: 'text-amber-300', dotClass: 'bg-amber-400', weight: 3 };
    case 'Medium':
      return { textClass: 'text-[#38BDF8]', dotClass: 'bg-[#38BDF8]', weight: 2 };
    case 'Low':
    default:
      return { textClass: 'text-[#94A3B8]', dotClass: 'bg-[#94A3B8]', weight: 1 };
  }
}

export function getGoalStatusStyle(status: GoalStatus): {
  textClass: string;
  dotClass: string;
} {
  switch (status) {
    case 'Completed':
      return { textClass: 'text-[#38BDF8]', dotClass: 'bg-[#38BDF8]' };
    case 'In Progress':
      return { textClass: 'text-[#60A5FA]', dotClass: 'bg-[#2563EB]' };
    case 'On Hold':
      return { textClass: 'text-amber-300', dotClass: 'bg-amber-400' };
    case 'Not Started':
    default:
      return { textClass: 'text-[#94A3B8]', dotClass: 'bg-[#94A3B8]' };
  }
}

export function mapTaskCategoryToActivityCategory(cat: TaskCategory): ActivityCategory {
  if (cat === 'Finance') return 'Personal';
  return cat;
}

export function getJournalMoodStyle(mood: JournalMood): {
  label: JournalMood;
  hex: string;
  dotClass: string;
  textClass: string;
  accentBgClass: string;
  borderClass: string;
} {
  switch (mood) {
    case 'Excellent':
      return {
        label: 'Excellent',
        hex: '#38BDF8',
        dotClass: 'bg-[#38BDF8]',
        textClass: 'text-[#38BDF8]',
        accentBgClass: 'bg-[#38BDF8]/15',
        borderClass: 'border-[#38BDF8]/40',
      };
    case 'Good':
      return {
        label: 'Good',
        hex: '#34D399',
        dotClass: 'bg-emerald-400',
        textClass: 'text-emerald-300',
        accentBgClass: 'bg-emerald-500/15',
        borderClass: 'border-emerald-400/40',
      };
    case 'Normal':
      return {
        label: 'Normal',
        hex: '#60A5FA',
        dotClass: 'bg-[#60A5FA]',
        textClass: 'text-[#60A5FA]',
        accentBgClass: 'bg-[#2563EB]/20',
        borderClass: 'border-[#2563EB]/45',
      };
    case 'Bad':
      return {
        label: 'Bad',
        hex: '#FBBF24',
        dotClass: 'bg-amber-400',
        textClass: 'text-amber-300',
        accentBgClass: 'bg-amber-500/15',
        borderClass: 'border-amber-400/40',
      };
    case 'Terrible':
    default:
      return {
        label: 'Terrible',
        hex: '#FB7185',
        dotClass: 'bg-rose-400',
        textClass: 'text-rose-300',
        accentBgClass: 'bg-rose-500/15',
        borderClass: 'border-rose-400/40',
      };
  }
}

export function getJournalCategoryStyle(category: JournalCategory): {
  hex: string;
  dotClass: string;
  textClass: string;
} {
  switch (category) {
    case 'Gratitude':
      return { hex: '#FBBF24', dotClass: 'bg-amber-400', textClass: 'text-amber-300' };
    case 'Mindset':
      return { hex: '#C084FC', dotClass: 'bg-purple-400', textClass: 'text-purple-300' };
    case 'Programming':
      return { hex: '#38BDF8', dotClass: 'bg-[#38BDF8]', textClass: 'text-[#38BDF8]' };
    case 'Work':
      return { hex: '#2563EB', dotClass: 'bg-[#2563EB]', textClass: 'text-[#60A5FA]' };
    case 'Study':
      return { hex: '#818CF8', dotClass: 'bg-indigo-400', textClass: 'text-indigo-300' };
    case 'Health':
      return { hex: '#34D399', dotClass: 'bg-emerald-400', textClass: 'text-emerald-300' };
    case 'Personal':
      return { hex: '#A78BFA', dotClass: 'bg-violet-400', textClass: 'text-violet-300' };
    case 'Other':
    default:
      return { hex: '#94A3B8', dotClass: 'bg-slate-400', textClass: 'text-[#94A3B8]' };
  }
}
