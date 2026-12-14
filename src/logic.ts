/**
 * SkillSwap business logic — the ONLY place where rules are enforced.
 * Everything here is a pure function: (state, action) -> new state.
 * The UI never changes data directly, and the wallet balance is never stored:
 * it is always derived from the ledger (see getBalance).
 */
import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  type Action,
  type Booking,
  type Member,
  type Offer,
  type OfferInput,
  type Result,
  type Slot,
  type State,
  type Transaction,
  type TxType,
} from './types';

export const INITIAL_CREDITS = 10;
export const STARTING_BASE = 0; // balance = STARTING_BASE + sum(ledger). The 10 starting credits are a ledger entry.
export const MAX_ACTIVE_BOOKINGS = 3;
export const FULL_REFUND_HOURS = 2;
const HOUR = 3600_000;
const MIN = 60_000;

const fail = (error: string): Result => ({ ok: false, error });
const ok = (state: State, message: string, bookingId?: string): Result => ({ ok: true, state, message, bookingId });

/* ------------------------------ helpers ------------------------------ */

export function newId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
  return `${prefix}-${rand}`;
}

const ms = (iso: string) => Date.parse(iso);
const isValidIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));

export function getBalance(state: State, memberId: string): number {
  return STARTING_BASE + state.ledger.filter((t) => t.memberId === memberId).reduce((sum, t) => sum + t.amount, 0);
}

export function getWalletSummary(state: State, memberId: string) {
  const mine = state.ledger.filter((t) => t.memberId === memberId);
  const sum = (types: TxType[]) => mine.filter((t) => types.includes(t.type)).reduce((s, t) => s + t.amount, 0);
  const earned = sum(['INITIAL_GRANT', 'EARNING']);
  const refunded = sum(['REFUND']);
  const spent = -sum(['BOOKING']);
  return { balance: getBalance(state, memberId), earned, refunded, spent };
}

export function refundFor(cost: number, sessionStart: string, now: Date): number {
  const remaining = ms(sessionStart) - now.getTime();
  return remaining >= FULL_REFUND_HOURS * HOUR ? cost : Math.floor(cost / 2);
}

export function overlaps(aStart: string, aDur: number, bStart: string, bDur: number): boolean {
  const as = ms(aStart);
  const bs = ms(bStart);
  return as < bs + bDur * MIN && bs < as + aDur * MIN;
}

export function isSlotAvailable(slot: Slot, now: Date): boolean {
  return slot.bookingId === null && ms(slot.start) > now.getTime();
}

export function getAvailableSlots(offer: Offer, now: Date): Slot[] {
  return offer.slots.filter((s) => isSlotAvailable(s, now)).sort((a, b) => ms(a.start) - ms(b.start));
}

export function activeBookedCount(state: State, learnerId: string): number {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked').length;
}

export function averageRating(offer: Pick<Offer, 'ratingTotal' | 'ratingCount'>): number {
  return offer.ratingCount === 0 ? 0 : offer.ratingTotal / offer.ratingCount;
}

/** Suggests available offers in categories the member has booked before. */
export function getRecommendedOffers(
  state: State,
  memberId: string,
  now: Date,
  limit = 3,
): { categories: Offer['category'][]; offers: Offer[] } {
  const offerById = new Map(state.offers.map((o) => [o.id, o]));
  const catCounts = new Map<Offer['category'], number>();
  const activeOfferIds = new Set<string>();

  for (const b of state.bookings) {
    if (b.learnerId !== memberId) continue;
    const offer = offerById.get(b.offerId);
    if (offer) catCounts.set(offer.category, (catCounts.get(offer.category) ?? 0) + 1);
    if (b.status === 'Booked') activeOfferIds.add(b.offerId);
  }

  if (catCounts.size === 0) return { categories: [], offers: [] };

  const categories = [...catCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([c]) => c);

  const candidates = state.offers.filter(
    (o) =>
      o.mentorId !== memberId &&
      catCounts.has(o.category) &&
      !activeOfferIds.has(o.id) &&
      getAvailableSlots(o, now).length > 0,
  );

  candidates.sort(
    (a, b) =>
      (catCounts.get(b.category) ?? 0) - (catCounts.get(a.category) ?? 0) ||
      averageRating(b) - averageRating(a) ||
      b.ratingCount - a.ratingCount,
  );

  return { categories, offers: candidates.slice(0, limit) };
}

