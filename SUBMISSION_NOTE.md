# SkillSwap — Submission Note

- **Project:** SkillSwap (Peer Skill Exchange & Time-Credit Platform)
- **College Roll Number:** `2601070034` (displayed prominently on the landing page)
- **Live URL:** _(Add your Vercel public URL after deployment)_
- **Source Code:** _(Add your GitHub repository URL or ZIP reference)_

---

## 1. Completed Features

### Core Modules (All 5 Required)
- **Skill Marketplace:** 15 realistic skill offers across 8 categories (Programming, Design, Languages, Music, Academics, Business, Photography, Video Editing) distributed across 6 fictional demo members. Supports live search by skill title or mentor name, combined category and difficulty filters, and sorting by credit cost or average rating. Offers with no open future slots display **Fully Booked** and cannot be booked; self-booking is blocked with a clear explanation.
- **Credit Wallet:** Every member starts with 10 credits (`INITIAL_GRANT`). Displays current available balance, total earned, total spent, total refunded, a live ledger reconciliation banner, and the full transaction history (ID, type, description, date/time, related booking ID, signed credit amount). Balances are never stored separately—they are always calculated from the ledger (`sum(ledger)`).
- **Session Booking:** Time slots span the next 7 days relative to the real system clock; each slot holds at most one learner. All 5 booking blocks are enforced in centralized business logic (`src/logic.ts`): insufficient credits, taken/past slot, 3 active bookings limit, overlapping time (using actual 30/60-minute duration), and self-booking. Successful bookings immediately deduct credits, record a ledger entry, occupy the slot, and show a confirmation with a unique booking ID.
- **My Sessions:** Lists the learner's bookings with ID, skill, mentor, date/time, duration, credits paid, and status (`Booked`, `Completed`, `Cancelled`). Cancellation is allowed only while `Booked`, follows the exact 2-hour rule (`≥ 2h` = full refund; `< 2h` = `floor(cost / 2)`), reopens the slot, and records the refund in the ledger. Completed sessions allow one 1–5 star rating, immediately updating the offer's average rating and count.
- **Mentor Desk:** Mentors can create new skill offers with full validation (non-empty title, valid category/level/duration, integer cost 1–5, at least one valid future non-overlapping slot). Shows all bookings on the mentor's offers sorted by start time. Mentors can mark a `Booked` session as `Completed` only after its start time, which credits the mentor's wallet with a ledger entry. Cancelled or already-completed sessions cannot be completed.

### Persistence, Architecture & UX
- Persistent browser `localStorage` (`skillswap:v1`) with validation and automatic safe recovery if stored data is corrupted.
- **Reset Demo** button with confirmation dialog that restores all 6 members (10 credits each), offers, and fresh future slots.
- Persistent demo-member switcher across all views (no login required).
- Responsive layout (desktop sidebar + mobile bottom navigation) with soft neumorphic 3D buttons and clear success/error/empty states.
- **33 automated unit tests** (`npm test`) covering every booking block, refund formula edge case, mentor completion, rating restriction, offer validation, recommendation logic, and ledger invariant.

### Optional Enhancements (All 5 Completed)
1. **Category-based skill recommendations** (Dashboard + Marketplace) suggesting open offers from categories a member has booked before.
2. **Upcoming sessions calendar view** (interactive monthly calendar grid on Dashboard and via List/Calendar toggle in My Sessions).
3. **CSV export** of the member's wallet ledger.
4. **Top mentors leaderboard** ranked by completed sessions and credits earned.
5. **Dark / Night mode** toggle with `localStorage` persistence.

---

## 2. AI Tools Used

- **Google Antigravity** (AI coding assistant) was used for scaffolding the React + TypeScript + Vite + Tailwind CSS project, implementing centralized business logic (`src/logic.ts`) and UI components, writing the Vitest test suite, styling the neumorphic 3D UI and dark mode, and running automated browser checks.

---

## 3. Known Issues & Notes

- **Client-side storage only:** Data is stored in browser `localStorage`, so state is per-browser/device (as permitted by the assignment specification; no backend).
- **Seeded slots age over time:** Because all time checks use the real system clock, seeded slots eventually pass. Use **Reset Demo** before a presentation to regenerate fresh slots (including a 1-hour-away 3-credit slot on *Acoustic Guitar Basics* for demoing the 50% late refund, and a 3-minute-away slot on *Excel for Business Analytics* for demoing mentor completion).
- **0-credit late cancellation:** Cancelling a 1-credit session less than 2 hours before start yields `floor(1 / 2) = 0` credits; the session status updates to `Cancelled`, the slot reopens, and `My Sessions` shows `Refunded 0 credits`, without adding a zero-amount row to the wallet ledger (balances still reconcile identically).
- **Post-start cancellation blocked:** Once a session's start time has passed, learners can no longer cancel it (waiting for the mentor to mark it completed).
