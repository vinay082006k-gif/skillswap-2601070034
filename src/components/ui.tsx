import {
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  Clock,
  Code2,
  Film,
  Languages,
  Music,
  Palette,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import type { Category, Level, Member } from '../types';

export function Avatar({ member, size = 36 }: { member: Pick<Member, 'initials' | 'hue'> | undefined; size?: number }) {
  return (
    <span
      className="neu-sm inline-flex shrink-0 items-center justify-center rounded-full font-bold text-indigo-600"
      style={{ width: size, height: size, fontSize: size * 0.4, background: 'var(--key)' }}
      aria-hidden
    >
      {(member?.initials ?? '?').slice(0, 1)}
    </span>
  );
}

const tones: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-rose-50 text-rose-700 ring-rose-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
};
export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}

const CATEGORY_ICON: Record<Category, typeof Code2> = {
  Programming: Code2,
  Design: Palette,
  Languages,
  Music,
  Academics: BookOpen,
  Business: Briefcase,
  Photography: Camera,
  'Video Editing': Film,
};

export function CategoryBadge({ category }: { category: Category }) {
  const Icon = CATEGORY_ICON[category];
  return (
    <Badge tone="indigo">
      <Icon size={12} aria-hidden /> {category}
    </Badge>
  );
}

const LEVEL_CFG: Record<Level, { tone: 'green' | 'amber' | 'red'; bars: number }> = {
  Beginner: { tone: 'green', bars: 1 },
  Intermediate: { tone: 'amber', bars: 2 },
  Advanced: { tone: 'red', bars: 3 },
};

export function LevelBadge({ level }: { level: Level }) {
  const { tone, bars } = LEVEL_CFG[level];
  return (
    <Badge tone={tone}>
      <span className="inline-flex items-end gap-[2px]" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-[3px] rounded-full ${i <= bars ? 'bg-current' : 'bg-current opacity-25'}`}
            style={{ height: 4 + i * 2.5 }}
          />
        ))}
      </span>
      {level}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: 'Booked' | 'Completed' | 'Cancelled' }) {
  const Icon = status === 'Booked' ? Clock : status === 'Completed' ? CheckCircle2 : XCircle;
  return (
    <Badge tone={status === 'Booked' ? 'blue' : status === 'Completed' ? 'green' : 'red'}>
      <Icon size={12} aria-hidden /> {status}
    </Badge>
  );
}

export function SlotMeter({ total, open }: { total: number; open: number }) {
  if (open === 0) {
    return (
      <Badge tone="red">
        <XCircle size={12} aria-hidden /> Fully Booked
      </Badge>
    );
  }
  const dots = Math.min(Math.max(total, open), 5);
  const openDots = Math.min(open, dots);
  return (
    <Badge tone="green">
      <span className="inline-flex items-center gap-[3px]" aria-hidden>
        {Array.from({ length: dots }).map((_, i) => (
          <span
            key={i}
            className={`h-1.5 w-1.5 rounded-full ${i < openDots ? 'bg-emerald-500 dark:bg-emerald-300' : 'bg-current opacity-25'}`}
          />
        ))}
      </span>
      {open} open
    </Badge>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
      ))}
    </span>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-lg overflow-y-auto neu rounded-t-3xl p-6 sm:rounded-3xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold text-navy-900">{title}</h2>
          <button onClick={onClose} className="b3d b3d-soft rounded-full p-1.5" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
      <div className="mb-3 rounded-2xl bg-indigo-50 p-3 text-indigo-600">{icon}</div>
      <h3 className="font-semibold text-navy-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const btnPrimary =
  'b3d b3d-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold';
export const btnGhost =
  'b3d b3d-soft inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold';
export const btnDanger =
  'b3d b3d-danger inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold';
export const card = 'neu rounded-3xl';
export const input =
  'neu-in w-full rounded-2xl border-0 bg-transparent px-4 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-200';
