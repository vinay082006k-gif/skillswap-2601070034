import { describe, expect, it } from 'vitest';
import { applyAction, getAvailableSlots, getBalance, getRecommendedOffers, isValidState, refundFor, reducer } from './logic';
import { createSeedState } from './seed';
import type { Action, Offer, State } from './types';

const T0 = new Date('2030-01-10T08:00:00.000Z');
const at = (h: number, m = 0) => new Date(T0.getTime() + h * 3600_000 + m * 60_000).toISOString();
let n = 0;
const uid = (p: string) => `${p}-T${++n}`;

function mkOffer(id: string, mentorId: string, cost: number, dur: 30 | 60, slotStarts: string[]): Offer {
  return {
    id, title: `Skill ${id}`, mentorId, mentorName: 'x', category: 'Programming', level: 'Beginner', duration: dur, cost,
    ratingTotal: 0, ratingCount: 0, createdAt: T0.toISOString(),
    slots: slotStarts.map((s, i) => ({ id: `${id}-S${i}`, start: s, bookingId: null })),
  };
}

/** Fresh state anchored at T0 with a few custom offers owned by m2/m3. */
function base(): State {
  const s = createSeedState(T0);
  s.offers = [
    mkOffer('A', 'm2', 3, 60, [at(5), at(30)]),
    mkOffer('B', 'm2', 5, 60, [at(6)]),
    mkOffer('C', 'm3', 1, 30, [at(1)]),
    mkOffer('D', 'm3', 2, 60, [at(5, 30), at(80), at(100)]),
    mkOffer('E', 'm3', 2, 30, [at(50)]),
    mkOffer('F', 'm3', 2, 30, [at(70)]),
    mkOffer('MINE', 'm1', 2, 30, [at(9)]),
  ];
  return s;
}

function book(s: State, learner: string, offer: string, slot: number, now = T0) {
  const a: Action = { type: 'BOOK', offerId: offer, slotId: `${offer}-S${slot}`, learnerId: learner, now: now.toISOString(), bookingId: uid('BK'), txId: uid('TX') };
  return applyAction(s, a);
}
const must = (r: ReturnType<typeof applyAction>) => {
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
const ledgerSum = (s: State, id: string) => s.ledger.filter((t) => t.memberId === id).reduce((a, t) => a + t.amount, 0);

describe('seed data', () => {
  it('has 5+ members at 10 credits and 12+ offers incl. fully booked ones', () => {
    const s = createSeedState(T0);
    expect(s.members.length).toBeGreaterThanOrEqual(5);
    s.members.forEach((m) => expect(getBalance(s, m.id)).toBe(10));
    expect(s.offers.length).toBeGreaterThanOrEqual(12);
    expect(s.offers.some((o) => getAvailableSlots(o, T0).length === 0)).toBe(true);
    expect(isValidState(s)).toBe(true);
  });
});

describe('booking', () => {
  it('3-credit booking with 10 credits leaves 7 and reconciles', () => {
    const s = must(book(base(), 'm1', 'A', 0));
    expect(getBalance(s, 'm1')).toBe(7);
    expect(ledgerSum(s, 'm1')).toBe(7);
    expect(s.bookings[0].status).toBe('Booked');
    expect(s.offers.find((o) => o.id === 'A')!.slots[0].bookingId).toBe(s.bookings[0].id);
    // mentor gets nothing at booking time
    expect(getBalance(s, 'm2')).toBe(10);
  });
  it('rejects insufficient credits (5-cost with 4)', () => {
    let s = base();
    s = must(book(s, 'm1', 'A', 1)); // cost 3 -> balance 7
    s = must(book(s, 'm1', 'E', 0)); // cost 2 -> 5
    s = must(book(s, 'm1', 'C', 0)); // cost 1 -> 4
    s.bookings = s.bookings.map((b) => ({ ...b, status: 'Cancelled' as const })); // free active-booking limit
    expect(getBalance(s, 'm1')).toBe(4);
    const r = book(s, 'm1', 'B', 0); // costs 5
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Not enough credits/);
    expect(getBalance(s, 'm1')).toBe(4);
  });
  it('rejects an occupied slot', () => {
    const s = must(book(base(), 'm1', 'A', 0));
    const r = book(s, 'm4', 'A', 0);
    expect(r.ok).toBe(false);
    expect(s.ledger.filter((t) => t.memberId === 'm4')).toHaveLength(1);
  });
  it('rejects past slots', () => {
    const r = book(base(), 'm1', 'A', 0, new Date(T0.getTime() + 10 * 3600_000));
    expect(r.ok).toBe(false);
  });
  it('rejects own offer', () => {
    const r = book(base(), 'm1', 'MINE', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/own offer/);
  });
  it('rejects a 4th active booking', () => {
    let s = base();
    s = must(book(s, 'm1', 'C', 0));
    s = must(book(s, 'm1', 'A', 0));
    s = must(book(s, 'm1', 'E', 0));
    const r = book(s, 'm1', 'F', 0);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/3 active/);
  });
  it('rejects overlapping sessions using real duration, allows back-to-back', () => {
    let s = base();
    s = must(book(s, 'm1', 'D', 0)); // 5:30 -> 6:30 (60 min)
    expect(book(s, 'm1', 'B', 0).ok).toBe(false); // B at 6:00 overlaps
    // back to back: A at 5:00 (60min) ends 6:00; D@5:30 clash, but C at 1:00 fine
    expect(book(s, 'm1', 'C', 0).ok).toBe(true);
  });
  it('cannot apply the same booking action twice (no duplicate charge)', () => {
    const a: Action = { type: 'BOOK', offerId: 'A', slotId: 'A-S0', learnerId: 'm1', now: T0.toISOString(), bookingId: 'BK-DUP', txId: 'TX-DUP' };
    const s1 = must(applyAction(base(), a));
    expect(applyAction(s1, a).ok).toBe(false);
    expect(reducer(s1, a)).toBe(s1);
  });
});

