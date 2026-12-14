import { ArrowRight, CalendarClock, Coins, Compass, Handshake, Hourglass, ShieldCheck, Trophy } from 'lucide-react';
import { MemberSelect } from '../components/Layout';
import { Avatar, StatusBadge, btnGhost, card } from '../components/ui';
import { ROLL_NUMBER, fmtDateTime } from '../format';
import { getWalletSummary } from '../logic';
import type { Route } from '../router';
import { useStore } from '../store';

export default function Home({ go }: { go: (r: Route) => void }) {
  const { state, currentMemberId, now } = useStore();
  const me = state.members.find((m) => m.id === currentMemberId)!;
  const w = getWalletSummary(state, currentMemberId);
  const upcoming = state.bookings
    .filter((b) => b.status === 'Booked' && (b.learnerId === currentMemberId || b.mentorId === currentMemberId))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .slice(0, 4);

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
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-navy-900 via-navy-800 to-indigo-700 p-6 text-white shadow-card sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-navy-900 shadow-lg" data-testid="roll-number">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Roll No.</span>
            <span className="text-lg font-extrabold tracking-widest sm:text-xl">{ROLL_NUMBER}</span>
          </div>
          <h1 className="mt-5 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Share What You Know. Learn What You Love.</h1>
          <p className="mt-4 max-w-2xl text-base text-indigo-100 sm:text-lg">
            SkillSwap is a peer-to-peer skill exchange for students. Teach something you're good at to <b>earn time credits</b>, then spend those credits to learn from your classmates. No money, just 1-5 credits per session.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button onClick={() => go('marketplace')} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-navy-900 shadow-lg transition hover:bg-indigo-50">
              <Compass size={18} /> Explore the Marketplace <ArrowRight size={16} />
            </button>
            <MemberSelect dark />
            <div className="flex items-center gap-2 rounded-2xl bg-amber-300 px-4 py-2.5 font-bold text-amber-950">
              <Coins size={18} />
              <span className="text-xl leading-none">{w.balance}</span>
              <span className="text-xs font-semibold">credits for {me.name.split(' ')[0]}</span>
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
        {/* upcoming */}
        <div className={`${card} p-6 lg:col-span-2`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-navy-900"><CalendarClock size={18} className="text-indigo-600" /> Upcoming sessions for {me.name.split(' ')[0]}</h2>
            <button className={btnGhost + ' !py-1.5'} onClick={() => go('sessions')}>View all</button>
          </div>
          {upcoming.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">No upcoming sessions yet. Explore the marketplace to book your first one!</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((b) => {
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

        {/* leaderboard */}
        <div className={`${card} p-6`}>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-navy-900"><Trophy size={18} className="text-amber-500" /> Top mentors</h2>
          <ol className="space-y-3">
            {board.map(({ m, sessions, credits }, i) => (
              <li key={m.id} className="flex items-center gap-3">
                <span className="w-4 text-sm font-bold text-slate-400">{i + 1}</span>
                <Avatar member={m} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-navy-900">{m.name}</div>
                  <div className="text-xs text-slate-500">{sessions} completed · {credits} credits earned</div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[11px] text-slate-400">Updates as mentors complete sessions.</p>
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">Current time (live): {now.toLocaleString('en-IN')} · all session rules use this real clock.</p>
    </div>
  );
}
