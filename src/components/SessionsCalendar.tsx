import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { fmtDateTime } from '../format';
import type { Booking } from '../types';
import { StatusBadge } from './ui';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function SessionsCalendar({
  bookings,
  currentMemberId,
  now,
}: {
  bookings: Booking[];
  currentMemberId: string;
  now: Date;
}) {
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const upcoming = useMemo(
    () =>
      bookings
        .filter((b) => b.status === 'Booked' && (b.learnerId === currentMemberId || b.mentorId === currentMemberId))
        .sort((a, b) => Date.parse(a.start) - Date.parse(b.start)),
    [bookings, currentMemberId],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of upcoming) {
      const k = dayKey(new Date(b.start));
      const arr = map.get(k);
      if (arr) arr.push(b);
      else map.set(k, [b]);
    }
    return map;
  }, [upcoming]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = dayKey(now);

  const cells: Array<{ key: string; day: number } | null> = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ key: dayKey(new Date(year, month, d)), day: d });
  }

  const monthLabel = cursor.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const visibleSessions = selectedDay ? byDay.get(selectedDay) ?? [] : upcoming;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {/* calendar grid */}
      <div className="neu-in rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-navy-900">
            <CalendarIcon size={16} className="text-indigo-600" />
            <span>{monthLabel}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              aria-label="Previous month"
              className="b3d b3d-soft rounded-lg p-1.5"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDay(null);
              }}
              className="b3d b3d-soft rounded-lg px-2 py-1 text-xs font-semibold"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              aria-label="Next month"
              className="b3d b3d-soft rounded-lg p-1.5"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="mt-1 grid grid-cols-7 gap-1.5">
          {cells.map((cell, idx) => {
            if (!cell) return <div key={`e-${idx}`} />;
            const items = byDay.get(cell.key) ?? [];
            const hasEvents = items.length > 0;
            const isSelected = selectedDay === cell.key;
            const isToday = cell.key === todayKey;
            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedDay(isSelected ? null : cell.key)}
                aria-label={`${cell.day} ${monthLabel}${hasEvents ? `, ${items.length} session${items.length === 1 ? '' : 's'}` : ''}`}
                aria-pressed={isSelected}
                className={`b3d flex h-9 flex-col items-center justify-center rounded-xl text-xs font-semibold ${
                  isSelected ? 'is-on' : hasEvents ? 'b3d-gold' : 'b3d-soft'
                } ${isToday && !isSelected ? 'ring-2 ring-indigo-500' : ''}`}
              >
                <span className="leading-none">{cell.day}</span>
                {hasEvents && (
                  <span className="mt-0.5 flex gap-0.5">
                    {items.slice(0, 3).map((b) => (
                      <span
                        key={b.id}
                        className={`h-1 w-1 rounded-full ${isSelected ? 'bg-indigo-800 dark:bg-amber-200' : 'bg-indigo-600 dark:bg-amber-300'}`}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-400" /> Has upcoming session
          </span>
          {selectedDay && (
            <button type="button" onClick={() => setSelectedDay(null)} className="b3d-icon font-semibold text-indigo-600">
              Show all
            </button>
          )}
        </div>
      </div>

      {/* session list for selected date or all upcoming */}
      <div className="flex flex-col">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span>
            {selectedDay
              ? `Sessions on ${new Date(`${selectedDay}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}`
              : `All upcoming (${upcoming.length})`}
          </span>
        </div>
        {visibleSessions.length === 0 ? (
          <div className="neu-in flex flex-1 items-center justify-center rounded-2xl p-6 text-center text-sm text-slate-500">
            {selectedDay
              ? 'No sessions scheduled on this date.'
              : 'No upcoming sessions yet. Explore the marketplace to book your first one!'}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visibleSessions.slice(0, 5).map((b) => {
              const asLearner = b.learnerId === currentMemberId;
              return (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-navy-900">{b.skillTitle}</div>
                    <div className="text-xs text-slate-500">
                      {fmtDateTime(b.start)} · {b.duration} min · {asLearner ? `Learning from ${b.mentorName}` : `Teaching ${b.learnerName}`}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
