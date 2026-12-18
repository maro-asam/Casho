# Sales team: referrals, commissions, payouts

Admin: `/admin/sales` (admins only). Sales reps: `/sales` (on `app.casho.store/sales`).
Engine and rules: `lib/sales/`. Admin mutations: `actions/admin/sales.actions.ts`.

## Model

| Concept | Where |
|---|---|
| Rep account | `User.role = SALES` + `SalesRep` (status `ACTIVE`/`DISABLED`). Created only by `createSalesRepAction` (always a new account). |
| Referral link | `${APP_URL}/register?ref=<User.referralCode>` (the existing referral code column). |
| Customer | The merchant `User`. Counted once, even with several stores. |
| Attribution | `SalesAttribution` (one per customer, unique). Created in the signup transaction. Admin changes are append-only `SalesAttributionChange` rows. |
| Remembered code | `signupRef` cookie, 30 days, last link wins. The proxy writes it for any `?ref=` on casho.store / app.casho.store (never storefronts). Signup shows it as "هتسجّل بكود الإحالة X" (change/clear allowed) or offers a "معاك كود إحالة؟" field. A typed code that doesn't resolve is a field error. See `lib/sales/ref-cookie.ts`, `readSignupFormReferral`. |
| Qualifying payment | A `BalanceTransaction` of type `SUBSCRIPTION_CHARGE`. Subscriptions are paid from the store balance, and the balance is funded only by Kashier top-ups confirmed server-side (a signed callback or Kashier's own answer about the session) or admin-approved transfers (Casho's own Paymob account is retired; its HMAC-verified callbacks only settle payments already in flight). An unsigned browser redirect is never trusted. |
| Commission | `SalesCommission`: an immutable snapshot (basis, rate, tier, position, rule id, cohort, eligibility end, payment ref). Unique on `(balanceTransactionId, kind)`. |
| Correction | `SalesCommissionAdjustment` (signed piasters, reason, actor). Refund-credit clawbacks are unique per ledger row. |
| Bonus / deduction | `SalesRepAdjustment` (kind `BONUS`/`DEDUCTION`, signed piasters, reason the rep sees, actor). On the rep, not on a commission. |
| Payout | `SalesPayout`: a transfer that already happened outside Casho, recorded by an admin. |
| Withdrawal request | `SalesWithdrawalRequest`: a rep asking to be paid (طلب سحب الأرباح), with where to send it. Moves no money. |
| Audit | `SalesAuditLog`: every admin action, plus automatic commission and adjustment creation. |

## Rules (approved 2026-10-12)

- **Basis**: the full `SUBSCRIPTION_CHARGE` amount in piasters (EGP only; Casho records no tax or gateway fee).
- **Acquisition** = the customer's first-ever subscription charge. The tier comes from the customer's position = the rep's *currently eligible* count at payment time + 1:
  - 1–10 → 17%
  - 11–20 → 20%
  - 21+ → 22%

  Tiers are marginal, never retroactive.
- **Renewal** = every later subscription charge, including upgrade proration, paid before the customer's `eligibleUntil` → 6%.
- **Eligibility window**: a calendar-month cohort in Africa/Cairo. If the customer was acquired any day in month M, they stay eligible until 00:00 Cairo on the 1st of month M+6 (exclusive). This window drives both the "currently eligible" count and renewal eligibility. It is computed by date queries, so no job has to run on time.
- **Downgrade refund credit** (`REFUND` ledger row) → an adjustment of −(refund × rate of the latest commission at or before it), capped so that commission's net stays ≥ 0.
- **Approval**: commissions are created `APPROVED` (payable). If the rep is disabled at that moment, they are created `ON_HOLD`.
- **Admin actions**:
  - Review: hold, release, reject, reverse. A reason is required, except for release (approve), where it's optional.
  - `PAID` is terminal for status changes. A paid commission is corrected with an adjustment, which is deducted from the next payout.