function makeTx(
  id: string,
  memberId: string,
  type: TxType,
  amount: number,
  now: string,
  bookingId: string | null,
  description: string,
): Transaction {
  return { id, memberId, type, amount, createdAt: now, bookingId, description };
}

/* --------------------------- booking validation --------------------------- */

/** Returns an error message, or null if the booking is allowed. */
export function validateBooking(
  state: State,
  p: { offerId: string; slotId: string; learnerId: string },
  now: Date,
): string | null {
  const learner = state.members.find((m) => m.id === p.learnerId);
  if (!learner) return 'Unknown member.';
  const offer = state.offers.find((o) => o.id === p.offerId);
  if (!offer) return 'This skill offer no longer exists.';
  // 6. own offer
  if (offer.mentorId === p.learnerId) return 'You cannot book your own offer.';
  const slot = offer.slots.find((s) => s.id === p.slotId);
  if (!slot) return 'That time slot does not exist.';
  // 3. already booked
  if (slot.bookingId !== null) return 'That slot has already been booked by another learner.';
  // 2. future
  if (ms(slot.start) <= now.getTime()) return 'That slot is in the past. Please choose a future slot.';
  // 1. credits
  const balance = getBalance(state, p.learnerId);
  if (balance < offer.cost)
    return `Not enough credits: this session costs ${offer.cost} but you only have ${balance}.`;
  // 4. max active
  if (activeBookedCount(state, p.learnerId) >= MAX_ACTIVE_BOOKINGS)
    return `You already have ${MAX_ACTIVE_BOOKINGS} active booked sessions. Complete or cancel one first.`;
  // 5. overlap
  const clash = state.bookings.find(
    (b) => b.learnerId === p.learnerId && b.status === 'Booked' && overlaps(b.start, b.duration, slot.start, offer.duration),
  );
  if (clash) return `This time overlaps with your booked session "${clash.skillTitle}" (${clash.id}).`;
  return null;
}

/* ------------------------------ offer validation ------------------------------ */

export function validateOfferInput(input: OfferInput, now: Date): string | null {
  const title = (input.title ?? '').trim();
  if (!title) return 'Skill title cannot be empty.';
  if (title.length > 60) return 'Skill title must be 60 characters or fewer.';
  if (!(CATEGORIES as readonly string[]).includes(input.category)) return 'Please choose a valid category.';
  if (!(LEVELS as readonly string[]).includes(input.level)) return 'Please choose a valid difficulty level.';
  if (!(DURATIONS as readonly number[]).includes(input.duration)) return 'Duration must be 30 or 60 minutes.';
  if (!Number.isInteger(input.cost) || input.cost < 1 || input.cost > 5)
    return 'Credit cost must be a whole number between 1 and 5.';
  if (!Array.isArray(input.slots) || input.slots.length === 0) return 'Add at least one available time slot.';
  for (const s of input.slots) {
    if (!isValidIso(s)) return 'One of the time slots is not a valid date and time.';
    if (ms(s) <= now.getTime()) return 'All time slots must be in the future.';
  }
  const sorted = [...input.slots].sort((a, b) => ms(a) - ms(b));
  for (let i = 1; i < sorted.length; i++) {
    if (overlaps(sorted[i - 1], input.duration, sorted[i], input.duration))
      return 'Two of your time slots overlap or are duplicated. Please space them apart.';
  }
  return null;
}

/* ------------------------------ the reducer ------------------------------ */

