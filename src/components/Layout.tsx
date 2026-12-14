import { ArrowLeftRight, CalendarCheck, Coins, GraduationCap, LayoutDashboard, Moon, RotateCcw, Store, Sun, Users } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { getBalance } from '../logic';
import { ROLL_NUMBER } from '../format';
import type { Route } from '../router';
import { useStore } from '../store';
import { useToast } from './Toast';
import { Avatar, Modal, btnDanger, btnGhost } from './ui';

export const NAV: { route: Route; label: string; icon: typeof Store }[] = [
  { route: 'home', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'marketplace', label: 'Marketplace', icon: Store },
  { route: 'wallet', label: 'My Wallet', icon: Coins },
  { route: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { route: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
];

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('skillswap:theme', dark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
  }, [dark]);
  return { dark, toggle: () => setDark((d) => !d) };
}

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
        <ArrowLeftRight size={19} strokeWidth={2.5} />
      </span>
      <span className={`${compact ? 'hidden min-[460px]:inline ' : ''}text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
        Skill<span className="text-indigo-500">Swap</span>
      </span>
    </span>
  );
}

export function MemberSelect({ dark = false }: { dark?: boolean }) {
  const { state, switchMember, currentMemberId } = useStore();
  const me = state.members.find((m) => m.id === currentMemberId);
  return (
    <label className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${dark ? 'border-white/20 bg-white/10 text-white' : 'border-slate-200 bg-white'}`}>
      <Avatar member={me} size={30} />
      <span className="flex flex-col whitespace-nowrap">
        <span className={`hidden text-[10px] font-semibold uppercase tracking-wider min-[460px]:block ${dark ? 'text-indigo-200' : 'text-slate-400'}`}>Demo member</span>
        <select
          aria-label="Switch demo member"
          value={currentMemberId}
          onChange={(e) => switchMember(e.target.value)}
          className={`-ml-0.5 w-[6.5rem] cursor-pointer truncate bg-transparent text-sm min-[460px]:w-auto font-semibold outline-none ${dark ? 'text-white' : 'text-navy-900'}`}
        >
          {state.members.map((m) => (
            <option key={m.id} value={m.id} className="text-slate-900">
              {m.name}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}

export function Layout({ route, go, children }: { route: Route; go: (r: Route) => void; children: ReactNode }) {
  const { state, currentMemberId, resetDemo, recovered } = useStore();
  const { report, push } = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  const { dark, toggle } = useTheme();
  const balance = getBalance(state, currentMemberId);

  return (
    <div className="min-h-screen lg:pl-64">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-gradient-to-b from-navy-900 to-navy-700 p-5 text-white lg:flex">
        <button onClick={() => go('home')} aria-label="SkillSwap home">
          <Logo light />
        </button>
        <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
          {NAV.map(({ route: r, label, icon: Icon }) => (
            <button
              key={r}
              onClick={() => go(r)}
              aria-current={route === r ? 'page' : undefined}
              className={`b3d b3d-nav flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${route === r ? 'is-on' : ''}`}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="rounded-2xl bg-white/10 p-3 text-xs text-indigo-100">
            <div className="text-[10px] uppercase tracking-wider text-indigo-200">College Roll No.</div>
            <div className="text-base font-bold tracking-wider text-white">{ROLL_NUMBER}</div>
          </div>
          <button onClick={toggle} aria-pressed={dark} className="b3d b3d-nav flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium">
            {dark ? <Sun size={14} /> : <Moon size={14} />} {dark ? 'Light mode' : 'Night mode'}
          </button>
          <button onClick={() => setConfirmReset(true)} className="b3d b3d-nav flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium">
            <RotateCcw size={14} /> Reset Demo
          </button>
        </div>
      </aside>

      {/* top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <span className="lg:hidden">
            <Logo compact />
          </span>
          <span className="hidden items-center gap-2 text-sm text-slate-500 lg:flex">
            <Users size={16} /> Viewing as
          </span>
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <button onClick={() => go('wallet')} className="b3d b3d-gold flex items-center gap-1.5 rounded-2xl px-3 py-2 text-sm font-bold" aria-label={`Balance ${balance} credits`}>
              <Coins size={16} /> {balance}
              <span className="hidden text-xs font-medium sm:inline">credits</span>
            </button>
            <MemberSelect />
            <button onClick={toggle} aria-pressed={dark} aria-label={dark ? 'Switch to light mode' : 'Switch to night mode'} title={dark ? 'Light mode' : 'Night mode'} className="b3d b3d-soft rounded-xl p-2">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => setConfirmReset(true)} className="b3d b3d-soft rounded-xl p-2 lg:hidden" aria-label="Reset demo">
              <RotateCcw size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
        {recovered && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Saved data was damaged, so SkillSwap safely restored the original demo data.
          </div>
        )}
        {children}
      </main>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden" aria-label="Main mobile">
        <div className="grid grid-cols-5">
          {NAV.map(({ route: r, label, icon: Icon }) => (
            <button key={r} onClick={() => go(r)} aria-current={route === r ? 'page' : undefined} className={`b3d b3d-soft m-1 flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold ${route === r ? 'is-on' : ''}`}>
              <Icon size={20} />
              {label.replace('My ', '')}
            </button>
          ))}
        </div>
      </nav>

      {confirmReset && (
        <Modal title="Reset demo data?" onClose={() => setConfirmReset(false)}>
          <p className="text-sm text-slate-600">
            This erases all bookings, transactions, new offers and ratings, and restores the original members (10 credits each), offers and fresh time slots.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setConfirmReset(false)}>
              Keep my data
            </button>
            <button
              className={btnDanger}
              onClick={() => {
                const r = resetDemo();
                setConfirmReset(false);
                r.ok ? push('success', 'Demo reset. Everyone is back to 10 credits.') : report(r);
              }}
            >
              Yes, reset everything
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
