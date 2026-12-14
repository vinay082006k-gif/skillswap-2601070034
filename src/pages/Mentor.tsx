import { CheckCheck, Inbox, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge, EmptyState, StatusBadge, btnGhost, btnPrimary, card, input } from '../components/ui';
import { useToast } from '../components/Toast';
import { credits, fmtDateTime, toLocalInput } from '../format';
import { averageRating, getAvailableSlots } from '../logic';
import { useStore } from '../store';
import { CATEGORIES, DURATIONS, LEVELS } from '../types';

export default function Mentor() {
  const { state, currentMemberId, now, complete, createOffer } = useStore();
  const { report } = useToast();
  const me = state.members.find((m) => m.id === currentMemberId)!;

  const bookings = state.bookings.filter((b) => b.mentorId === currentMemberId).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const offers = state.offers.filter((o) => o.mentorId === currentMemberId);
  const pending = bookings.filter((b) => b.status === 'Booked').reduce((s, b) => s + b.cost, 0);
  const earned = bookings.filter((b) => b.status === 'Completed').reduce((s, b) => s + b.cost, 0);

  // ----- offer form state -----
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [level, setLevel] = useState<string>(LEVELS[0]);
  const [duration, setDuration] = useState<number>(30);
  const [cost, setCost] = useState('2');
  const [slots, setSlots] = useState<string[]>([]); // datetime-local strings
  const [slotInput, setSlotInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const addSlot = () => {
    if (!slotInput) return setFormError('Pick a date and time first, then press "Add slot".');
    if (slots.includes(slotInput)) return setFormError('That slot is already in the list.');
    setSlots([...slots, slotInput].sort());
    setSlotInput('');
    setFormError(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = cost.trim() === '' ? NaN : Number(cost);
    const r = createOffer({
      title, category, level, duration, cost: c,
      slots: slots.map((s) => new Date(s).toISOString()),
    });
    if (!r.ok) return setFormError(r.error);
    report(r);
    setFormError(null);
    setTitle(''); setSlots([]); setSlotInput(''); setCost('2');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Mentor Desk</h1>
        <p className="text-sm text-slate-500">{me.name}'s teaching dashboard. Credits arrive only after you mark a session completed.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className={`${card} p-5`}><div className="text-xs font-semibold uppercase text-slate-400">Active offers</div><div className="mt-1 text-3xl font-extrabold text-navy-900">{offers.length}</div></div>
        <div className={`${card} p-5`}><div className="text-xs font-semibold uppercase text-slate-400">Credits pending</div><div className="mt-1 text-3xl font-extrabold text-sky-600">{pending}</div></div>
        <div className={`${card} p-5`}><div className="text-xs font-semibold uppercase text-slate-400">Credits earned from teaching</div><div className="mt-1 text-3xl font-extrabold text-emerald-600">{earned}</div></div>
      </section>

      {/* bookings */}
      <section className={`${card} overflow-hidden`}>
        <h2 className="border-b border-slate-100 px-5 py-4 font-bold text-navy-900">Bookings on my offers ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <div className="p-6"><EmptyState icon={<Inbox size={24} />} title="No bookings yet" text="When classmates book your offers they appear here, ordered by start time." /></div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4">
                <div className="min-w-[10rem] flex-1">
                  <div className="font-mono text-xs text-slate-400">{b.id}</div>
                  <div className="font-semibold text-navy-900">{b.skillTitle}</div>
                  <div className="text-sm text-slate-500">Learner: {b.learnerName}</div>
                </div>
                <div className="text-sm text-slate-600">
                  <div className="font-medium">{fmtDateTime(b.start)}</div>
                  <div className="text-xs text-slate-400">{b.duration} min · {b.status === 'Completed' ? 'earned' : 'to earn'} {credits(b.cost)}</div>
                </div>
                <StatusBadge status={b.status} />
                {b.status === 'Booked' && (
                  <button className={btnPrimary} onClick={() => report(complete(b.id))} title={Date.parse(b.start) > now.getTime() ? 'Not started yet' : 'Mark as completed'}>
                    <CheckCheck size={16} /> Mark completed
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* create offer */}
        <form onSubmit={submit} noValidate className={`${card} space-y-4 p-6 lg:col-span-3`}>
          <h2 className="font-bold text-navy-900">Create a skill offer</h2>
          <label className="block text-sm font-medium">Skill title
            <input className={`${input} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Intro to Git & GitHub" maxLength={80} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">Category
              <select className={`${input} mt-1`} value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="block text-sm font-medium">Difficulty level
              <select className={`${input} mt-1`} value={level} onChange={(e) => setLevel(e.target.value)}>{LEVELS.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="block text-sm font-medium">Duration
              <select className={`${input} mt-1`} value={duration} onChange={(e) => setDuration(Number(e.target.value))}>{DURATIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}</select>
            </label>
            <label className="block text-sm font-medium">Credit cost (1-5)
              <input className={`${input} mt-1`} type="number" inputMode="numeric" min={1} max={5} step={1} value={cost} onChange={(e) => setCost(e.target.value)} />
            </label>
          </div>
          <div>
            <div className="text-sm font-medium">Available time slots <span className="text-slate-400">(at least one, in the future)</span></div>
            <div className="mt-1 flex gap-2">
              <input className={input} type="datetime-local" min={toLocalInput(now)} value={slotInput} onChange={(e) => setSlotInput(e.target.value)} aria-label="Slot date and time" />
              <button type="button" className={btnGhost} onClick={addSlot}><Plus size={16} /> Add slot</button>
            </div>
            {slots.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {slots.map((s) => (
                  <li key={s} className="flex items-center gap-2 rounded-full bg-indigo-50 py-1 pl-3 pr-1 text-sm text-indigo-800">
                    {fmtDateTime(new Date(s).toISOString())}
                    <button type="button" onClick={() => setSlots(slots.filter((x) => x !== s))} aria-label="Remove slot" className="rounded-full p-1 hover:bg-indigo-100"><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {formError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{formError}</div>}
          <button type="submit" className={`${btnPrimary} w-full sm:w-auto`}>Publish offer</button>
        </form>

        {/* my offers */}
        <section className={`${card} p-6 lg:col-span-2`}>
          <h2 className="mb-3 font-bold text-navy-900">My offers</h2>
          {offers.length === 0 ? (
            <p className="text-sm text-slate-500">You haven't created any offers yet.</p>
          ) : (
            <ul className="space-y-3">
              {offers.map((o) => {
                const free = getAvailableSlots(o, now).length;
                return (
                  <li key={o.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                    <div className="font-semibold text-navy-900">{o.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <Badge tone="indigo">{o.category}</Badge> {o.level} · {o.duration} min · {credits(o.cost)}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {o.ratingCount ? `★ ${averageRating(o).toFixed(1)} (${o.ratingCount})` : 'No ratings yet'} · {free === 0 ? 'Fully Booked' : `${free} open slot${free === 1 ? '' : 's'}`}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