export function applyAction(state: State, action: Action): Result {
  switch (action.type) {
    case 'SWITCH_MEMBER': {
      if (!state.members.some((m) => m.id === action.memberId)) return fail('Unknown member.');
      return ok({ ...state, currentMemberId: action.memberId }, 'Switched member.');
    }

    case 'RESET':
      return ok(action.state, 'Demo data has been reset.');

    case 'BOOK': {
      const now = new Date(action.now);
      // Duplicate-protection: an action carrying an already used ID can never apply twice.
      if (state.bookings.some((b) => b.id === action.bookingId) || state.ledger.some((t) => t.id === action.txId))
        return fail('This booking was already processed.');
      const error = validateBooking(state, action, now);
      if (error) return fail(error);
      const offer = state.offers.find((o) => o.id === action.offerId)!;
      const learner = state.members.find((m) => m.id === action.learnerId)!;
      const slot = offer.slots.find((s) => s.id === action.slotId)!;
      const booking: Booking = {
        id: action.bookingId,
        offerId: offer.id,
        slotId: slot.id,
        learnerId: learner.id,
        mentorId: offer.mentorId,
        skillTitle: offer.title,
        mentorName: offer.mentorName,
        learnerName: learner.name,
        start: slot.start,
        duration: offer.duration,
        cost: offer.cost,
        status: 'Booked',
        createdAt: action.now,
        rating: null,
      };
      const tx = makeTx(
        action.txId,
        learner.id,
        'BOOKING',
        -offer.cost,
        action.now,
        booking.id,
        `Booked "${offer.title}" with ${offer.mentorName}`,
      );
      return ok(
        {
          ...state,
          offers: state.offers.map((o) =>
            o.id !== offer.id ? o : { ...o, slots: o.slots.map((s) => (s.id === slot.id ? { ...s, bookingId: booking.id } : s)) },
          ),
          bookings: [...state.bookings, booking],
          ledger: [...state.ledger, tx], // balance changes ONLY through this ledger entry
        },
        `Booking confirmed! ${offer.cost} credit${offer.cost === 1 ? '' : 's'} deducted.`,
        booking.id,
      );
    }

    case 'CANCEL': {
      const now = new Date(action.now);
      const booking = state.bookings.find((b) => b.id === action.bookingId);
      if (!booking) return fail('Booking not found.');
      if (booking.learnerId !== action.memberId) return fail('Only the learner who made this booking can cancel it.');
      if (booking.status === 'Completed') return fail('A completed session cannot be cancelled.');
      if (booking.status === 'Cancelled') return fail('This session is already cancelled.');
      if (ms(booking.start) <= now.getTime()) return fail('This session has already started, so it can no longer be cancelled.');
      if (state.ledger.some((t) => t.type === 'REFUND' && t.bookingId === booking.id) || state.ledger.some((t) => t.id === action.txId))
        return fail('A refund for this booking was already issued.');
      const refund = refundFor(booking.cost, booking.start, now);
      const next: State = {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === booking.id ? { ...b, status: 'Cancelled', cancelledAt: action.now, refund } : b,
        ),
        offers: state.offers.map((o) =>
          o.id !== booking.offerId
            ? o
            : { ...o, slots: o.slots.map((s) => (s.id === booking.slotId && s.bookingId === booking.id ? { ...s, bookingId: null } : s)) },
        ),
        ledger:
          refund > 0
            ? [
                ...state.ledger,
                makeTx(action.txId, booking.learnerId, 'REFUND', refund, action.now, booking.id, `Refund for cancelled "${booking.skillTitle}"`),
              ]
            : state.ledger,
      };
      const kind = refund === booking.cost ? 'Full refund' : 'Late cancellation (50%, rounded down)';
      return ok(next, `Session cancelled. ${kind}: ${refund} credit${refund === 1 ? '' : 's'} returned.`);
    }

    case 'COMPLETE': {
      const now = new Date(action.now);
      const booking = state.bookings.find((b) => b.id === action.bookingId);
      if (!booking) return fail('Booking not found.');
      if (booking.mentorId !== action.memberId) return fail('Only the mentor who owns this offer can complete the session.');
      if (booking.status === 'Cancelled') return fail('A cancelled session can never be completed.');
      if (booking.status === 'Completed') return fail('This session is already completed. Credits were already paid.');
      if (ms(booking.start) > now.getTime()) return fail('This session has not started yet, so it cannot be completed.');
      if (state.ledger.some((t) => t.type === 'EARNING' && t.bookingId === booking.id) || state.ledger.some((t) => t.id === action.txId))
        return fail('Mentor credits for this session were already paid.');
      const tx = makeTx(action.txId, booking.mentorId, 'EARNING', booking.cost, action.now, booking.id, `Taught "${booking.skillTitle}" to ${booking.learnerName}`);
      return ok(
        {
          ...state,
          bookings: state.bookings.map((b) => (b.id === booking.id ? { ...b, status: 'Completed', completedAt: action.now } : b)),
          ledger: [...state.ledger, tx],
        },
        `Session completed. ${booking.cost} credit${booking.cost === 1 ? '' : 's'} added to your wallet.`,
      );
    }

    case 'RATE': {
      const booking = state.bookings.find((b) => b.id === action.bookingId);
      if (!booking) return fail('Booking not found.');
      if (booking.learnerId !== action.memberId) return fail('Only the learner can rate this session.');
      if (booking.status !== 'Completed') return fail('You can only rate a completed session.');
      if (booking.rating !== null) return fail('You have already rated this session.');
      if (!Number.isInteger(action.rating) || action.rating < 1 || action.rating > 5) return fail('Rating must be 1 to 5 stars.');
      return ok(
        {
          ...state,
          bookings: state.bookings.map((b) => (b.id === booking.id ? { ...b, rating: action.rating } : b)),
          offers: state.offers.map((o) =>
            o.id === booking.offerId ? { ...o, ratingTotal: o.ratingTotal + action.rating, ratingCount: o.ratingCount + 1 } : o,
          ),
        },
        'Thanks for your rating!',
      );
    }

    case 'CREATE_OFFER': {
      const now = new Date(action.now);
      const mentor = state.members.find((m) => m.id === action.memberId);
      if (!mentor) return fail('Unknown member.');
      if (state.offers.some((o) => o.id === action.offerId)) return fail('This offer was already created.');
      const error = validateOfferInput(action.input, now);
      if (error) return fail(error);
      const i = action.input;
      const sorted = [...i.slots].sort((a, b) => ms(a) - ms(b));
      const offer: Offer = {
        id: action.offerId,
        title: i.title.trim(),
        mentorId: mentor.id,
        mentorName: mentor.name,
        category: i.category as Offer['category'],
        level: i.level as Offer['level'],
        duration: i.duration as Offer['duration'],
        cost: i.cost,
        ratingTotal: 0,
        ratingCount: 0,
        slots: sorted.map((start, idx) => ({ id: action.slotIds[idx] ?? `${action.offerId}-S${idx + 1}`, start: new Date(start).toISOString(), bookingId: null })),
        createdAt: action.now,
      };
      return ok({ ...state, offers: [offer, ...state.offers] }, `"${offer.title}" is now live in the marketplace.`);
    }
  }
}

