# Project memory

## Product intent & audience

- Monarch Gaming: gaming platform with clans/teams, group wallets, tournaments, and prize pools.
- Features weekly prize pools, live tournament cards, and a fixed bottom navigation bar.
- Mobile-first homepage; audience is competitive gamers.
- Multi-currency wallets: players hold USD or ZAR; clans have a base currency.
- Real-time chat on clan and team detail pages.
- Deposit system is manual admin verification; players submit deposit requests, admins approve before crediting.
- Tournament entry flow: leader enters Clan/Team ID + Leader ID, then optionally adds up to 5 teammates by Player ID; entered teammates get free entry + notification and skip the ID-entry step, going straight to the arena.

## Brand personality & voice

- Neon gold and lilac visual identity on dark background; pixel-perfect, production-quality, non-cookie-cutter designs.

## Visual design & UX direction

- Homepage: neon gold/lilac palette, compact header, brand strip, welcome panel, search bar, five game tiles, stacked tournament cards, fixed bottom nav.
- Tailwind CSS; Lucide React icons; `@/` path alias; Vite + React, JSX + hooks.
- Teammate-entry step: 5 numbered tabs (check mark per filled tab), per-tab Player ID fields, counter, submit label switches between "SUBMIT — ENTER ALONE" and "SUBMIT — X PLAYERS"; auto-advance between tabs.

## Decisions, constraints & rationale

- Login page is site entry default (sign-in first).
- PayPal is a valid deposit method for ZAR and USD; admin approval required; UI shows PayPal email with copy action.
- Group wallet distribution pays full balance (no 10% hold).
- Clan payouts: 100% by contribution percentage; team payouts retain 5% non-contributor split.
- Team detail pages have Chat tab, reusing clan message store/access rules.
- No additional UI packages beyond template defaults.
- **Distribution currency bug (unfixed):** payouts always credit recipient's ZAR column regardless of currency; USD players' payouts land in hidden ZAR balance. Contributions store payer currency, base currency, exchange rate per row; fix = route by player currency with ZAR→USD conversion.
- Player `mzimbagumani`: USD account, ZAR balance 683.09 (300 welcome bonus + ~383 misrouted payouts), USD 0.00.
- Pre-existing type errors remain in admin, profile, wallet, tournament, arena screens; unrelated to recent work.
- Tournament mate entry: DB rule requiring exact teammate count relaxed to optional (0–5) via migration on `save_tournament_mates`; entry RPC had no count validation. Teammate tabs implemented as tab-state component with auto-advance.
- Repaired stylesheet damage (orphaned block at former line 926, crest selector restored) from an earlier edit.

## Open questions & assumptions

- Team payouts: if no non-contributing members, reserved 5% stays in wallet — should it go to contributors?
- Conversion rate for fixing misrouted USD payouts: live rate at payout time vs. rate from most recent contribution — user to decide.
- Pending go-ahead to migrate existing misrouted balances (~383 ZAR → USD; real player money).
- Assumption: other USD-account players in ZAR-based clans may also have misrouted balances.
- Team chat builds but not browser-tested with two accounts.
- PayPal deposit flow not yet end-to-end browser-tested.
- New 5-tab teammate flow not yet browser-tested; only applies to tournaments with teammate slots configured.