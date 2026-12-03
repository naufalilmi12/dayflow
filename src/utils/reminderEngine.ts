import {
  DailyReminderSchedulePreference,
  NotificationPreferences,
  NotificationSoundPreference,
  ScheduleActivity,
  WorkspaceData,
} from '../types/productivity';
import {
  addDaysIso,
  DEFAULT_NOTIFICATION_PREFERENCES,
  formatDisplayTime,
  isHabitScheduledOnDate,
  isTaskOverdue,
  timeToMinutes,
  toIsoDate,
} from './productivityStore';

export type BrowserNotificationStatus = 'unsupported' | 'default' | 'granted' | 'denied';

export function getBrowserNotificationStatus(): BrowserNotificationStatus {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationStatus> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getBrowserNotificationStatus();
  }
}

export type ReminderKind = 'schedule' | 'task' | 'habit' | 'goal' | 'review';

export interface ActiveReminderAlert {
  activityId: string;
  kind: ReminderKind;
  title: string;
  startTime: string;
  category: string;
  meta: string;
  targetRoute: 'schedule' | 'tasks' | 'habits' | 'goals' | 'review';
  minutesUntilStart: number;
}

function isReminderScheduleActiveToday(
  schedule: DailyReminderSchedulePreference,
  now: Date,
): boolean {
  if (schedule === 'daily') return true;
  const jsDay = now.getDay(); // 0 Sun, 6 Sat
  const isWeekend = jsDay === 0 || jsDay === 6;
  return schedule === 'weekends' ? isWeekend : !isWeekend;
}

/**
 * Evaluates active in-app reminders across Schedule, Tasks, Habits, Goals, and Daily Review
 * using the user's NotificationPreferences.
 */