export function reducer(state: State, action: Action): State {
  const r = applyAction(state, action);
  return r.ok ? r.state : state;
}

/* ------------------------------ integrity check ------------------------------ */

/** Verifies internal consistency; used for loading stored data and by tests. */
export function isValidState(s: unknown): s is State {
  try {
    const st = s as State;
    if (!st || typeof st !== 'object' || st.version !== 1) return false;
    if (![st.members, st.offers, st.bookings, st.ledger].every(Array.isArray)) return false;
    if (st.members.length < 1) return false;
    const memberIds = new Set<string>();
    for (const m of st.members as Member[]) {
      if (typeof m.id !== 'string' || typeof m.name !== 'string' || typeof m.initials !== 'string' || !Array.isArray(m.skills)) return false;
      memberIds.add(m.id);
    }
    if (!memberIds.has(st.currentMemberId)) return false;
    const offerIds = new Set<string>();
    for (const o of st.offers) {
      if (typeof o.id !== 'string' || typeof o.title !== 'string' || !memberIds.has(o.mentorId)) return false;
      if (!(CATEGORIES as readonly string[]).includes(o.category) || !(LEVELS as readonly string[]).includes(o.level)) return false;
      if (!(DURATIONS as readonly number[]).includes(o.duration)) return false;
      if (!Number.isInteger(o.cost) || o.cost < 1 || o.cost > 5) return false;
      if (!Number.isInteger(o.ratingCount) || o.ratingCount < 0 || !Number.isFinite(o.ratingTotal) || o.ratingTotal < 0) return false;
      if (!Array.isArray(o.slots) || !o.slots.every((x) => typeof x.id === 'string' && isValidIso(x.start))) return false;
      offerIds.add(o.id);
    }
    const bookingIds = new Set<string>();
    for (const b of st.bookings) {
      if (typeof b.id !== 'string' || !offerIds.has(b.offerId) || !memberIds.has(b.learnerId) || !memberIds.has(b.mentorId)) return false;
      if (!['Booked', 'Completed', 'Cancelled'].includes(b.status) || !isValidIso(b.start) || !Number.isInteger(b.cost)) return false;
      bookingIds.add(b.id);
    }
    const txIds = new Set<string>();
    for (const t of st.ledger) {
      if (typeof t.id !== 'string' || txIds.has(t.id) || !memberIds.has(t.memberId) || !Number.isInteger(t.amount)) return false;
      if (!['INITIAL_GRANT', 'BOOKING', 'REFUND', 'EARNING'].includes(t.type) || !isValidIso(t.createdAt)) return false;
      if (t.bookingId !== null && !bookingIds.has(t.bookingId)) return false;
      txIds.add(t.id);
    }
    for (const id of memberIds) if (getBalance(st, id) < 0) return false;
    return true;
  } catch {
    return false;
  }
}
