# Boutique La Différence

Premium, modern grocery and home utensils website for Boutique La Différence located in Zindiro, Kigali, Rwanda.

This project is a static React storefront built with Vite. The browser loads a generated product snapshot, hands completed baskets to WhatsApp, and keeps private order history in the customer’s browser storage.

## Features

- **Modern User Interface:** A colorful homepage, responsive navbar, and editorial footer, with GSAP scroll reveals, an interactive cursor, repeatable pixel-to-clear product-image hovers, and Framer Motion interactions. Motion effects respect reduced-motion preferences and pointer capabilities.
- **Inventory Management:** Product data is generated from [the inventory workbook](./data/inventory_categorized.xlsx) and [the deduplicated store inventory](./data/store-inventory.json) into the deployable [product snapshot](./public/products.json). Existing products keep their workbook prices; newly photographed products require price and availability confirmation in chat.
- **Product Filtering & Sorting:** Search and filtering run locally in the browser.
- **Private Order History:** WhatsApp handoffs are stored only in the current browser profile and can be repeated or deleted by that user.
- **WhatsApp Integration:** Checkout opens an itemized WhatsApp message; no application backend receives the order.

## Tech Stack

- **Frontend:** React 18, React Router, Vite, Tailwind CSS, GSAP, Framer Motion, Lucide React
- **Data Parsing:** xlsx (SheetJS)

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

### WhatsApp Checkout and Local History

When checkout is confirmed, the storefront saves an order snapshot to browser `localStorage`, clears the basket, and opens WhatsApp with the itemized message. The website cannot detect whether the customer presses WhatsApp’s final Send button, so the history status means “handed to WhatsApp.” Browser storage is private to the origin and browser profile; it is not automatically shared across different browsers or devices.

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

## Project Structure

- `/src`: React frontend source code (components, pages, styles).
- `/server`: Legacy optional server code; it is not used by storefront checkout.
- `/data`: Contains the `inventory_categorized.xlsx` file used as the database.
- `/dist`: (Generated) The compiled, production-ready frontend build.

## License

This project is private and proprietary to Boutique La Différence.
