import type { Favor } from '@favory/api';
import { format } from 'date-fns/format';
import { isValid } from 'date-fns/isValid';
import { parseISO } from 'date-fns/parseISO';
import { startOfWeek } from 'date-fns/startOfWeek';
import { subWeeks } from 'date-fns/subWeeks';

export interface CoopStats {
  streakWeeks: number;
  litThisWeek: boolean;
  asks: number;
  offers: number;
}

const weekKey = (date: Date): string =>
  format(startOfWeek(date, { weekStartsOn: 1 }), 'yyyy-MM-dd');

export function computeCoopStats(favors: Favor[], now = new Date()): CoopStats {
  const completedWeeks = new Set<string>();
  let asks = 0;
  let offers = 0;

  for (const favor of favors) {
    if (favor.status === 'declined' || favor.status === 'cancelled') continue;
    if (favor.createdById === favor.recipientId) offers += 1;
    else asks += 1;

    if (favor.status === 'completed') {
      const completedDate = parseISO(favor.updatedAt);
      if (isValid(completedDate)) {
        completedWeeks.add(weekKey(completedDate));
      }
    }
  }

  const thisWeek = startOfWeek(now, { weekStartsOn: 1 });
  const litThisWeek = completedWeeks.has(format(thisWeek, 'yyyy-MM-dd'));
  const lastWeek = subWeeks(thisWeek, 1);

  let streakWeeks = 0;
  let cursor: Date | null = litThisWeek
    ? thisWeek
    : completedWeeks.has(format(lastWeek, 'yyyy-MM-dd'))
      ? lastWeek
      : null;

  while (cursor && completedWeeks.has(format(cursor, 'yyyy-MM-dd'))) {
    streakWeeks += 1;
    cursor = subWeeks(cursor, 1);
  }

  return { streakWeeks, litThisWeek, asks, offers };
}
