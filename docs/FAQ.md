# Avanti Cards: Dev FAQ

A developer log of changes to the app. Newest first. Each entry has a title that says what changed, the date, the branch, and what to know. This same file is shown at `/faq` when `FEATURE_ENABLE_DEV_FAQ=on`.

---

## Feature flags: turn modules on or off with env vars

- **Date:** 2026-11-29
- **Branch:** `feature/modular-features`
- **Status:** done, not yet deployed

Each optional feature has an environment variable named `FEATURE_ENABLE_<NAME>`. The value is `on` or `off`.

| Feature | Variable | Default when unset |
|---|---|---|
| Billing (Stripe checkout, portal, webhook) | `FEATURE_ENABLE_BILLING` | on |
| Apple Wallet (.pkpass download) | `FEATURE_ENABLE_APPLE_WALLET` | on |
| Google Wallet (save link) | `FEATURE_ENABLE_GOOGLE_WALLET` | on |
| Public sharing (public card page, share events) | `FEATURE_ENABLE_SHARING` | on |
| Analytics (dashboard and its actions) | `FEATURE_ENABLE_ANALYTICS` | on |
| Dev FAQ (this page) | `FEATURE_ENABLE_DEV_FAQ` | **off** |
| Auth and Cards | none | always on (core) |

**How it works**

- `features/flags.js` is the only place that reads these variables.
- Anything other than `on` or `off` is logged as an error and treated as off.
- Turning a feature off returns a "turned off" response from its routes and actions. Its dashboard nav item is hidden.
- Set the value in `docker-setup/.env` for Docker, or in `cardapp/.env.local` otherwise. Restart the app after changing it.

---

## Features moved into `features/` modules

- **Date:** 2026-11-29
- **Branch:** `feature/modular-features`
- **Status:** done

Each area now lives in one folder under `features/`:

- `features/billing/`: Stripe actions, the webhook handler, and the billing page.
- `features/cards/`: card actions, the editor, the card row, and card helpers.
- `features/wallets/apple/` and `features/wallets/google/`: pass generation and route handlers.
- `features/sharing/`: public card page and share events.
- `features/analytics/`: analytics actions and dashboard.
- `features/dev-faq/`: this page.
- `features/flags.js` and `features/nav.js`: feature switches and dashboard navigation.

**Where things live now**

- Route files under `app/` are thin entries. Next.js requires them to stay there, but they only import from `features/`.
- Rule of thumb: `app/` imports from `features/`. A feature can import from `lib/` and `components/`. Features should not reach into each other's internal files.
- `lib/plans.js` stays in `lib/` because the plan limits are shared by cards and billing.

---

## Phases 1 and 2 fixes: auth, plan limits and billing

- **Date:** 2026-11-29
- **Commit:** `d475477` on `claude-init`
- **Status:** done, not yet tested against a live database

- **Auth:** NextAuth config moved to `auth.js` at the root. Sign-in has a password form for local testing. The admin test account is `admin@test.com`, seeded with `npm run db:seed` (not available in production).
- **Plan limits:** one rule in `lib/plans.js`. Free and Single allow 1 card. Unlimited allows many. Only an active subscription counts.
- **Checkout:** the server picks the Stripe price from the plan name. Existing subscribers manage plan changes in the Stripe billing portal.
- **Webhook:** fixed the receipt email call, added the failed-payment email, and plan changes from Stripe now update the database.
- **Build:** added missing dependencies and CSS modules, and fixed imports and Suspense boundaries.

---

## Docker dev stack: secrets, mounts and seed

- **Date:** 2026-11-29
- **Location:** `digitalcard/docker-setup/` (not in the app's git repo)
- **Status:** done, database connection not yet tested

- Secrets moved into `docker-setup/.env`, which is git-ignored. `.env.example` lists the names.
- The app folder is mounted whole. `node_modules` and `.next` stay inside the container.
- `.dockerignore` renamed to `Dockerfile.dockerignore`, so Docker actually reads it.
- `start.sh` checks Compose correctly and seeds the admin account.
- Compose passes the `FEATURE_ENABLE_*` flags through to the app container. Blank means the default.
- The exposed Resend key and email password should be rotated. They were in the old compose file.

---

## Phase 1 implementation folder archived

- **Date:** 2026-11-29
- **Status:** done

`phase-1-implementation/` and the August `build/` folder moved to `digitalcard/_archive/`. Their files would overwrite current fixes if copied back.

---

## Known issues (open)

- The public card page reads fields that the schema doesn't have (`name`, `bgColor`). It also has an `onClick` on a server-rendered button. Fix in the next group.
- The public card page still shows wallet buttons when wallets are off. The buttons return a "turned off" response when clicked.
- The Google Wallet handler has no sign-in check, so anyone can request a save link for any card ID.
- The analytics action `getAllCardsAnalytics` uses bare names in a `select`, which fails at runtime.
- Apple passes are unsigned. Google save links are not signed JWTs.
- Dashboard home shows sample stats and a hard-coded renewal date. "Delete Account" does nothing.
- The Jest tests copy functions into the test files instead of importing app code, so they don't guard the real code.