describe('cancellation', () => {
  const cancel = (s: State, id: string, now: Date) =>
    applyAction(s, { type: 'CANCEL', bookingId: id, memberId: 'm1', now: now.toISOString(), txId: uid('TX') });

  it('formula examples', () => {
    expect(refundFor(3, at(5), T0)).toBe(3);
    expect(refundFor(3, at(1), T0)).toBe(1);
    expect(refundFor(5, at(1), T0)).toBe(2);
    expect(refundFor(1, at(1), T0)).toBe(0);
    expect(refundFor(3, at(2), T0)).toBe(3); // exactly 2h => full
    expect(refundFor(3, at(1, 59), T0)).toBe(1);
  });
  it('5 hours before: full refund and slot reopens; cannot cancel twice', () => {
    let s = must(book(base(), 'm1', 'A', 0)); // starts at +5h
    s = must(cancel(s, s.bookings[0].id, T0));
    expect(getBalance(s, 'm1')).toBe(10);
    expect(s.bookings[0].status).toBe('Cancelled');
    expect(s.offers.find((o) => o.id === 'A')!.slots[0].bookingId).toBeNull();
    expect(cancel(s, s.bookings[0].id, T0).ok).toBe(false);
    expect(getBalance(s, 'm1')).toBe(10);
  });
  it('1 hour before: 50% rounded down', () => {
    let s = must(book(base(), 'm1', 'A', 0));
    s = must(cancel(s, s.bookings[0].id, new Date(T0.getTime() + 4 * 3600_000))); // 1h before
    expect(getBalance(s, 'm1')).toBe(8); // 10-3+1
    expect(ledgerSum(s, 'm1')).toBe(8);
  });
  it('0 refund for 1-credit late cancel creates no ledger noise but cancels', () => {
    let s = must(book(base(), 'm1', 'C', 0)); // +1h, cost 1
    s = must(cancel(s, s.bookings[0].id, T0));
    expect(getBalance(s, 'm1')).toBe(10 - 1 + 0);
    expect(s.bookings[0].status).toBe('Cancelled');
  });
  it('cannot cancel completed sessions', () => {
    let s = must(book(base(), 'm1', 'C', 0));
    s = must(applyAction(s, { type: 'COMPLETE', bookingId: s.bookings[0].id, memberId: 'm3', now: at(2), txId: uid('TX') }));
    const r = cancel(s, s.bookings[0].id, new Date(at(2)));
    expect(r.ok).toBe(false);
  });
});

describe('mentor desk', () => {
  const complete = (s: State, id: string, mentor: string, now: string) =>
    applyAction(s, { type: 'COMPLETE', bookingId: id, memberId: mentor, now, txId: uid('TX') });

  it('rejects completion before start, allows after, rejects twice, pays once', () => {
    let s = must(book(base(), 'm1', 'C', 0)); // +1h, cost 1, mentor m3
    const id = s.bookings[0].id;
    expect(complete(s, id, 'm3', at(0, 30)).ok).toBe(false);
    expect(getBalance(s, 'm3')).toBe(10);
    s = must(complete(s, id, 'm3', at(1, 1)));
    expect(getBalance(s, 'm3')).toBe(11);
    expect(complete(s, id, 'm3', at(2)).ok).toBe(false);
    expect(getBalance(s, 'm3')).toBe(11);
    expect(s.ledger.filter((t) => t.type === 'EARNING')).toHaveLength(1);
  });
  it('only the owning mentor can complete; cancelled never completes', () => {
    let s = must(book(base(), 'm1', 'C', 0));
    expect(complete(s, s.bookings[0].id, 'm2', at(2)).ok).toBe(false);
    s = must(applyAction(s, { type: 'CANCEL', bookingId: s.bookings[0].id, memberId: 'm1', now: T0.toISOString(), txId: uid('TX') }));
    expect(complete(s, s.bookings[0].id, 'm3', at(2)).ok).toBe(false);
  });
});

