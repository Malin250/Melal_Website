# Google sign-in and order-history sync

Melal uses Firebase Authentication for Google sign-in and Cloud Firestore for account order history. The storefront still deploys as static files on Netlify; it does not need the legacy Express server.

Signing into Chrome or a Google website does not sign the customer into Melal. The customer must choose **Sign in with Google** inside Melal. The same Melal account can then load its orders in another browser or device. Firebase's user UID, rather than a supplied email address, identifies the owner.

## Create and configure the Firebase services

Use the existing Firebase project **melal-website**, which matches [the web configuration](../firebase.js) and [the CLI project alias](../.firebaserc).

1. In [Firebase Console](https://console.firebase.google.com/project/melal-website), open **Authentication → Sign-in method**, enable **Google**, select the project's support email, and save.
2. Under **Authentication → Settings → Authorized domains**, add the actual Netlify production hostname, any custom hostname used by the shop, and `localhost` for local development. Enter hostnames, without `https://` or paths. A new preview hostname also needs authorization before Google sign-in will work there. Do not assume `localhost` was added automatically.
3. Open **Firestore Database → Create database**. Select **Standard edition**, the default database, and a region appropriate for the store and customers. Start in **production mode** so data stays denied until the reviewed rules are deployed. The database location is a lasting choice.
4. The **Spark plan** is sufficient to start this Google sign-in and Firestore setup within its free quotas. Monitor Authentication and Firestore usage in the console. Opening a history listener uses reads, saving orders uses writes, and clearing history uses deletes. No Cloud Functions or Firebase Storage setup is required for this feature.
5. Deploy [the Firestore rules](../firestore.rules) using the separate rule-deployment step below. Do not enable public/test-mode access to make an error disappear.

Firebase Authentication owns the account's display name, email address and Google photo. The app does not create a general Firestore `/users/{uid}` profile document. It stores order history below `/users/{uid}/orders` and at most one preferred delivery location at `/users/{uid}/preferences/deliveryLocation`; the rules deny every other user document and preference path.

## Web configuration and Netlify

[The Firebase module](../firebase.js) includes the project's supplied Firebase web configuration. These browser configuration values identify the project; they are not Firebase Admin credentials. Do not put a service-account private key, an OAuth client secret, or Firebase Admin credentials in the browser or a `VITE_` variable.

The supplied configuration works without overrides. To use another Firebase web app, set these build-time values in Netlify's environment-variable settings:

```dotenv
VITE_FIREBASE_API_KEY=your-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=melal-website.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=melal-website
VITE_FIREBASE_STORAGE_BUCKET=melal-website.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-web-messaging-sender-id
VITE_FIREBASE_APP_ID=your-web-app-id
VITE_SITE_URL=https://your-shop-hostname
```

Copy override values from **Project settings → General → Your apps → Web app → SDK setup and configuration**. Set all six Firebase fields together when changing projects. Changes to Vite variables require a new frontend build. Production must not set `VITE_FIREBASE_EMULATORS=true`.

Keep Netlify's build command `npm run build` and publish directory `dist`. The existing [Netlify configuration](../netlify.toml) handles the static product snapshot and React routes. No API proxy, always-running Node server, Google Analytics initialization, or Google photo download/storage is needed for account history.

Sign-in uses a Google popup opened by the customer's button click. If the browser blocks the popup, allow popups for the shop and try the button again. An `auth/unauthorized-domain` error means the current shop hostname needs to be added to Firebase Authentication's authorized domains; rebuilding alone does not authorize it.

## Deploy the security rules separately

**A Netlify deploy does not publish Firestore security rules.** [The Firebase CLI configuration](../firebase.json) points to the checked-in rules. After reviewing changes and passing the emulator checks, the project owner can publish them from this repository:

```bash
npx --yes firebase-tools@15.38.1 login
npx --yes firebase-tools@15.38.1 deploy --only firestore:rules --project melal-website
```

The second command changes access rules in the live Firebase project. It does not deploy the website. Do not upload the legacy JSON order file as a public collection.

The rules permit an authenticated customer to read, create, update and delete only `/users/{theirUid}/orders/{orderId}` and to read, create, update or delete their single `/users/{theirUid}/preferences/deliveryLocation` document. Location fields are restricted to a supported Kigali neighborhood, an optional short delivery detail, and a server timestamp. The rules reject extra fields, malformed order snapshots, a mismatched document ID, unsupported item counts, an invalid first item, client-supplied save timestamps, and attempts to change an order's original ID or creation time. Firestore Rules cannot iterate a 50-item list within its expression budget, so the website normalizes every order item before writing and before displaying it; order data remains private to its owning UID. All other Firestore paths are denied.

These documents are customer-controlled **WhatsApp handoff snapshots**. Their prices and totals are useful for repeat baskets; they do not prove payment, store acceptance, delivery, or authoritative stock/pricing. The saved status remains `whatsapp-handoff` because the website cannot observe WhatsApp's final Send button.

## Account and browser-storage behavior

- **Signed out:** order history stays in this browser profile, as before. People sharing that profile can view it.
- **Signed in:** new orders belong to the active Firebase UID and sync to that account's other devices. The page displays the newest 50 cloud orders. This display limit does not automatically delete older cloud documents; **Clear history** removes all of the account's saved orders.
- **Preferred delivery location:** a customer can save one Kigali neighborhood and optional street/building/landmark detail from the Account page. It is selected in checkout on signed-in devices and included in the prepared WhatsApp message and saved order snapshot. If no location exists, signed-in checkout offers an opt-in to save the current location. Guests can still enter delivery details for an order without saving them to an account.
- **Delete account:** the Account page asks Google to verify the signed-in customer again, deletes every account order and the preferred delivery location from Firestore, removes that UID's pending browser outbox, and then deletes the Firebase Authentication account. If account data deletion fails, account deletion stops. Guest history remains separate and is not deleted; messages already sent to WhatsApp are outside this website's control.
- **Temporary connection/save failure:** new account orders remain pending in a browser outbox scoped to that UID and retry for that same signed-in account. A pending order has not reached another device yet. Clearing site data can remove an unsynced copy.
- **Sign out or switch accounts:** the previous account's displayed orders are cleared, and only the next account's history is loaded. Existing guest history is not automatically imported into a Google account: a shared browser's older records may belong to several people.

A Melal session left signed in within a shared browser profile is accessible to the next person using that profile. Use **Sign out** when finished on a shared device. Google browser sync does not transfer guest history or the local pending outbox.

## Emulator rule checks

Use the pinned Firebase CLI with Node.js 20 or 22 and Java 21 or later available on `PATH`. The first emulator run downloads Firebase's CLI/emulator components. The tests use the existing Firebase SDK and Node's built-in test runner; no rules-testing dependency is required.

From the repository root:

```bash
npm run test:rules
```

Equivalent explicit command:

```bash
npx --yes firebase-tools@15.38.1 emulators:exec --project demo-melal-website --only firestore "node --test tests/firestore.rules.test.js"
```

[The rule tests](../tests/firestore.rules.test.js) exercise owner access, a second account, a signed-out client, forbidden profile/unrelated paths, root and item validation, a full 50-item order, and immutable order fields. They use mocked local authentication tokens and a `demo-` project, and clear only the local emulator database. Plain `npm test` skips this suite when `FIRESTORE_EMULATOR_HOST` is absent; that skip is not evidence that the rules passed.

For an interactive local account rehearsal, start both emulators in one terminal:

```bash
npx --yes firebase-tools@15.38.1 emulators:start --project demo-melal-website --only auth,firestore
```

Start Vite in another terminal:

```bash
VITE_FIREBASE_EMULATORS=true VITE_FIREBASE_PROJECT_ID=demo-melal-website npm run dev -- --host 127.0.0.1
```

The app connects to Authentication at `127.0.0.1:9099` and Firestore at `127.0.0.1:8080` only in development. Use the emulator's Google sign-in flow to create two different test accounts. These accounts and orders are local test data.

## Production acceptance checks

After the owner has configured Google sign-in, created Firestore, deployed the rules and published the frontend:

1. Sign into Melal on two devices using the same Google account. Create a basket, open it in WhatsApp, and verify its saved snapshot appears on both devices.
2. Save a preferred delivery location, sign in with the same account on another device, and verify checkout uses it. Edit the location and verify the other device updates. Sign out, then sign in as a different Google account and verify the first account's orders and location are absent.
3. Confirm deleting an order or clearing history updates the other device. Clear history should also remove orders older than the newest 50.
4. Exercise a failed save/offline connection and retry. Confirm the interface reports pending orders and does not claim another device already has them. Switch accounts while an operation is pending and verify no old-account records appear.
5. Confirm guest history remains local and is not silently claimed on Google sign-in. Test popup-blocked and unauthorized-domain errors, including on mobile.
6. Check Firestore usage and verify the live console rules match [the reviewed rules](../firestore.rules). Passing local rule tests alone does not prove the live project's provider, domain, deployment or two-device behavior.

## Firebase references

- [Google sign-in on the web](https://firebase.google.com/docs/auth/web/google-signin)
- [Authentication state persistence](https://firebase.google.com/docs/auth/web/auth-state-persistence)
- [Firestore rules and authentication](https://firebase.google.com/docs/firestore/security/rules-conditions#authentication)
- [Firestore data validation](https://firebase.google.com/docs/firestore/security/rules-fields)
- [Firestore emulator](https://firebase.google.com/docs/emulator-suite/connect_firestore)
- [Firestore quotas and free usage](https://firebase.google.com/docs/firestore/quotas#free-quota)
