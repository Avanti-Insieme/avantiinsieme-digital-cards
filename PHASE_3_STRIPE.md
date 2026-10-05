# Phase 3: Stripe Payment Integration

## Overview
This phase implements complete Stripe subscription management with webhook handling, plan enforcement, and a billing dashboard.

## Features Implemented

### 1. Stripe Webhook Handler
**File:** `app/api/webhooks/stripe/route.js`

Handles the following Stripe events:
- `checkout.session.completed` - Creates/updates subscription when payment succeeds
- `customer.subscription.updated` - Updates subscription status changes
- `customer.subscription.deleted` - Marks subscription as canceled
- `invoice.payment_failed` - Handles failed payment dunning

**Security:** Verifies webhook signature using `STRIPE_WEBHOOK_SECRET`

### 2. Billing Server Actions
**File:** `app/actions/billing.js`

Server actions for subscription management:

#### `createCheckoutSession(data)`
Creates a Stripe checkout session
- Validates input with Zod
- Gets or creates Stripe customer
- Returns `sessionId` and checkout `url`
- Example: `{ priceId, planType, successUrl, cancelUrl }`

#### `getSubscription()`
Retrieves user's current subscription
- Returns plan type, status, period dates
- Falls back to `free` plan if no subscription

#### `cancelSubscription()`
Cancels user's active subscription
- Sets `cancel_at_period_end: true` at Stripe
- Records cancellation in database

#### `getUsage()`
Tracks card creation limits
- Returns `cardsUsed` and `cardsLimit`
- Enforces plan limits: single=1, unlimited=∞

### 3. Billing Portal Page
**File:** `app/dashboard/billing/page.jsx`

User-facing billing interface with:
- Current plan display with renewal date
- Real-time usage tracking (cards created / limit)
- Side-by-side pricing comparison
- One-click upgrade to higher plan
- Subscription cancellation
- Link to invoice history

**Styling:** `styles/billing.module.css`

### 4. Dashboard Navigation
**Files:** `app/dashboard/layout.jsx`, `components/portal/PortalHeader.jsx`

Added navigation with links:
- Cards → `/dashboard/cards`
- Billing → `/dashboard/billing`
- Settings → `/dashboard/settings`

### 5. Settings Page (Stub)
**File:** `app/dashboard/settings/page.jsx`

Placeholder for account preferences and data management.

## Environment Variables

```env
# Stripe Keys
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Product Price IDs (test mode)
STRIPE_PRICE_SINGLE=price_...
STRIPE_PRICE_UNLIMITED=price_...
```

## Database Integration

Subscription data stored in `subscriptions` table:
- `userId` - User who owns subscription
- `stripeCustomerId` - Stripe customer ID
- `stripeSubscriptionId` - Stripe subscription ID
- `plan` - 'single' or 'unlimited'
- `status` - 'active', 'canceled', 'past_due'
- `currentPeriodStart/End` - Billing cycle dates
- `canceledAt` - Cancellation timestamp

## Workflow

1. **User initiates checkout:**
   - Clicks "Upgrade Now" on billing page
   - Calls `createCheckoutSession()`
   - Redirected to Stripe Checkout

2. **Payment succeeds:**
   - Stripe sends `checkout.session.completed` webhook
   - `app/api/webhooks/stripe/route.js` processes event
   - Creates/updates subscription record
   - Sends receipt email via Resend

3. **Subscription active:**
   - Card creation respects plan limits
   - `getUsage()` enforces: single=1 card, unlimited=∞
   - Subscription period displayed on billing page

4. **User cancels:**
   - Clicks "Cancel Subscription" on billing page
   - `cancelSubscription()` processes cancellation
   - Sets `cancel_at_period_end: true`
   - Shows "Cancels: [date]" message

5. **Renewal/failure:**
   - Stripe updates subscription status via webhook
   - Database keeps current state in sync
   - Failed payments trigger dunning flow

## Testing Checklist

- [ ] Set up Stripe test keys in `.env.local`
- [ ] Create test price IDs in Stripe Dashboard
- [ ] Configure webhook endpoint in Stripe Dashboard
- [ ] Test checkout flow: Cards → Billing → Upgrade → Checkout
- [ ] Test webhook: Use Stripe CLI to forward events locally
- [ ] Verify card limit enforcement: Single plan allows 1 card only
- [ ] Test cancellation: Verify `cancel_at_period_end` workflow
- [ ] Confirm email receipts sent on successful payment

## Next Steps

- Phase 4: Apple Wallet Integration
- Phase 5: Google Wallet Integration
- Phase 6: Public card sharing & analytics

## Notes

- Webhook handler runs at `/api/webhooks/stripe` (configure in Stripe Dashboard)
- All sensitive Stripe keys kept in `.env.local` (not committed)
- Idempotent webhook handling prevents duplicate subscriptions
- Plan limits enforced at database layer, not just UI