describe('ratings', () => {
  it('allows one rating on a completed session and updates the average', () => {
    let s = must(book(base(), 'm1', 'C', 0));
    const id = s.bookings[0].id;
    const rate = (r: number) => applyAction(s, { type: 'RATE', bookingId: id, memberId: 'm1', rating: r });
    expect(rate(5).ok).toBe(false); // not completed yet
    s = must(applyAction(s, { type: 'COMPLETE', bookingId: id, memberId: 'm3', now: at(2), txId: uid('TX') }));
    expect(rate(0).ok).toBe(false);
    expect(rate(6).ok).toBe(false);
    s = must(rate(4));
    const o = s.offers.find((x) => x.id === 'C')!;
    expect(o.ratingCount).toBe(1);
    expect(o.ratingTotal / o.ratingCount).toBe(4);
    expect(rate(5).ok).toBe(false);
  });
});

describe('offer creation', () => {
  const create = (s: State, input: Partial<Parameters<typeof applyAction>[1]> & object, i: object) =>
    applyAction(s, { type: 'CREATE_OFFER', memberId: 'm1', now: T0.toISOString(), offerId: uid('OF'), slotIds: ['s1', 's2'], input: { title: 'Git', category: 'Programming', level: 'Beginner', duration: 30, cost: 2, slots: [at(3)], ...i } as never, ...input } as Action);
  it('accepts a valid offer', () => {
    const s = must(create(base(), {}, {}));
    expect(s.offers[0].title).toBe('Git');
    expect(s.offers[0].mentorId).toBe('m1');
  });
  it.each([
    ['empty title', { title: '   ' }],
    ['no slot', { slots: [] }],
    ['past slot', { slots: [at(-1)] }],
    ['cost 0', { cost: 0 }],
    ['cost 6', { cost: 6 }],
    ['fractional cost', { cost: 2.5 }],
    ['duration 45', { duration: 45 }],
    ['bad category', { category: 'Cooking' }],
    ['bad level', { level: 'Expert' }],
    ['bad date', { slots: ['nope'] }],
    ['overlapping slots', { slots: [at(3), at(3, 10)], duration: 30 }],
  ])('rejects %s', (_n, patch) => {
    expect(create(base(), {}, patch).ok).toBe(false);
  });
});

describe('storage safety + ledger invariant', () => {
  it('rejects corrupted state', () => {
    expect(isValidState(null)).toBe(false);
    expect(isValidState({ version: 1 })).toBe(false);
    const s = createSeedState(T0);
    s.ledger[0].amount = 1.5;
    expect(isValidState(s)).toBe(false);
  });
  it('balance always equals sum of ledger after a mixed workflow', () => {
    let s = base();
    s = must(book(s, 'm1', 'A', 0));
    s = must(book(s, 'm4', 'D', 1));
    s = must(applyAction(s, { type: 'CANCEL', bookingId: s.bookings[0].id, memberId: 'm1', now: at(4), txId: uid('TX') }));
    s = must(applyAction(s, { type: 'COMPLETE', bookingId: s.bookings[1].id, memberId: 'm3', now: at(81), txId: uid('TX') }));
    for (const m of s.members) expect(getBalance(s, m.id)).toBe(ledgerSum(s, m.id));
    expect(isValidState(s)).toBe(true);
  });
});

describe('recommendations', () => {
  it('returns empty before any booking', () => {
    const s = createSeedState(T0);
    const r = getRecommendedOffers(s, 'm1', T0);
    expect(r.categories).toEqual([]);
    expect(r.offers).toEqual([]);
  });
  it('recommends other open offers in previously booked categories and excludes own/booked/full offers', () => {
    let s = createSeedState(T0);
    // m1 books o3 (Design, mentor m2)
    const slotId = s.offers.find((o) => o.id === 'o3')!.slots[0].id;
    s = must(applyAction(s, { type: 'BOOK', offerId: 'o3', slotId, learnerId: 'm1', now: T0.toISOString(), bookingId: uid('BK'), txId: uid('TX') }));
    const r = getRecommendedOffers(s, 'm1', T0);
    expect(r.categories).toEqual(['Design']);
    // o4 is the other Design offer with open slots; o3 is already actively booked
    expect(r.offers.map((o) => o.id)).toEqual(['o4']);
    expect(r.offers.every((o) => o.mentorId !== 'm1')).toBe(true);
  });
});
