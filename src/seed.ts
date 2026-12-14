import { INITIAL_CREDITS } from './logic';
import type { Category, Duration, Level, Member, Offer, State, Transaction } from './types';

export const MEMBERS: Member[] = [
  { id: 'm1', name: 'Aarav Mehta', initials: 'AM', hue: 235, bio: 'Final-year CS student who loves web dev.', skills: ['React', 'Python', 'Data Structures'] },
  { id: 'm2', name: 'Priya Nair', initials: 'PN', hue: 330, bio: 'Design student and UI/UX enthusiast.', skills: ['Figma', 'Logo Design'] },
  { id: 'm3', name: 'Rohan Das', initials: 'RD', hue: 160, bio: 'Polyglot and language club president.', skills: ['Spanish', 'IELTS Speaking', 'Video Editing'] },
  { id: 'm4', name: 'Sneha Kulkarni', initials: 'SK', hue: 28, bio: 'Maths topper and weekend guitarist.', skills: ['Guitar', 'Calculus'] },
  { id: 'm5', name: 'Kabir Singh', initials: 'KS', hue: 275, bio: 'Startup club lead and spreadsheet nerd.', skills: ['Pitch Decks', 'Excel'] },
  { id: 'm6', name: 'Ananya Iyer', initials: 'AI', hue: 195, bio: 'Photography club member and video editor.', skills: ['Portrait Photography', 'Lightroom', 'Reels Editing'] },
];

type OfferSpec = {
  id: string;
  title: string;
  mentor: string;
  category: Category;
  level: Level;
  duration: Duration;
  cost: number;
  avg: number;
  count: number;
  /** [days from today, hour, minute] — or minutes from now when given as number */
  slots: Array<[number, number, number] | number>;
};

// Slot entries given as a plain number are "minutes from now" (handy for live demos).
const SPECS: OfferSpec[] = [
  { id: 'o1', title: 'React Basics for Beginners', mentor: 'm1', category: 'Programming', level: 'Beginner', duration: 60, cost: 3, avg: 4.8, count: 24, slots: [[1, 17, 0], [3, 11, 0], [5, 16, 0]] },
  { id: 'o2', title: 'Python for Data Analysis', mentor: 'm1', category: 'Programming', level: 'Intermediate', duration: 60, cost: 4, avg: 4.6, count: 15, slots: [[2, 15, 0], [4, 18, 0]] },
  { id: 'o3', title: 'Figma UI Design Crash Course', mentor: 'm2', category: 'Design', level: 'Beginner', duration: 60, cost: 3, avg: 4.9, count: 31, slots: [[1, 10, 0], [2, 14, 0], [6, 12, 0]] },
  { id: 'o4', title: 'Logo Design Principles', mentor: 'm2', category: 'Design', level: 'Intermediate', duration: 30, cost: 2, avg: 4.5, count: 12, slots: [300, [3, 16, 30], [7, 10, 0]] },
  { id: 'o5', title: 'Conversational Spanish', mentor: 'm3', category: 'Languages', level: 'Beginner', duration: 30, cost: 2, avg: 4.7, count: 18, slots: [360, [2, 19, 0], [4, 19, 0]] },
  { id: 'o6', title: 'IELTS Speaking Practice', mentor: 'm3', category: 'Languages', level: 'Intermediate', duration: 60, cost: 4, avg: 4.4, count: 9, slots: [[3, 9, 30], [5, 9, 30]] },
  { id: 'o7', title: 'Acoustic Guitar Basics', mentor: 'm4', category: 'Music', level: 'Beginner', duration: 60, cost: 3, avg: 4.8, count: 27, slots: [60, [1, 18, 30], [4, 17, 0], [6, 17, 0]] },
  { id: 'o8', title: 'Calculus Problem Solving', mentor: 'm4', category: 'Academics', level: 'Advanced', duration: 60, cost: 5, avg: 4.3, count: 7, slots: [] },
  { id: 'o9', title: 'Startup Pitch Deck Review', mentor: 'm5', category: 'Business', level: 'Intermediate', duration: 30, cost: 2, avg: 4.6, count: 11, slots: [[2, 12, 0], [5, 12, 0]] },
  { id: 'o10', title: 'Excel for Business Analytics', mentor: 'm5', category: 'Business', level: 'Beginner', duration: 30, cost: 1, avg: 4.2, count: 20, slots: [3, 90, [3, 15, 0]] },
  { id: 'o11', title: 'Portrait Photography Tips', mentor: 'm6', category: 'Photography', level: 'Beginner', duration: 30, cost: 1, avg: 4.9, count: 14, slots: [95, [2, 8, 0], [6, 8, 0]] },
  { id: 'o12', title: 'Lightroom Editing Workflow', mentor: 'm6', category: 'Photography', level: 'Advanced', duration: 60, cost: 5, avg: 4.7, count: 6, slots: [] },
  { id: 'o13', title: 'Video Editing with DaVinci Resolve', mentor: 'm3', category: 'Video Editing', level: 'Intermediate', duration: 60, cost: 4, avg: 4.5, count: 10, slots: [[4, 14, 0], [7, 14, 0]] },
  { id: 'o14', title: 'Reels & Shorts Editing', mentor: 'm6', category: 'Video Editing', level: 'Beginner', duration: 30, cost: 2, avg: 4.8, count: 16, slots: [[1, 20, 0], [3, 20, 0], [5, 20, 0]] },
  { id: 'o15', title: 'Data Structures Interview Prep', mentor: 'm1', category: 'Programming', level: 'Advanced', duration: 60, cost: 5, avg: 4.5, count: 8, slots: [[2, 20, 0], [6, 19, 0]] },
];

function slotDate(now: Date, spec: [number, number, number] | number): string {
  if (typeof spec === 'number') {
    const d = new Date(now.getTime() + spec * 60_000);
    d.setSeconds(0, 0);
    return d.toISOString();
  }
  const [days, h, m] = spec;
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

/** Builds fresh demo data relative to the real current date/time. */
export function createSeedState(now: Date = new Date()): State {
  const iso = now.toISOString();
  const offers: Offer[] = SPECS.map((s) => {
    const mentor = MEMBERS.find((m) => m.id === s.mentor)!;
    return {
      id: s.id,
      title: s.title,
      mentorId: mentor.id,
      mentorName: mentor.name,
      category: s.category,
      level: s.level,
      duration: s.duration,
      cost: s.cost,
      ratingTotal: Math.round(s.avg * s.count),
      ratingCount: s.count,
      slots: s.slots.map((sp, i) => ({ id: `${s.id}-S${i + 1}`, start: slotDate(now, sp), bookingId: null })),
      createdAt: iso,
    };
  });
  const ledger: Transaction[] = MEMBERS.map((m) => ({
    id: `TX-INIT-${m.id.toUpperCase()}`,
    memberId: m.id,
    type: 'INITIAL_GRANT',
    amount: INITIAL_CREDITS,
    createdAt: iso,
    bookingId: null,
    description: 'Welcome bonus: initial credit grant',
  }));
  return { version: 1, currentMemberId: 'm1', members: MEMBERS.map((m) => ({ ...m, skills: [...m.skills] })), offers, bookings: [], ledger };
}
