# Project memory

## Product intent & audience

- Monarch Gaming: gaming platform with clans/teams, group wallets, tournaments, and prize pools.
- Features weekly prize pools, live tournament cards, and a fixed bottom navigation bar.
- Mobile-first homepage; audience is competitive gamers.
- Multi-currency wallets: players can hold USD or ZAR balances; clans have a base currency.
- Real-time chat available on both clan and team detail pages for member strategy discussion.

## Brand personality & voice

- Dark cinematic war theme; pixel-perfect aesthetic.
- Production-quality, non-cookie-cutter designs.

## Visual design & UX direction

- Dark cinematic palette; Tailwind CSS; pixel-perfect mobile-first layouts.
- Lucide React icons used for UI/logo elements.
- Uses `@/` path alias for imports (maps to `src/`).
- Vite + React framework; JSX + Tailwind classes + React hooks.

## Decisions, constraints & rationale

- Group wallet distribution (clan & team) pays out the full balance instead of holding 10% back.
  - `distribute_group_wallet` DB function: cap changed from `v_balance * 0.90` to full balance.
  - `_compute_fair_distribution` helper: pool changed from 90% to 100% of balance.
- **Clan payouts: 5% non-contributor split removed.** Clan distributions now go 100% to contributors, split by contribution percentage. No reserve held for non-contributing members.
  - Team payouts still retain the 5% non-contributor split (change is clan-only).
  - Clan distribution dialog copy updated to remove 5% reserve language.
  - Removed unused client-side `calculateDistribution` helper that still described old 90% rule.
- Earlier distributions unaffected; changes are live/forward-only.
- No additional UI packages installed beyond template defaults (Tailwind, Lucide React).
- **Chat tab on team detail pages:** Chat tab condition was clan-only; now shown for teams too. Team chat reuses existing message store and access rules already supporting team groups. Non-members see the same locked message as clans.
- **Distribution currency bug (not yet fixed):** Payouts from clan/team wallets always credit the recipient's ZAR balance column regardless of player account currency. USD players received payouts into hidden ZAR balance while USD wallet shows 0.00.
  - Root cause: payout code credits every recipient's ZAR balance column; no currency routing or conversion applied.
  - Player `mzimbagumani`: USD account, ZAR balance 683.09 (300 welcome bonus + ~383 misrouted payouts), USD balance 0.00.
  - Contributions store payer currency, base currency, and exchange rate per row.
  - Fix requires routing payouts to correct wallet column by player currency, with ZAR→USD conversion at payout time.

## Open questions & assumptions

- For team payouts only: if a team has no non-contributing members, the 5% reserved for them stays in the wallet. Open question: should that 5% go to contributors instead?
- **Pending decision on conversion rate for fixing misrouted USD payouts:** User must choose between (1) live USD/ZAR rate at payout time, or (2) rate from player's most recent contribution to that clan.
- **Pending decision on migrating existing misrouted balances:** Moving ~383 ZAR from `mzimbagumani`'s ZAR balance into USD wallet (with conversion) is a change to real player money; awaiting go-ahead.
- Assumption: other USD-account players who received distributions from ZAR-based clans may also have misrouted balances.
- Team chat build passes but not yet browser-tested with two accounts.