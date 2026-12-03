import { LanguagePreference, WorkspaceDefaultRoute } from '../types/productivity';

export type NavRouteId = WorkspaceDefaultRoute | 'brand' | 'settings';

const NAV_LABELS: Record<LanguagePreference, Record<NavRouteId, string>> = {
  en: {
    dashboard: 'Dashboard',
    schedule: 'Schedule & Calendar',
    tasks: 'Tasks',
    habits: 'Habits',
    goals: 'Goals',
    analytics: 'Analytics',
    review: 'Daily Review',
    brand: 'Brand Kit',
    settings: 'Settings',
  },
  id: {
    dashboard: 'Dasbor',
    schedule: 'Jadwal & Kalender',
    tasks: 'Tugas',
    habits: 'Kebiasaan',
    goals: 'Tujuan Pribadi',
    analytics: 'Analitik',
    review: 'Refleksi & Jurnal',
    brand: 'Brand Kit',
    settings: 'Pengaturan',
  },
};

export function getNavLabel(route: NavRouteId, language: LanguagePreference): string {
  return NAV_LABELS[language]?.[route] || NAV_LABELS.en[route];
}

export const QUICK_ACTION_LABELS: Record<
  LanguagePreference,
  {
    addSchedule: string;
    addTask: string;
    addHabit: string;
    addGoal: string;
    dailyReview: string;
    signOut: string;
    signingOut: string;
    exitDemo: string;
    settings: string;
    brandKit: string;
    reminders: string;
  }
> = {
  en: {
    addSchedule: 'Add Schedule',
    addTask: 'Add Task',
    addHabit: 'Add Habit',
    addGoal: 'Add Goal',
    dailyReview: 'Daily Review',
    signOut: 'Sign Out',
    signingOut: 'Signing out...',
    exitDemo: 'Exit Workspace',
    settings: 'Workspace Settings',
    brandKit: 'Brand & Logo Kit',
    reminders: "Today's Reminders",
  },
  id: {
    addSchedule: 'Tambah Jadwal',
    addTask: 'Tambah Tugas',
    addHabit: 'Tambah Habit',
    addGoal: 'Tambah Goal',
    dailyReview: 'Refleksi Harian',
    signOut: 'Keluar',
    signingOut: 'Sedang keluar...',
    exitDemo: 'Keluar Workspace',
    settings: 'Pengaturan Workspace',
    brandKit: 'Brand & Logo Kit',
    reminders: 'Pengingat Hari Ini',
  },
};