- **Bonuses and deductions** (rep page → المكافآت والخصومات): a fixed amount an admin adds to or takes off a rep's account, with a reason the rep sees on `/sales/commissions`. Payable at once and settled by the next payout. A deduction bigger than what's owed carries over (the payable goes negative and no payout can be recorded until commissions cover it). Cancelable with a reason until a payout settles it; after that, enter the opposite kind.
- **Withdrawal requests** (`/sales/commissions` → طلب سحب الأرباح, also on the overview's فلوسك card): the rep asks for their whole payable (read server-side, never a typed amount) and picks where to get it — إنستا باي, فودافون كاش, another wallet or a bank transfer — plus the account/number and an optional note. One open request per rep (checked under the `SalesRep` row lock, the same one payouts take); nothing payable = no request. The rep can cancel it while it's open. Admins see open requests at the top of الصرف (and on the rep page), with a badge on the sidebar and the الصرف tab. The admin transfers outside Casho and records the payout as usual: the payout settles whatever is payable then (it can differ from the amount asked) and closes the request as `PAID`. Or they reject it with a reason the rep sees; what's owed doesn't change. The rep gets a bell notice + email for each payout and each rejection (`lib/sales/notify.ts`). Audited as `withdrawal_requested` / `withdrawal_canceled` / `withdrawal_rejected`.
- **Rep email**: admins can change it (تعديل البيانات). The new address is the login from that moment (same password, sessions stay); it starts unverified, the Google account linked to the old address is unlinked, and reset links/codes sent to the old inbox stop working. Audited as `sales_rep_email_changed` with old → new. The referral code never changes.
- **Reassignment**: earned commissions stay with the rep who earned them. A charge goes to the rep who owned the customer *at the time of the charge* (the history is replayed). An attribution an admin creates for a customer who already paid gets no retroactive commissions — unless a super admin backdates it.
- **Backdated attribution (super admins)**: for a merchant who paid without using the rep's link. When a super admin assigns or moves a customer they pick «الدفعات تتحسب له من» — the 1st of this month, the 1st of last month, another day, or «الدفعات الجاية بس». The `SalesAttributionChange` row stores it as `effectiveFrom` (Cairo midnight); in the replay each change counts from `effectiveFrom ?? createdAt` and the most recently made change in effect wins (`salesRepAt`). The sync right after creates the commissions for those payments, at the rule, tier and campaign rate of each payment's moment (the customer's first-ever charge is the acquisition). A payment another rep already has a commission for stays theirs — even reversing that commission does not free the payment, since the engine never re-credits a charge that has a commission row. Picking the current rep with a date extends their credit back. Other admins can only assign from now on, and the server refuses a `creditFrom` from them. `/admin/sales/customers` lists «دفعوا ومن غير مندوب» — merchants with a subscription charge since the 1st of last month and no attribution — each with «نسب لمندوب». Audited as `attribution_assigned` / `attribution_reassigned` / `attribution_backdated` with `creditFrom`.
- **Correcting a wrong attribution (super admins)**: when the customer was attributed to the wrong rep, the same dialog (moving a customer, with a date) has «العميل كان متنسب لمندوب غلط» (`moveEarned`). Every commission another rep got on the customer's payments from that date (not campaign bonuses, not rejected/reversed ones) goes to the chosen rep, worked out again at their tier position and campaign for each payment (`moveCommissionsToRep` in `lib/sales/move.ts`, same terms as the engine via `commissionTermsFor`; refund clawbacks follow the new rate). Not paid out yet → the commission row and its unpaid adjustments move (audit `commission_moved`). Already paid out → the row stays in the old rep's history, the old rep gets a `DEDUCTION` of what it netted them and the new rep a `BONUS` of what it earns them, both settled by the next payouts (audit `commission_moved_after_payout`). It also works when the customer already sits with the right rep: pick them as the rep with the date.
- **Rule changes**: each change appends a new `SalesCommissionRule` version, effective from the moment it's saved. Existing snapshots and customers' `eligibleUntil` never change.
- **Disabled rep**:
  - Their sessions are deleted and `/sales` refuses them on every request.
  - Their link stops attributing new signups.
  - Their history is kept.

## Campaigns (launch offer, Nov 2026)

A `SalesCampaign` is a time-boxed offer for a set of reps (`SalesCampaignMember`, capped by `maxMembers`). Admin: `/admin/sales/campaign`; reps see it on `/sales`. The launch offer was seeded by `20261108120000_sales_launch_campaign`: 8 Nov – 8 Dec 2026 (Cairo, last day included), first 6 reps.

- **New customers only**: an acquisition (a customer's first payment) a member brings inside `[startsAt, endsAt)` earns `max(tier rate, campaign rate)`. A campaign never lowers a commission. Renewals are not part of the offer — they keep the normal renewal rate (6%).
- **Campaign rate** = the best that applies to the paying store: POS plan (`PLATINUM`, the only plan with the POS feature) 32% > pharmacy 30% > base 20%. Pharmacy = the merchant picked «صيدلية» as business type at signup (`User.businessType` / `Store.businessCategory`). The plan is read right after the charge (billing hook).
- **Bonus**: once per member, when `bonusTarget` customers make their *first* payment inside the window → one `BONUS` commission (`amount = bonusAmount`, basis 0, rate 0) tied to the charge that completed the count. It's payable like any commission and can be reviewed/reversed. Refund clawbacks never target it.
- Raised and bonus commissions carry `campaignId` + `campaignReason` (`BASE | PHARMACY | POS | BONUS`). After `endsAt` nothing changes — snapshots stay, new payments follow the normal rules.
- Rules: `lib/sales/campaign.ts` (pure, tested); engine hook in `lib/sales/engine.ts`; reads in `lib/sales/campaign-queries.ts`.

## Call list (`/sales/calls`)

"Who to call today", also the top 5 on `/sales`. Rules in `lib/sales/call-list.ts` (pure, tested), loading in `lib/sales/call-list-queries.ts`. Most urgent first:

1. **TRIAL_ENDING**: never paid, trial ends within 48h, and the balance won't pay the first period by itself.
2. **STORE_CLOSED**: paid and still eligible, store `PAST_DUE` (closed in the last 60 days).
3. **NEW_SIGNUP**: signed up in the last 24h, a welcome call.
4. **RENEWAL_AT_RISK**: paid and eligible, period ends within 7 days, balance short or auto-renew off.
5. **TRIAL_ENDED**: never paid, trial ended in the last 30 days.
6. **STALLED**: longer (admin-extended) trial with setup steps left.
7. **NO_STORE**: signed up in the last 30 days with no store.

Ties go to the moment closest to now. Each row has a WhatsApp opener written for its reason, a call button, and (unpaid) the store's setup progress: products, payment, shipping, first order. The demo catalog and demo orders don't count. The same four steps show on the customer page.

## Rep notifications

`lib/sales/notify.ts`. In-app notices (the bell on `/sales`, `type = SYSTEM`, `data.salesKey`) and, where marked, an email (`EmailLog.kind = SALES_ALERT`). Each key goes out once. Only ACTIVE reps get them.

| Moment | Trigger | Email |
|---|---|---|
| A merchant signed up from the rep's code | signup actions (`queueSignupNotice`) | yes |
| Acquisition / campaign bonus commission | engine, after its transaction commits (`queueCommissionNotices`) | yes |
| Renewal commission | same | no (in-app only) |
| Trial ends within 24h, unpaid, balance short | hourly cron (`sweepRepAlerts`) | yes |
| Paid, eligible customer's store closed (last 48h) | hourly cron | yes |

## Announcements board

`SalesAnnouncement` rows (title, body, tone `INFO | PROMO | ALERT`, pinned, optional last day) are written at `/admin/sales/announcements` and shown at the top of every rep's `/sales` until they expire.

## Payment flow and idempotency

1. Billing writes the ledger row (unchanged code paths): `lib/billing/renewal.ts`, `actions/subscription/*`, `actions/admin/admin-store.actions.ts`.
2. After each write, `recordSalesCommissionsForStore(storeId)` replays that customer's ledger:
   - It locks the attribution row (`FOR UPDATE`), and the rep row for an acquisition so tier positions are serialized.
   - It creates any missing rows.
   - It never throws into billing.
3. The `/api/cron/renew-subscriptions` cron also runs `sweepSalesCommissions()` over the last 35 days of ledger activity. This is the safety net for a failed hook.

Duplicate deliveries, retries and concurrent hooks hit the unique keys (P2002) and are ignored.

## Deployment

1. Review `prisma/migrations/20261012120000_sales_commissions/migration.sql`. It is additive only:
   - one new `UserRole` value
   - new tables
   - one seeded rule row
2. Apply it with `npx prisma migrate deploy` (with a DB backup first).
3. No new environment variables. The referral link uses `APP_URL` / `ROOT_DOMAIN`.
4. Keep the external cron calling `/api/cron/renew-subscriptions`. Its answer carries `results.sales: { checked, commissions, adjustments, failed }`, and the admin overview's «المهام المجدولة» shows each run (lib/cron).

## Rollback

- **Code**: revert the commit. The billing hooks are one-line calls; without them, billing behaves exactly as before.
- **Data**: the new tables can stay in place, harmlessly.
- **Full DB rollback**: drop the `Sales*` tables and enums. Postgres can't drop an enum value, so first set any `User.role = 'SALES'` rows to `'USER'`, then leave the `SALES` value in `UserRole`.

## Manual verification

1. **Admin**:
   - Go to `/admin/sales` → إضافة مندوب and create a rep.
   - Copy the link.
2. **Signup**:
   - In a private window, open the link and register a merchant.
   - Also try the Google button: the ref survives in the `signupRef` cookie.
   - The customer appears under العملاء as "سجّل ولم يدفع".
3. **Payment**:
   - Approve a top-up for that store (or pay through Kashier with test keys), then activate or choose a plan.
   - One acquisition commission appears at 17%, position 1, with the ledger reference.
   - Re-running the cron does not duplicate it.
4. **Renewal**: renew from the admin store page → a 6% renewal commission appears.
5. **Rep**:
   - Log in as the rep → you land on `/sales`.
   - The rep sees only their own customers.
   - Opening `/sales/customers/<another rep's customer id>` returns 404.
6. **Review**:
   - Hold, release, reverse and adjust a commission. Each action is listed under القواعد والسجل.
   - Record a payout: the payable total goes to 0, and the commissions become مدفوعة.
   - As the rep, request a withdrawal → it shows under الصرف → طلبات سحب مستنية; a second request is refused while it's open. Record the payout → the request shows اتصرف on the rep's side and the rep gets a notice. Reject another one → the rep sees the reason.
7. **Disable**:
   - Disable the rep → they're logged out and `/sales` refuses them.
   - A new signup through their link is not attributed.
