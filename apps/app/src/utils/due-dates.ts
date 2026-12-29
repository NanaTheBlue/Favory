import { addDays } from 'date-fns/addDays';
import { addHours } from 'date-fns/addHours';
import { endOfDay } from 'date-fns/endOfDay';
import { format } from 'date-fns/format';
import { isPast } from 'date-fns/isPast';
import { isToday } from 'date-fns/isToday';
import { isTomorrow } from 'date-fns/isTomorrow';
import { isValid } from 'date-fns/isValid';
import { nextSunday } from 'date-fns/nextSunday';
import { parseISO } from 'date-fns/parseISO';
import { set } from 'date-fns/set';

export type DuePresetKey = 'none' | '2h' | 'tonight' | 'tomorrow' | 'weekend';

export const DUE_PRESETS: ReadonlyArray<{ key: DuePresetKey; label: string }> = [
  { key: 'none', label: 'NONE' },
  { key: '2h', label: 'IN 2H' },
  { key: 'tonight', label: 'TONIGHT' },
  { key: 'tomorrow', label: 'TOMORROW' },
  { key: 'weekend', label: 'WEEKEND' },
];

export interface DueBadge {
  label: string;
  tone: 'danger' | 'amber' | 'muted';
}

const MIN_BUFFER_MS = 30 * 60_000;

export function resolveDuePresetDate(
  preset: DuePresetKey,
  now = new Date()
): Date | null {
  switch (preset) {
    case 'none':
      return null;
    case '2h':
      return addHours(now, 2);
    case 'tonight': {
      const ninePm = set(now, { hours: 21, minutes: 0, seconds: 0, milliseconds: 0 });
      return ninePm.getTime() - now.getTime() < MIN_BUFFER_MS
        ? endOfDay(now)
        : ninePm;
    }
    case 'tomorrow':
      return set(addDays(now, 1), {
        hours: 18,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
      });
    case 'weekend': {
      const todaySixPm = set(now, {
        hours: 18,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
      });
      if (now.getDay() === 0 && todaySixPm.getTime() - now.getTime() >= MIN_BUFFER_MS) {
        return todaySixPm;
      }
      return set(nextSunday(now), {
        hours: 18,
        minutes: 0,
        seconds: 0,
        milliseconds: 0,
      });
    }
  }
}

export function resolveDuePresetIso(
  preset: DuePresetKey,
  now = new Date()
): string | undefined {
  return resolveDuePresetDate(preset, now)?.toISOString();
}

export function formatDuePreview(
  preset: DuePresetKey,
  now = new Date()
): string | null {
  const date = resolveDuePresetDate(preset, now);
  return date ? format(date, 'EEE MMM d · h:mm a').toUpperCase() : null;
}

export function formatDueBadge(
  dueAtIso: string | null,
  isFinal: boolean
): DueBadge | null {
  if (!dueAtIso) return null;
  const due = parseISO(dueAtIso);
  if (!isValid(due)) return null;

  if (!isFinal && isPast(due)) {
    const suffix = isToday(due)
      ? format(due, 'h:mm a').toUpperCase()
      : format(due, 'MMM d').toUpperCase();
    return { label: `OVERDUE · ${suffix}`, tone: 'danger' };
  }

  const tone = isFinal ? 'muted' : 'amber';
  if (isToday(due)) {
    return { label: `DUE TODAY · ${format(due, 'h:mm a').toUpperCase()}`, tone };
  }
  if (isTomorrow(due)) {
    return { label: `DUE TOMORROW · ${format(due, 'h:mm a').toUpperCase()}`, tone };
  }
  return { label: `DUE ${format(due, 'MMM d').toUpperCase()}`, tone };
}
