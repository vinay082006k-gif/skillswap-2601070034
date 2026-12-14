# SkillSwap

Peer-to-peer skill exchange for students using **time credits** instead of money.
College roll number: **2601070034** (shown on the landing page).

Stack: React + TypeScript + Vite + Tailwind CSS + lucide-react. Data lives in browser `localStorage`. There is no backend.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 31 automated business-rule tests
npm run build      # production build into dist/
```

## How it works (for your viva)

| File | Role |
|---|---|
| `src/logic.ts` | **All business rules**: booking validation, overlap detection, refund formula, completion, ratings, offer validation. Pure functions, no UI. |
| `src/store.tsx` | React Context + `useReducer`; saves to `localStorage`; validates stored data on load (corrupt data -> safe reset). |
| `src/seed.ts` | 6 demo members (10 credits each), 15 offers, slots generated from the real current time. |
| `src/pages/*` | Marketplace, Wallet, My Sessions, Mentor Desk, Dashboard. |
| `src/logic.test.ts` | Tests for every scenario in the assignment. |

Key ideas:
1. **Wallet balance is never stored.** It is always `sum(ledger)`; the 10 starting credits are a ledger entry (`INITIAL_GRANT`).
2. **Rules are enforced in `logic.ts`, not in the UI**, so hidden/disabled buttons can't be bypassed.
3. **Duplicate protection:** each action carries unique booking/transaction IDs; applying the same action twice is rejected, and the latest state is always used (double-clicks are safe).
4. Mentors are paid **only** when they mark a Booked session Completed after its start time.
5. Cancellation refund: `>= 2h` before start -> full; otherwise `floor(cost / 2)`.

## Demo script (≈3 minutes)

1. Dashboard: roll number, member selector, balance.
2. Marketplace: search "react" / "Priya", filter + sort; open "Calculus" (Fully Booked); try your own offer.
3. As **Aarav**, book "Figma UI Design Crash Course" (3 credits) -> balance 7. Check My Wallet.
4. My Sessions -> cancel. Also book "Logo Design Principles" (slot ~5h away, full refund) and "Portrait Photography Tips" (slot ~95 min away, 50% refund).
5. **Live completion demo:** "Excel for Business Analytics" (Kabir) has a slot ~3 minutes from reset. Book it as another member, wait for the start time, switch to **Kabir** -> Mentor Desk -> *Mark completed* (before the time it is rejected). Then switch back and rate it.
6. Mentor Desk: create an offer (try an empty title / no slot to see the validation messages).
7. Refresh the page: everything persists. *Reset Demo* restores the original data.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Go to https://vercel.com/new, import the repo, keep the detected **Vite** settings, click **Deploy**.
   (Or: `npx vercel` then `npx vercel --prod`.)

Routing uses `#/` hash links, so there are no 404s on refresh.