export function getActiveInAppReminders(
  input: WorkspaceData | ScheduleActivity[],
  dismissedIds: Set<string>,
  now: Date = new Date(),
  overridePrefs?: NotificationPreferences,
): ActiveReminderAlert[] {
  const isArrayInput = Array.isArray(input);
  const activities = isArrayInput ? input : input.activities;
  const prefs =
    overridePrefs ||
    (!isArrayInput && input.settings?.notifications
      ? input.settings.notifications
      : DEFAULT_NOTIFICATION_PREFERENCES);

  if (!isReminderScheduleActiveToday(prefs.dailyReminderSchedule, now)) {
    return [];
  }

  const todayIso = toIsoDate(now);
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const preferredReminderMins = timeToMinutes(prefs.reminderTime || '09:00');
  const alerts: ActiveReminderAlert[] = [];

  // 1. Schedule reminders (always evaluated within activity's reminder window when enabled)
  if (prefs.scheduleReminder) {
    for (const a of activities) {
      if (!a.reminderEnabled || a.completed || a.date !== todayIso) continue;
      if (dismissedIds.has(a.id)) continue;
      const startMins = timeToMinutes(a.startTime);
      const triggerStart = startMins - a.reminderMinutesBefore;
      if (currentMins >= triggerStart && currentMins <= startMins + 5) {
        const diff = startMins - currentMins;
        alerts.push({
          activityId: a.id,
          kind: 'schedule',
          title: a.title,
          startTime: a.startTime,
          category: a.category,
          meta:
            diff > 0
              ? `Schedule · Starts in ${diff}m (${formatDisplayTime(a.startTime)})`
              : `Schedule · Starting now (${formatDisplayTime(a.startTime)})`,
          targetRoute: 'schedule',
          minutesUntilStart: diff,
        });
      }
    }
  }

  if (isArrayInput) {
    return alerts;
  }

  // 2. Task reminders (due today or overdue once preferred reminderTime is reached)
  if (prefs.taskReminder && currentMins >= preferredReminderMins) {
    for (const t of input.tasks) {
      if (t.completed || t.status === 'completed') continue;
      const reminderId = `rem_task_${t.id}`;
      if (dismissedIds.has(reminderId)) continue;
      if (t.dueDate <= todayIso) {
        const overdue = isTaskOverdue(t, now);
        alerts.push({
          activityId: reminderId,
          kind: 'task',
          title: t.title,
          startTime: t.dueTime,
          category: t.category,
          meta: overdue
            ? `Task Overdue · ${t.priority} Priority`
            : `Task Due Today · ${formatDisplayTime(t.dueTime)}`,
          targetRoute: 'tasks',
          minutesUntilStart: Math.max(0, timeToMinutes(t.dueTime) - currentMins),
        });
      }
    }
  }

  // 3. Habit reminders (scheduled today, not yet completed, past habit or global reminderTime)
  if (prefs.habitReminder) {
    for (const h of input.habits) {
      if (!isHabitScheduledOnDate(h, todayIso)) continue;
      if (h.completedDates.includes(todayIso)) continue;
      const reminderId = `rem_habit_${h.id}`;
      if (dismissedIds.has(reminderId)) continue;
      const habitTime = h.reminderTime || prefs.reminderTime;
      const habitMins = timeToMinutes(habitTime);
      if (currentMins >= habitMins) {
        alerts.push({
          activityId: reminderId,
          kind: 'habit',
          title: h.name,
          startTime: habitTime,
          category: h.category,
          meta: `Habit Reminder · Scheduled ${formatDisplayTime(habitTime)}`,
          targetRoute: 'habits',
          minutesUntilStart: 0,
        });
      }
    }
  }

  // 4. Goal deadline reminders (goals due within 3 days or overdue once reminderTime is reached)
  if (prefs.goalDeadlineReminder && currentMins >= preferredReminderMins) {
    const soonCutoffIso = addDaysIso(todayIso, 3);
    for (const g of input.goals) {
      if (g.status === 'Completed' || g.status === 'On Hold' || !g.targetDate) continue;
      const reminderId = `rem_goal_${g.id}`;
      if (dismissedIds.has(reminderId)) continue;
      if (g.targetDate <= soonCutoffIso) {
        const overdue = g.targetDate < todayIso;
        alerts.push({
          activityId: reminderId,
          kind: 'goal',
          title: g.title,
          startTime: prefs.reminderTime,
          category: g.category,
          meta: overdue
            ? `Goal Deadline Passed · ${g.progress}% done`
            : `Goal Deadline Soon (${g.targetDate}) · ${g.progress}%`,
          targetRoute: 'goals',
          minutesUntilStart: 0,
        });
      }
    }
  }

  // 5. Daily Review reminder (if today has no reflection yet once reminderTime or evening 19:00 is reached)
  if (prefs.dailyReviewReminder) {
    const hasTodayReview = input.reviews.some((r) => r.date === todayIso);
    const reviewReminderId = `rem_review_${todayIso}`;
    const triggerMins = Math.max(preferredReminderMins, timeToMinutes(prefs.reminderTime));
    if (!hasTodayReview && !dismissedIds.has(reviewReminderId) && currentMins >= triggerMins) {
      alerts.push({
        activityId: reviewReminderId,
        kind: 'review',
        title: 'Daily Review & Journal',
        startTime: prefs.reminderTime,
        category: 'Reflection',
        meta: 'Daily Reflection · Capture today’s mood and wins',
        targetRoute: 'review',
        minutesUntilStart: 0,
      });
    }
  }

  return alerts;
}

/**
 * Synthesizes a subtle notification tone using the browser Web Audio API.
 * Safe no-op if audio is muted or AudioContext is blocked before user interaction.
 */
export function playNotificationSound(preference: NotificationSoundPreference): boolean {
  if (preference === 'none' || typeof window === 'undefined') return false;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (preference === 'chime') {
      const notes = [523.25, 659.25]; // C5 -> E5 soft chime
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.38);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 900);
    return true;
  } catch {
    return false;
  }
}
