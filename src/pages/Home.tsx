import { ArrowRight, CalendarClock, CheckCircle2, Clock, Coins, Compass, Handshake, Hourglass, Medal, ShieldCheck, Sparkles, Star, Trophy } from 'lucide-react';
import { MemberSelect } from '../components/Layout';
import { SessionsCalendar } from '../components/SessionsCalendar';
import { Avatar, CategoryBadge, LevelBadge, SlotMeter, btnGhost, btnPrimary, card } from '../components/ui';
import { ROLL_NUMBER } from '../format';
import { averageRating, getAvailableSlots, getRecommendedOffers, getWalletSummary } from '../logic';
import type { Route } from '../router';
import { useStore } from '../store';

export default function Home({ go }: { go: (r: Route) => void }) {
  const { state, currentMemberId, now } = useStore();
  const me = state.members.find((m) => m.id === currentMemberId)!;
  const w = getWalletSummary(state, currentMemberId);
  const recs = getRecommendedOffers(state, currentMemberId, now, 3);

  const board = state.members
    .map((m) => {
      const done = state.bookings.filter((b) => b.mentorId === m.id && b.status === 'Completed');
      return { m, sessions: done.length, credits: done.reduce((s, b) => s + b.cost, 0) };
    })
    .sort((a, b) => b.sessions - a.sessions || b.credits - a.credits || a.m.name.localeCompare(b.m.name))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* hero */}
      <section className="peach-panel relative overflow-hidden rounded-[2rem] p-6 text-navy-900 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-white/30 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 neu rounded-full px-4 py-2 text-navy-900" data-testid="roll-number">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Roll No.</span>
            <span className="text-lg font-bold tracking-widest sm:text-xl">{ROLL_NUMBER}</span>
          </div>
          <h1 className="mt-5 max-w-2xl font-serif text-4xl font-normal leading-[1.08] tracking-tight sm:text-6xl">
            Share What You Know.{' '}
            <span className="italic text-[#d94e1f] dark:text-[#ffb469]">Learn What You Love.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-navy-700 sm:text-lg">
            SkillSwap is a peer-to-peer skill exchange for students. Teach something you're good at to <b>earn time credits</b>, then spend those credits to learn from your classmates. No money, just 1-5 credits per session.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button onClick={() => go('marketplace')} className="b3d b3d-soft inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold">
              <Compass size={18} /> Explore the Marketplace <ArrowRight size={16} />
            </button>
            <MemberSelect />
            <div className="flex items-center gap-2 neu rounded-2xl px-4 py-2.5 font-bold text-indigo-700" title={`${w.balance} credits for ${me.name}`}>
              <Coins size={18} />
              <span className="text-xl leading-none">{w.balance}</span>
              <span className="text-xs font-semibold">credits · {me.name.split(' ')[0]}</span>
            </div>
          </div>
        </div>
      </section>

      {/* how it works */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Handshake, t: '1. Teach to earn', d: 'Create an offer in the Mentor Desk. When a session is completed you earn its credits.' },
          { icon: Hourglass, t: '2. Spend to learn', d: 'Book a slot in the marketplace. Credits are held immediately; cancel early for a full refund.' },
          { icon: ShieldCheck, t: '3. Fair by design', d: 'Every credit movement is recorded in a ledger, so balances are always provable.' },
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className={`${card} p-5`}>
            <div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Icon size={20} />
            </div>
            <h3 className="font-bold text-navy-900">{t}</h3>
            <p className="mt-1 text-sm text-slate-500">{d}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        {/* upcoming sessions calendar */}
        <div className={`${card} p-6 lg:col-span-2`}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold text-navy-900">
              <CalendarClock size={18} className="text-indigo-600" /> Upcoming sessions calendar
            </h2>
            <button className={btnGhost + ' !py-1.5'} onClick={() => go('sessions')}>View all</button>
          </div>
          <SessionsCalendar bookings={state.bookings} currentMemberId={currentMemberId} now={now} />
        </div>

        {/* leaderboard */}
        <div className={`${card} p-6`}>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-navy-900"><Trophy size={18} className="text-amber-500" /> Top mentors</h2>
          <ol className="space-y-3">
            {(() => {
              const maxSessions = Math.max(1, ...board.map((x) => x.sessions));
              const medalColor = ['text-amber-500', 'text-slate-400', 'text-amber-700'];
              return board.map(({ m, sessions, credits: earned }, i) => (
                <li key={m.id} className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <span className="flex w-5 justify-center text-sm font-bold text-slate-400" aria-label={`Rank ${i + 1}`}>
                      {i < 3 ? <Medal size={16} className={medalColor[i]} /> : i + 1}
                    </span>
                    <Avatar member={m} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-navy-900">{m.name}</div>
                      <div className="flex items-center gap-3 text-xs text-slate-500" title={`${sessions} completed sessions, ${earned} credits earned`}>
                        <span className="inline-flex items-center gap-1"><CheckCircle2 size={12} className="text-emerald-600" /> {sessions}</span>
                        <span className="inline-flex items-center gap-1"><Coins size={12} className="text-amber-500" /> {earned}</span>
                      </div>
                    </div>
                  </div>
                  <div className="ml-8 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600 transition-all"
                      style={{ width: `${sessions === 0 ? 0 : Math.max(12, Math.round((sessions / maxSessions) * 100))}%` }}
                    />
                  </div>
                </li>
              ));
            })()}
          </ol>
          <p className="mt-4 text-[11px] text-slate-400">Updates as mentors complete sessions.</p>
        </div>
      </section>

      {/* recommended offers */}
      <section className={`${card} p-6`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-navy-900">
              <Sparkles size={18} className="text-indigo-600" /> Recommended for {me.name.split(' ')[0]}
            </h2>
            <p className="text-xs text-slate-500">
              {recs.categories.length > 0
                ? `Based on your previous bookings in ${recs.categories.join(', ')}.`
                : 'Book your first session to unlock personalized skill suggestions based on your favorite categories.'}
            </p>
          </div>
          <button className={btnGhost + ' !py-1.5'} onClick={() => go('marketplace')}>
            Browse all <ArrowRight size={14} />
          </button>
        </div>

        {recs.offers.length === 0 ? (
          <div className="neu-in flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 text-sm text-slate-500">
            <span>
              {recs.categories.length > 0
                ? 'You have already explored all open offers in your booked categories. Try a new category in the marketplace!'
                : 'No recommendations yet — once you book a session, similar skills in that category will appear here.'}
            </span>
            <button className={btnPrimary + ' !py-2'} onClick={() => go('marketplace')}>Explore skills</button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs.offers.map((o) => {
              const mentor = state.members.find((m) => m.id === o.mentorId);
              const free = getAvailableSlots(o, now).length;
              return (
                <article key={o.id} className="neu-in flex flex-col rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge category={o.category} />
                    <LevelBadge level={o.level} />
                  </div>
                  <h3 className="mt-2.5 font-bold text-navy-900">{o.title}</h3>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                    <Avatar member={mentor} size={22} /> {o.mentorName}
                  </div>
                  <div className="mt-3 flex items-center gap-3 text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1 text-indigo-700" title={`${o.cost} credits`}><Coins size={13} /> {o.cost}</span>
                    <span className="inline-flex items-center gap-1" title={`${o.duration} minutes`}><Clock size={13} /> {o.duration}m</span>
                    <span className="ml-auto inline-flex items-center gap-1">
                      <Star size={12} className="fill-amber-400 text-amber-400" />
                      {o.ratingCount ? averageRating(o).toFixed(1) : 'New'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between pt-1">
                    <SlotMeter total={o.slots.length} open={free} />
                    <button className={btnPrimary + ' !px-3 !py-1.5 !text-xs'} onClick={() => go('marketplace')}>
                      Book <ArrowRight size={13} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-center text-xs text-slate-400">Current time (live): {now.toLocaleString('en-IN')} · all session rules use this real clock.</p>
    </div>
  );
}
