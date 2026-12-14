import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { applyAction, isValidState, newId, reducer } from './logic';
import { createSeedState } from './seed';
import type { Action, OfferInput, Result, State } from './types';

const STORAGE_KEY = 'skillswap:v1';

function loadState(): { state: State; recovered: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { state: createSeedState(), recovered: false };
    const parsed = JSON.parse(raw);
    if (isValidState(parsed)) return { state: parsed, recovered: false };
  } catch {
    /* fall through to reset */
  }
  return { state: createSeedState(), recovered: true }; // stored data was corrupted
}

type Store = {
  state: State;
  recovered: boolean;
  now: Date;
  currentMemberId: string;
  switchMember: (id: string) => Result;
  book: (offerId: string, slotId: string) => Result;
  cancel: (bookingId: string) => Result;
  complete: (bookingId: string) => Result;
  rate: (bookingId: string, rating: number) => Result;
  createOffer: (input: OfferInput) => Result;
  resetDemo: () => Result;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [boot] = useState(loadState);
  const [state, dispatch] = useReducer(reducer, boot.state);
  const latest = useRef<State>(state); // always the newest state, so rapid double-clicks see up-to-date data
  const [now, setNow] = useState(() => new Date());

  // keep "now" fresh so slots expire and sessions become completable without a refresh
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);

  // persist everything to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be full or disabled; app still works in-memory */
    }
  }, [state]);

  // sync between browser tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        if (isValidState(parsed)) {
          latest.current = parsed;
          dispatch({ type: 'RESET', state: parsed });
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const run = useCallback((action: Action): Result => {
    const result = applyAction(latest.current, action); // validate against the very latest state
    if (result.ok) {
      latest.current = result.state;
      dispatch(action);
    }
    return result;
  }, []);

  const value = useMemo<Store>(() => {
    const me = state.currentMemberId;
    const stamp = () => new Date().toISOString();
    return {
      state,
      recovered: boot.recovered,
      now,
      currentMemberId: me,
      switchMember: (memberId) => run({ type: 'SWITCH_MEMBER', memberId }),
      book: (offerId, slotId) =>
        run({ type: 'BOOK', offerId, slotId, learnerId: latest.current.currentMemberId, now: stamp(), bookingId: newId('BK'), txId: newId('TX') }),
      cancel: (bookingId) => run({ type: 'CANCEL', bookingId, memberId: latest.current.currentMemberId, now: stamp(), txId: newId('TX') }),
      complete: (bookingId) => run({ type: 'COMPLETE', bookingId, memberId: latest.current.currentMemberId, now: stamp(), txId: newId('TX') }),
      rate: (bookingId, rating) => run({ type: 'RATE', bookingId, memberId: latest.current.currentMemberId, rating }),
      createOffer: (input) =>
        run({ type: 'CREATE_OFFER', memberId: latest.current.currentMemberId, input, now: stamp(), offerId: newId('OF'), slotIds: input.slots.map(() => newId('SL')) }),
      resetDemo: () => run({ type: 'RESET', state: createSeedState() }),
    };
  }, [state, now, run, boot.recovered]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
