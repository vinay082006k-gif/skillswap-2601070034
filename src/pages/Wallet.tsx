import { ArrowDownLeft, ArrowUpRight, Award, Coins, Download, Gift, ReceiptText, ShieldCheck, TrendingDown, TrendingUp, Undo2 } from 'lucide-react';
import { Badge, EmptyState, btnGhost, card } from '../components/ui';
import { fmtShort } from '../format';
import { getWalletSummary } from '../logic';
import { useStore } from '../store';
import type { TxType } from '../types';

const typeInfo: Record<TxType, { label: string; tone: 'green' | 'red' | 'amber' | 'indigo'; icon: typeof Gift }> = {
  INITIAL_GRANT: { label: 'Initial grant', tone: 'indigo', icon: Gift },
  BOOKING: { label: 'Booking deduction', tone: 'red', icon: ArrowUpRight },
  REFUND: { label: 'Cancellation refund', tone: 'amber', icon: Undo2 },
  EARNING: { label: 'Mentor earning', tone: 'green', icon: Award },
};

export default function Wallet() {
  const { state, currentMemberId } = useStore();
  const me = state.members.find((m) => m.id === currentMemberId)!;
  const w = getWalletSummary(state, currentMemberId);
  const txs = state.ledger.filter((t) => t.memberId === currentMemberId).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id.localeCompare(a.id));
  const reconciled = w.earned + w.refunded - w.spent === w.balance;

  const exportCsv = () => {
    const esc = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Transaction ID', 'Member ID', 'Type', 'Amount', 'Date/Time (ISO)', 'Booking ID', 'Description'], ...txs.map((t) => [t.id, t.memberId, t.type, t.amount, t.createdAt, t.bookingId, t.description])];
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `skillswap-ledger-${me.id}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Wallet</h1>
          <p className="text-sm text-slate-500">{me.name}'s time credits. The balance is always calculated from the ledger below.</p>
        </div>
        <button className={btnGhost} onClick={exportCsv} disabled={txs.length === 0}><Download size={16} /> Export CSV</button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="peach-panel rounded-3xl p-5 text-navy-900 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-800"><Coins size={14} /> Available balance</div>
          <div className="mt-1 text-5xl font-bold" data-testid="balance">{w.balance}</div>
          <div className="text-sm text-indigo-800">credits</div>
        </div>
        <Stat icon={<TrendingUp size={18} />} label="Total earned" value={w.earned} hint="Initial grant + mentor earnings" tone="text-emerald-600" />
        <Stat icon={<TrendingDown size={18} />} label="Total spent" value={w.spent} hint="Booking deductions" tone="text-rose-600" />
        <Stat icon={<Undo2 size={18} />} label="Refunded" value={w.refunded} hint="Cancellation refunds" tone="text-amber-600" />
      </section>

      {/* visual credit flow bar */}
      {(() => {
        const totalFlow = Math.max(1, w.earned + w.refunded + w.spent);
        const pEarned = Math.round((w.earned / totalFlow) * 100);
        const pRefund = Math.round((w.refunded / totalFlow) * 100);
        const pSpent = Math.max(0, 100 - pEarned - pRefund);
        return (
          <div className={`${card} space-y-2.5 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                <ShieldCheck size={16} className={reconciled ? 'text-emerald-600' : 'text-rose-600'} />
                {reconciled ? 'Ledger reconciled' : 'Mismatch!'}: {w.earned} + {w.refunded} − {w.spent} = <b>{w.balance}</b>
              </span>
              <span className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Earned ({w.earned})</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> Refunded ({w.refunded})</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400" /> Spent ({w.spent})</span>
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden>
              {w.earned > 0 && <div className="bg-emerald-500 transition-all" style={{ width: `${pEarned}%` }} />}
              {w.refunded > 0 && <div className="bg-amber-400 transition-all" style={{ width: `${pRefund}%` }} />}
              {w.spent > 0 && <div className="bg-rose-400 transition-all" style={{ width: `${pSpent}%` }} />}
            </div>
          </div>
        );
      })()}

      <section className={`${card} overflow-hidden`}>
        <h2 className="border-b border-slate-100 px-5 py-4 font-bold text-navy-900">Transaction history ({txs.length})</h2>
        {txs.length === 0 ? (
          <div className="p-6"><EmptyState icon={<ReceiptText size={24} />} title="No transactions yet" text="Your ledger will fill up as you book and teach." /></div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr><th className="px-5 py-3">Transaction</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">Description</th><th className="px-3 py-3">Date & time</th><th className="px-3 py-3">Booking</th><th className="px-5 py-3 text-right">Credits</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {txs.map((t) => {
                    const info = typeInfo[t.type];
                    const Icon = info.icon;
                    return (
                      <tr key={t.id}>
                        <td className="px-5 py-3 font-mono text-xs">{t.id}</td>
                        <td className="px-3 py-3"><Badge tone={info.tone}><Icon size={12} aria-hidden /> {info.label}</Badge></td>
                        <td className="px-3 py-3 text-slate-600">{t.description}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-500">{fmtShort(t.createdAt)}</td>
                        <td className="px-3 py-3 font-mono text-xs">{t.bookingId ?? '—'}</td>
                        <td className={`px-5 py-3 text-right font-bold ${t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{t.amount > 0 ? '+' : ''}{t.amount}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-100 md:hidden">
              {txs.map((t) => (
                <li key={t.id} className="flex items-start gap-3 px-4 py-3">
                  <span className={`mt-0.5 rounded-full p-1.5 ${t.amount >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{t.amount >= 0 ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-navy-900">{typeInfo[t.type].label}</div>
                    <div className="text-xs text-slate-500">{t.description}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{fmtShort(t.createdAt)} · {t.id}{t.bookingId ? ` · ${t.bookingId}` : ''}</div>
                  </div>
                  <b className={t.amount >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{t.amount > 0 ? '+' : ''}{t.amount}</b>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, label, value, hint, tone }: { icon: React.ReactNode; label: string; value: number; hint: string; tone: string }) {
  return (
    <div className={`${card} p-5`}>
      <div className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${tone}`}>{icon} {label}</div>
      <div className="mt-2 text-3xl font-bold text-navy-900">{value}</div>
      <div className="text-xs text-slate-500">{hint}</div>
    </div>
  );
}
