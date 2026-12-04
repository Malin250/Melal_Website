# Boutique La Différence

Premium, modern grocery and home utensils website for Boutique La Différence located in Zindiro, Kigali, Rwanda.

This project is a static React storefront built with Vite. The browser loads a generated product snapshot and hands baskets to WhatsApp. Guests keep order history in their browser profile; customers who sign into Melal with Google can sync account history across devices using Firebase Authentication and Cloud Firestore.

## Features

- **Modern User Interface:** A colorful homepage, responsive navbar, and editorial footer, with GSAP scroll reveals, an interactive cursor, repeatable pixel-to-clear product-image hovers, and Framer Motion interactions. Motion effects respect reduced-motion preferences and pointer capabilities.
- **Inventory Management:** Product data is generated from [the inventory workbook](./data/inventory_categorized.xlsx) and [the deduplicated store inventory](./data/store-inventory.json) into the deployable [product snapshot](./public/products.json). Existing products keep their workbook prices; newly photographed products require price and availability confirmation in chat.
- **Product Filtering & Sorting:** Search and filtering run locally in the browser.
- **Account and Guest Order History:** Google sign-in syncs account orders across devices. Guest orders stay in the current browser profile. Orders can be repeated or deleted; guest history is not automatically imported into an account.
- **WhatsApp Integration:** Checkout opens an itemized WhatsApp message. Signed-in customers save a copy to their private Firestore history; guests save locally. The legacy application server does not receive storefront orders.

## Tech Stack

- **Frontend:** React 18, React Router, Vite, Tailwind CSS, GSAP, Framer Motion, Lucide React
- **Data Parsing:** xlsx (SheetJS)
- **Account History:** Firebase Authentication (Google) and Cloud Firestore

## Prerequisites

- Node.js (v18 or higher recommended)
- npm (Node Package Manager)

## Local Development Setup

1. **Install Dependencies:**
   Run the following command in the root directory:
   ```bash
   npm install
   ```

2. **Start the Vite development server:**
   ```bash
   npm run dev
   ```
   The storefront is available at `http://localhost:5173`. No backend process is required.

### WhatsApp Checkout and Order History

When checkout is confirmed, the storefront saves an order snapshot, clears the basket, and opens WhatsApp with the itemized message. The website cannot detect whether the customer presses WhatsApp’s final Send button, so the history status means “handed to WhatsApp.” Guest history uses browser `localStorage`, private to the origin and browser profile. Signed-in history uses `/users/{uid}/orders/{orderId}` in Firestore, protected by owner-only rules, and displays the latest 50 account orders. Pending account saves are retried from a UID-scoped browser outbox; an unsynced copy is not yet available on another device.

Signing into a Google browser account alone does not sync Melal orders: the customer signs into Melal itself. Separate accounts receive separate history, and existing guest history is not automatically imported. A person using a shared profile where Melal remains signed in can still use that session; sign out on shared devices.

Follow [Firebase setup and verification](./docs/firebase-setup.md) to enable Google sign-in, authorize the production domain, create a Standard-edition Firestore database on Spark, deploy [the rules](./firestore.rules), and run emulator isolation checks with `npm run test:rules`.

## Production Build & Deployment

Store-photo additions belong in [the supplemental inventory](./data/store-inventory.json), which records known variants, pack details, source-photo references, and mappings to existing SKUs. The build merges both sources and collapses identical name/size records. If indistinguishable workbook rows disagree on price, that product requires price confirmation. Do not edit the generated snapshot directly. Verified online image links and explicit unresolved reasons are recorded in [the image research folder](./data/product-image-research/); unavailable photos fall back to local product illustrations.

The storefront deploys as a static Vite build.

1. **Build the Frontend:**
   Compile the React application into static files in the `dist` directory.
   ```bash
   npm run build
   ```

2. Deploy the generated `dist` directory to a static host such as Netlify.

Set `VITE_SITE_URL` to the final public origin (for example, `https://shop.example`) in the hosting environment. Netlify also provides `URL` automatically. The prebuild step uses that origin to generate `robots.txt` and `sitemap.xml`, while the application uses it for canonical and social-sharing metadata.

The Firebase web configuration is supplied in [the Firebase module](./firebase.js), with optional `VITE_FIREBASE_*` build-time overrides. Google provider/domain setup and Firestore creation happen in the project owner's Firebase Console. **Netlify does not deploy Firestore rules**; publish them separately using the commands in [the setup guide](./docs/firebase-setup.md). Keep `VITE_FIREBASE_EMULATORS` disabled in production.

## Project Structure

- `/src`: React frontend source code (components, pages, styles).
- `/server`: Legacy optional server code; it is not used by storefront checkout.
- `/data`: Contains the `inventory_categorized.xlsx` file used as the database.
- `/dist`: (Generated) The compiled, production-ready frontend build.

## License

This project is private and proprietary to Boutique La Différence.
