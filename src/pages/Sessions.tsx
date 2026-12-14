import { Calendar, CalendarX2, CheckCircle2, Clock, Coins, List, Star, XCircle } from 'lucide-react';
import { useState } from 'react';
import { SessionsCalendar } from '../components/SessionsCalendar';
import { Avatar, EmptyState, Modal, Stars, StatusBadge, btnDanger, btnGhost, btnPrimary, card } from '../components/ui';
import { useToast } from '../components/Toast';
import { credits, fmtDateTime } from '../format';
import { refundFor } from '../logic';
import type { Route } from '../router';
import { useStore } from '../store';
import type { Booking, BookingStatus } from '../types';

export default function Sessions({ go }: { go: (r: Route) => void }) {
  const { state, currentMemberId, cancel, rate, now } = useStore();
  const { report } = useToast();
  const [filter, setFilter] = useState<'All' | BookingStatus>('All');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [confirm, setConfirm] = useState<Booking | null>(null);
  const [hover, setHover] = useState<Record<string, number>>({});

  const mine = state.bookings.filter((b) => b.learnerId === currentMemberId).sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
  const shown = mine.filter((b) => filter === 'All' || b.status === filter);
  const count = (s: BookingStatus) => mine.filter((b) => b.status === s).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">My Sessions</h1>
        <p className="text-sm text-slate-500">Sessions you booked as a learner. Cancel 2+ hours ahead for a full refund; later cancellations refund 50% (rounded down).</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((f) => {
            const Icon = f === 'Booked' ? Clock : f === 'Completed' ? CheckCircle2 : f === 'Cancelled' ? XCircle : null;
            return (
              <button key={f} onClick={() => { setFilter(f); setView('list'); }} className={`b3d b3d-soft inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${view === 'list' && filter === f ? 'is-on' : ''}`}>
                {Icon && <Icon size={14} aria-hidden />}
                {f} <span className="opacity-70">{f === 'All' ? mine.length : count(f)}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setView('list')} className={`b3d b3d-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${view === 'list' ? 'is-on' : ''}`}>
            <List size={14} /> List
          </button>
          <button type="button" onClick={() => setView('calendar')} className={`b3d b3d-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${view === 'calendar' ? 'is-on' : ''}`}>
            <Calendar size={14} /> Calendar
          </button>
        </div>
      </div>

      {view === 'calendar' ? (
        <div className={`${card} p-5`}>
          <SessionsCalendar bookings={mine} currentMemberId={currentMemberId} now={now} />
        </div>
      ) : shown.length === 0 ? (
        <EmptyState icon={<CalendarX2 size={26} />} title={mine.length === 0 ? 'No sessions yet' : `No ${filter.toLowerCase()} sessions`} text="Find a skill you want to learn in the marketplace." action={<button className={btnPrimary} onClick={() => go('marketplace')}>Browse marketplace</button>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((b) => {
            const mentor = state.members.find((m) => m.id === b.mentorId);
            const started = Date.parse(b.start) <= now.getTime();
            return (
              <article key={b.id} className={`${card} p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs text-slate-400">{b.id}</div>
                    <h3 className="text-lg font-bold text-navy-900">{b.skillTitle}</h3>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-3 flex items-center gap-2 text-sm text-slate-600"><Avatar member={mentor} size={24} /> {b.mentorName}</div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-slate-700" title="Session date and time">
                    <Calendar size={13} className="text-indigo-600" aria-hidden /> {fmtDateTime(b.start)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-slate-50 px-3 py-2 text-slate-700" title={`${b.duration} minutes`}>
                    <Clock size={13} aria-hidden /> {b.duration}m
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-2 text-amber-900" title={`Paid ${credits(b.cost)}`}>
                    <Coins size={13} aria-hidden /> {b.cost} cr
                  </span>
                </div>
                {b.status === 'Cancelled' && <p className="mt-3 text-sm text-slate-500">Refunded {credits(b.refund ?? 0)}.</p>}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {b.status === 'Booked' && (
                    <button className={btnDanger} onClick={() => setConfirm(b)}><XCircle size={16} /> Cancel session</button>
                  )}
                  {b.status === 'Booked' && started && <span className="text-xs text-amber-700">Session time has arrived. Waiting for the mentor to mark it complete.</span>}
                  {b.status === 'Completed' && (b.rating !== null ? (
                    <span className="flex items-center gap-2 text-sm text-slate-600">You rated <Stars value={b.rating} size={16} /></span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-600">Rate this session:</span>
                      <span className="flex" onMouseLeave={() => setHover((h) => ({ ...h, [b.id]: 0 }))}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`} onMouseEnter={() => setHover((h) => ({ ...h, [b.id]: n }))} onClick={() => report(rate(b.id, n))} className="b3d-icon p-0.5">
                            <Star size={24} className={n <= (hover[b.id] ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                          </button>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirm && (
        <Modal title="Cancel this session?" onClose={() => setConfirm(null)}>
          {(() => {
            const refund = refundFor(confirm.cost, confirm.start, now);
            const full = refund === confirm.cost;
            return (
              <>
                <p className="text-sm text-slate-600">"{confirm.skillTitle}" on {fmtDateTime(confirm.start)}</p>
                <div className={`mt-3 rounded-2xl p-4 text-sm ${full ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
                  {full ? 'More than 2 hours remain: you get a full refund of ' : 'Less than 2 hours remain: you only get 50% back (rounded down), which is '}
                  <b>{credits(refund)}</b>.
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <button className={btnGhost} onClick={() => setConfirm(null)}>Keep session</button>
                  <button className={btnDanger} onClick={() => { report(cancel(confirm.id)); setConfirm(null); }}>Confirm cancellation</button>
                </div>
              </>
            );
          })()}
        </Modal>
      )}
    </div>
  );
}
