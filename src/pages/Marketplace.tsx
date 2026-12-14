import { Clock, Coins, PackageSearch, Search, Sparkles, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar, Badge, CategoryBadge, EmptyState, LevelBadge, Modal, SlotMeter, btnGhost, btnPrimary, card, input } from '../components/ui';
import { useToast } from '../components/Toast';
import { fmtDateTime, credits } from '../format';
import { averageRating, getAvailableSlots, getBalance, getRecommendedOffers, isSlotAvailable } from '../logic';
import { useStore } from '../store';
import { CATEGORIES, LEVELS, type Offer } from '../types';

type Sort = 'cost-asc' | 'cost-desc' | 'rating-desc' | 'rating-asc';

export default function Marketplace() {
  const { state, now, currentMemberId } = useStore();
  const { push } = useToast();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [lvl, setLvl] = useState('All');
  const [sort, setSort] = useState<Sort>('rating-desc');
  const [booking, setBooking] = useState<string | null>(null); // offer id

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.offers
      .filter((o) => !term || o.title.toLowerCase().includes(term) || o.mentorName.toLowerCase().includes(term))
      .filter((o) => cat === 'All' || o.category === cat)
      .filter((o) => lvl === 'All' || o.level === lvl)
      .sort((a, b) => {
        const ra = averageRating(a), rb = averageRating(b);
        switch (sort) {
          case 'cost-asc': return a.cost - b.cost || rb - ra;
          case 'cost-desc': return b.cost - a.cost || rb - ra;
          case 'rating-desc': return rb - ra || b.ratingCount - a.ratingCount;
          case 'rating-asc': return ra - rb || a.ratingCount - b.ratingCount;
        }
      });
  }, [state.offers, q, cat, lvl, sort]);

  const openOffer = (o: Offer) => {
    if (o.mentorId === currentMemberId) return push('error', 'You cannot book your own offer. Switch to another demo member to book it.');
    if (getAvailableSlots(o, now).length === 0) return push('error', 'This offer is Fully Booked. There are no open future slots right now.');
    setBooking(o.id);
  };

  const selected = state.offers.find((o) => o.id === booking);
  const recs = useMemo(() => getRecommendedOffers(state, currentMemberId, now, 3), [state, currentMemberId, now]);
  const showRecs = recs.offers.length > 0 && !q.trim() && cat === 'All' && lvl === 'All';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Skill Marketplace</h1>
        <p className="text-sm text-slate-500">{state.offers.length} skills offered by your classmates. Pay with time credits.</p>
      </div>

      {showRecs && (
        <section className={`${card} p-5`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-navy-900">
              <Sparkles size={16} className="text-indigo-600" /> Recommended for you
            </h2>
            <span className="text-xs text-slate-500">Based on your bookings in {recs.categories.join(', ')}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recs.offers.map((o) => {
              const mentor = state.members.find((m) => m.id === o.mentorId);
              const free = getAvailableSlots(o, now).length;
              return (
                <article key={`rec-${o.id}`} className="neu-in flex flex-col rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge category={o.category} />
                    <LevelBadge level={o.level} />
                  </div>
                  <h3 className="mt-2 font-bold text-navy-900">{o.title}</h3>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    <Avatar member={mentor} size={22} /> {o.mentorName}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1 text-indigo-700" title={`${o.cost} credits`}><Coins size={13} /> {o.cost}</span>
                      <SlotMeter total={o.slots.length} open={free} />
                    </div>
                    <button className={btnPrimary + ' !px-3 !py-1.5 !text-xs'} onClick={() => openOffer(o)}>
                      Book
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <div className={`${card} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4`}>
        <label className="relative sm:col-span-2 lg:col-span-1">
          <Search size={16} className="absolute left-3 top-3.5 text-slate-400" />
          <input className={`${input} pl-9`} placeholder="Search skill or mentor…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search by skill or mentor" />
        </label>
        <select className={input} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={input} value={lvl} onChange={(e) => setLvl(e.target.value)} aria-label="Filter by level">
          <option value="All">All levels</option>
          {LEVELS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={input} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort offers">
          <option value="rating-desc">Highest rating first</option>
          <option value="rating-asc">Lowest rating first</option>
          <option value="cost-asc">Lowest credit cost first</option>
          <option value="cost-desc">Highest credit cost first</option>
        </select>
      </div>

      <p className="text-sm text-slate-500" aria-live="polite">Showing {list.length} of {state.offers.length} offers</p>

      {list.length === 0 ? (
        <EmptyState
          icon={<PackageSearch size={26} />}
          title="No skills match your search"
          text="Try a different keyword or clear the filters."
          action={<button className={btnGhost} onClick={() => { setQ(''); setCat('All'); setLvl('All'); }}>Clear filters</button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((o) => {
            const mentor = state.members.find((m) => m.id === o.mentorId);
            const free = getAvailableSlots(o, now).length;
            const mine = o.mentorId === currentMemberId;
            const avg = averageRating(o);
            return (
              <article key={o.id} className={`${card} flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-xl`}>
                <div className="flex items-start justify-between gap-2">
                  <CategoryBadge category={o.category} />
                  <LevelBadge level={o.level} />
                </div>
                <h3 className="mt-3 text-lg font-bold leading-snug text-navy-900">{o.title}</h3>
                <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                  <Avatar member={mentor} size={26} /> {o.mentorName}
                  {mine && <Badge tone="slate">You</Badge>}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="flex items-center justify-center gap-1 rounded-xl bg-amber-50 px-2 py-2.5 font-bold text-amber-900" title={`${o.cost} credit${o.cost === 1 ? '' : 's'}`}>
                    <Coins size={14} aria-hidden /> <span>{o.cost} cr</span>
                  </div>
                  <div className="flex items-center justify-center gap-1 rounded-xl bg-slate-50 px-2 py-2.5 font-bold text-slate-700" title={`${o.duration} minutes`}>
                    <Clock size={14} aria-hidden /> <span>{o.duration}m</span>
                  </div>
                  <div className="flex items-center justify-center gap-1 rounded-xl bg-slate-50 px-2 py-2.5 font-bold text-slate-700" title={o.ratingCount ? `${avg.toFixed(1)} average from ${o.ratingCount} ratings` : 'No ratings yet'}>
                    <Star size={14} className="fill-amber-400 text-amber-400" aria-hidden />
                    <span>{o.ratingCount ? `${avg.toFixed(1)}` : 'New'}</span>
                    {o.ratingCount > 0 && <span className="font-normal text-slate-400">({o.ratingCount})</span>}
                  </div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <SlotMeter total={o.slots.length} open={free} />
                  <button className={btnPrimary} onClick={() => openOffer(o)} disabled={free === 0} title={free === 0 ? 'Fully Booked' : mine ? 'This is your own offer' : 'Choose a slot'}>
                    {free === 0 ? 'Fully Booked' : mine ? 'Your offer' : 'Book session'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selected && <BookingModal offer={selected} onClose={() => setBooking(null)} />}
    </div>
  );
}

function BookingModal({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const { state, now, book, currentMemberId } = useStore();
  const [slotId, setSlotId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; message: string } | null>(null);
  const balance = getBalance(state, currentMemberId);
  const slots = [...offer.slots].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));

  if (done)
    return (
      <Modal title="Booking confirmed 🎉" onClose={onClose}>
        <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">{done.message}</p>
          <p className="mt-2">Booking ID: <span className="rounded bg-white px-2 py-0.5 font-mono font-bold">{done.id}</span></p>
          <p className="mt-1">New balance: <b>{balance} credits</b></p>
        </div>
        <button className={`${btnPrimary} mt-5 w-full`} onClick={onClose}>Done</button>
      </Modal>
    );

  return (
    <Modal title={`Book: ${offer.title}`} onClose={onClose}>
      <p className="text-sm text-slate-500">
        with {offer.mentorName} · {offer.duration} min · <b className="text-amber-700">{credits(offer.cost)}</b> · your balance: <b>{balance}</b>
      </p>
      <h3 className="mt-4 text-sm font-semibold text-navy-900">Choose a time slot</h3>
      <div className="mt-2 grid gap-2">
        {slots.map((s) => {
          const open = isSlotAvailable(s, now);
          const label = s.bookingId ? 'Taken' : 'Passed';
          return (
            <button
              key={s.id}
              disabled={!open}
              onClick={() => { setSlotId(s.id); setError(null); }}
              className={`b3d b3d-soft flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm ${slotId === s.id ? 'is-on' : ''}`}
            >
              <span className="font-medium">{fmtDateTime(s.start)}</span>
              {open ? <Badge tone="green">Open</Badge> : <Badge>{label}</Badge>}
            </button>
          );
        })}
      </div>
      {error && <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
      <div className="mt-5 flex justify-end gap-2">
        <button className={btnGhost} onClick={onClose}>Cancel</button>
        <button
          className={btnPrimary}
          onClick={() => {
            if (!slotId) return setError('Please choose a time slot first.');
            const r = book(offer.id, slotId);
            if (r.ok) setDone({ id: r.bookingId!, message: r.message });
            else setError(r.error);
          }}
        >
          Confirm booking
        </button>
      </div>
    </Modal>
  );
}
