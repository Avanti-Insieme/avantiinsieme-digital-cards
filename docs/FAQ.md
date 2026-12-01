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
| Dev FAQ (this page) | `FEATURE_ENABLE_DEV_FAQ` | on |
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

## Apple Wallet: public like Google Wallet

- **Date:** 2026-12-01
- **Status:** done

The Apple Wallet route now serves published cards to anyone, as the Google route does. It no longer needs a signed-in owner or an active subscription. Unpublished cards return 404. The public card page shows an "Add to Apple Wallet" button when `FEATURE_ENABLE_APPLE_WALLET` is on.

---

## Apple Wallet: signed passes

- **Date:** 2026-12-01
- **Branch:** current branch
- **Status:** done, tested against the real certificate files; not yet tested on an iPhone

Passes are now signed. `features/wallets/apple/pass.js` signs `manifest.json` with a PKCS#7 signature. It uses the pass certificate and key from a `.p12` file and Apple's WWDR intermediate certificate.

- Certificates are read from `docker-setup/secrets/` (mounted at `/run/secrets`). The folder is git-ignored.
- `APPLE_WALLET_TEAM_ID` and `APPLE_WALLET_P12_PASSWORD` come from `.env`. `APPLE_WALLET_PASS_TYPE_ID` defaults to `pass.ca.avantiinsieme.digitalcard`.
- If signing is not configured, the pass is refused rather than returned unsigned.
- Fixed: `description` was nested under `pass`, the QR code encoded only the slug instead of the public URL, and the pass type ID was hard-coded.

The pass certificate expires on 2027-09-29. Renew it before then, or Apple Wallet passes will stop working.

The icon is still a 1x1 placeholder. Apple may reject it, so replace it with real artwork before going live.

---

## Site address: one setting, `APP_URL`

- **Date:** 2026-11-30
- **Branch:** `feature/modular-features`
- **Status:** done

Public links, the Google Wallet origin, and the Apple and Google pass barcodes now come from `lib/site.js`. The default is `https://cards.avantiinsieme.ca`. Set `APP_URL` to override it.

Public card links are now `/cards/<slug>`. The old links were missing the `/cards` part.

The sender address (`noreply@avanti.cards`) is unchanged. It must match a domain verified in Resend, so change it only after verifying the new one.

For production, set `GOOGLE_WALLET_ORIGINS` to `https://cards.avantiinsieme.ca` if you don't want to rely on the default.

---

## Known issues 1-5 fixed: public page, wallets, analytics, dashboard, account, tests

- **Date:** 2026-11-29
- **Branch:** `feature/modular-features`
- **Status:** done, not committed, not yet run against a database

What changed:

- **Schema:** `CardEvent` now stores `eventType`, optional `userId`, `referrer` and `userAgent`, which is what the code writes. The field `type` is gone. `User` has `disabledAt`. On an existing database, `prisma db push` will ask before dropping `type`.
- **Public card page** (`/cards/[slug]`): uses the real card fields. Only published cards are shown. The Google Wallet button appears only when its flag is on. The Apple Wallet button is removed, because that route needs the owner's sign-in.
- **Google Wallet:** save links are issued only for published cards. The handler reads the card through a shared mapping, `features/wallets/cardForPass.js`, which Apple uses too.
- **Analytics:** the `select` lists use real columns with `true` values. Event writes use `db.cardEvent`.
- **Dashboard home:** shows the signed-in user's cards, plan, renewal date, and totals from analytics. The sample data is gone.
- **Settings:** "Delete Account" is now "Disable Account". It cancels the Stripe subscription immediately, signs the user out, blocks sign-in, and keeps all data. If Stripe fails, the account stays enabled. Sessions issued before the change are rejected.
- **Tests:** suites import the real modules, mocking only the database and the session. `babel.config.js` uses `next/babel`. 29 tests pass under `npx jest`.

**Not checked here:** Prisma validation (the sandbox cannot download the engine) and any run against a database.

---

## Known issues (open)

- **Apple passes are unsigned.** Signing needs your Apple pass certificate and team ID.
- **Google save links are not signed JWTs.** Signing needs a Google Wallet service account key.
- **Account checks run on every session read.** That adds one small query per request. Fine for now; cache it later if it shows up in timings.
- **Integration and end-to-end tests** still need a running database.
