import type { Assignment, TimetableEntry } from '../../shared/api';

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const localWeekday = (date: Date) => date.getDay() || 7;
export const toClock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function parseClock(value: string, allowMidnight = false): number | null {
  if (value === '24:00' && allowMidnight) return 1440;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function classesForToday(entries: TimetableEntry[], date: Date) {
  const classes = entries.filter(entry => entry.weekday === localWeekday(date)).sort((a, b) => a.startMinute - b.startMinute);
  const minute = date.getHours() * 60 + date.getMinutes();
  return { classes, next: classes.find(entry => entry.endMinute > minute) };
}

export function pendingAssignments(assignments: Assignment[]) {
  return assignments.filter(a => a.status !== 'completed').sort((a, b) =>
    (a.dueDate ? Date.parse(a.dueDate) : Infinity) - (b.dueDate ? Date.parse(b.dueDate) : Infinity));
}
