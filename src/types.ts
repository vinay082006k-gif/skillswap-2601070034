export const CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Business',
  'Photography',
  'Video Editing',
] as const;
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const DURATIONS = [30, 60] as const;

export type Category = (typeof CATEGORIES)[number];
export type Level = (typeof LEVELS)[number];
export type Duration = (typeof DURATIONS)[number];

export type Member = {
  id: string;
  name: string;
  initials: string;
  hue: number; // avatar colour
  bio: string;
  skills: string[]; // skills this member teaches
};

export type Slot = {
  id: string;
  start: string; // ISO timestamp
  bookingId: string | null; // null = free, otherwise occupied by that booking
};

export type Offer = {
  id: string;
  title: string;
  mentorId: string;
  mentorName: string;
  category: Category;
  level: Level;
  duration: Duration;
  cost: number; // integer credits, 1-5
  ratingTotal: number; // sum of all star ratings
  ratingCount: number;
  slots: Slot[];
  createdAt: string;
};

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type Booking = {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  mentorName: string;
  learnerName: string;
  start: string; // ISO
  duration: Duration;
  cost: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt?: string;
  completedAt?: string;
  refund?: number;
  rating: number | null;
};

export type TxType = 'INITIAL_GRANT' | 'BOOKING' | 'REFUND' | 'EARNING';

export type Transaction = {
  id: string;
  memberId: string;
  type: TxType;
  amount: number; // signed integer: + credit, - debit
  createdAt: string;
  bookingId: string | null;
  description: string;
};

export type State = {
  version: 1;
  currentMemberId: string;
  members: Member[];
  offers: Offer[];
  bookings: Booking[];
  ledger: Transaction[];
};

export type OfferInput = {
  title: string;
  category: string;
  level: string;
  duration: number;
  cost: number;
  slots: string[]; // ISO timestamps
};

export type Action =
  | { type: 'SWITCH_MEMBER'; memberId: string }
  | { type: 'BOOK'; offerId: string; slotId: string; learnerId: string; now: string; bookingId: string; txId: string }
  | { type: 'CANCEL'; bookingId: string; memberId: string; now: string; txId: string }
  | { type: 'COMPLETE'; bookingId: string; memberId: string; now: string; txId: string }
  | { type: 'RATE'; bookingId: string; memberId: string; rating: number }
  | { type: 'CREATE_OFFER'; memberId: string; input: OfferInput; now: string; offerId: string; slotIds: string[] }
  | { type: 'RESET'; state: State };

export type Result =
  | { ok: true; state: State; message: string; bookingId?: string }
  | { ok: false; error: string };
