import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STORE } from '../config/store.js';
import '../styles/legal.css';

const UPDATED = '4 December 2026';

function LegalLayout({ title, intro, children }) {
  return (
    <article className="legal-page page-wrap" aria-labelledby="legal-title">
      <header className="legal-heading">
        <p className="page-kicker"><span /> BOUTIQUE LA DIFFÉRENCE · ZINDIRO, KIGALI</p>
        <h1 id="legal-title">{title}</h1>
        <p>{intro}</p>
        <small>Last updated {UPDATED}</small>
      </header>
      <div className="legal-body">{children}</div>
      <p className="legal-contact">Questions? Call or message us on WhatsApp at <a href={`tel:${STORE.phoneInternational}`}>{STORE.phoneDisplay}</a>.</p>
      <Link className="legal-back-link" to="/">Back to the shop <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </article>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalLayout title="Privacy policy" intro="This page explains what information Boutique La Différence handles when you browse, sign in, or prepare an order.">
      <section>
        <h2>Who is responsible for this information?</h2>
        <p>Boutique La Différence, at {STORE.addressLine}, Kigali, Rwanda, is responsible for the information described here. For privacy questions or requests, contact us by phone or WhatsApp at {STORE.phoneDisplay}.</p>
      </section>
      <section>
        <h2>Information we use</h2>
        <ul>
          <li><strong>When you browse:</strong> the site saves your basket, theme, catalog view, sound preference, and guest order history in this browser’s local storage. People using the same browser profile on this device may be able to see that information.</li>
          <li><strong>If you choose Google sign-in:</strong> Firebase Authentication receives your Google account identifier and may provide your name, email address, and profile photo URL. The site displays the photo from Google; it does not upload a copy. Signing in is optional.</li>
          <li><strong>If you save an order:</strong> an order snapshot can include its reference and date, product names, quantities and displayed prices, your optional name, selected neighborhood, optional street/building/landmark detail, delivery window, and delivery fare. Guest snapshots stay in this browser. Signed-in snapshots are stored in Firestore under your Firebase account and are visible to that account.</li>
          <li><strong>If you save a preferred delivery location:</strong> your signed-in account can store one Kigali neighborhood and an optional street, building, or nearby landmark in Firestore. You can edit or remove it from your Account page. At checkout, you can choose to save the delivery location when your account has none saved.</li>
          <li><strong>If you continue to WhatsApp:</strong> the site prepares a message containing your basket and the name or delivery details you entered. WhatsApp/Meta receives information when you open or send that message under its own terms. The site cannot tell whether you press WhatsApp’s final Send button.</li>
          <li><strong>Technical information:</strong> hosting and service providers may process IP address, browser/device information, and service logs to deliver, protect, and troubleshoot their services.</li>
        </ul>
      </section>
      <section>
        <h2>Why and where it is used</h2>
        <p>We use this information to show the shop, keep your basket, provide optional sign-in and order history, prefill a delivery destination you chose to save, prepare a WhatsApp order request, respond to you, and protect the service. We do not currently add advertising pixels or third-party analytics to the storefront.</p>
        <p>The service uses Google/Firebase for sign-in and account order history, Netlify for website hosting, Google Fonts for typography, and WhatsApp/Meta when you choose to contact the shop. Google Maps may receive a request when you open directions or the map. These companies handle information under their own service terms and privacy notices.</p>
        <p>Some providers may process or store information outside Rwanda. Rwanda’s Law Nº 058/2021 governs personal data processing and cross-border storage or transfer. The shop must confirm applicable provider locations and obtain any required registration or authorization before relying on overseas processing. Website code alone cannot verify those regulatory approvals.</p>
      </section>
      <section>
        <h2>How long information stays</h2>
        <p>Guest order history and basket data stay in local browser storage until you clear it or remove the site’s data. Signed-in order records stay in your account until you delete them from the order-history page or ask us to erase your account data. Your preferred delivery location stays in your account until you edit or remove it, or delete the account. We may keep limited information where required to resolve an order, protect the service, or meet a legal obligation, and only for as long as that purpose requires.</p>
      </section>
      <section>
        <h2>Your choices and rights</h2>
        <p>You can shop without signing in, clear guest history in your browser, sign out, delete your shop account, saved account orders, and preferred delivery location from the Account page, or contact us to request access, correction, restriction, objection, portability, or erasure of personal information. Account deletion removes the Firebase sign-in account and its Firestore order history and preferred location; it does not delete your separate Google account. Guest history and information already sent to WhatsApp are separate and are not deleted by this action. Some legal exceptions may apply. You can also contact Rwanda’s <a href="https://dpo.gov.rw/" target="_blank" rel="noreferrer">Data Protection and Privacy Office</a> or consult the <a href="https://www.gov.rw/fileadmin/user_upload/RISA/Publications/2.Laws/Law_relating_to_the_protection_of_personal_data_and_privacy.pdf" target="_blank" rel="noreferrer">official text of Law Nº 058/2021</a>.</p>
      </section>
      <section>
        <h2>Keeping information safe</h2>
        <p>We limit collection to the features above, use encrypted HTTPS connections where available, and restrict account order access using Firebase Authentication and owner-only Firestore rules. No internet service can promise that data will never be exposed. Contact us promptly if you believe your account or order information has been accessed improperly.</p>
      </section>
      <section>
        <h2>Children</h2>
        <p>This shop is intended for people able to place an order with the shop. If we learn that information about a child under 16 was submitted without the required parent or guardian involvement, contact us so we can review and remove it where appropriate.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>We may update this policy when the site or its data practices change. The date at the top shows the latest revision.</p>
      </section>
    </LegalLayout>
  );
}

export function TermsPage() {
  return (
    <LegalLayout title="Terms and conditions" intro="These terms apply when you browse the Boutique La Différence website or use it to prepare a shop order.">
      <section>
        <h2>Using the website</h2>
        <p>You may browse the catalog and use the basket as a guest. Google sign-in is optional and is used to keep order history across devices. Keep your sign-in session private and sign out on a shared device.</p>
        <p>Do not attempt to access another person’s account or data, disrupt the website, upload harmful code, or use the service for unlawful activity.</p>
      </section>
      <section>
        <h2>Catalog and prices</h2>
        <p>Catalog descriptions, displayed prices, and availability are provided for convenience and may be incomplete or change. We confirm final price, stock, delivery arrangements, and any substitutions directly with you before accepting an order.</p>
      </section>
      <section>
        <h2>WhatsApp order requests</h2>
        <p>Using the order button opens WhatsApp with a prepared message. This is a request for the shop to review your basket; it is not proof that the message was sent, that the shop accepted the order, or that payment or delivery is complete. Your order is confirmed only when the shop confirms it with you.</p>
        <p>The website does not take payment or ask you to enter card or banking details. Do not send payment credentials in the website basket or WhatsApp message.</p>
      </section>
      <section>
        <h2>Accounts and order history</h2>
        <p>Signed-in order history belongs to the Firebase account used when the order was opened in WhatsApp. Guest history is stored only in the current browser profile. A pending account order may not appear on another device until it has synced. Order history is a convenience record, not a receipt or fulfillment status.</p>
      </section>
      <section>
        <h2>Third-party services</h2>
        <p>Google/Firebase, WhatsApp/Meta, Netlify, and Google Maps provide services linked from or used by the website. Their terms and privacy notices apply to their services. We do not control their availability or policies.</p>
      </section>
      <section>
        <h2>Website availability and responsibility</h2>
        <p>We work to keep the website accurate and available but may update, suspend, or change features. To the extent permitted by applicable law, the website is provided for browsing and order preparation without a guarantee that every catalog entry is current or that the service will be uninterrupted. Nothing here removes rights that cannot legally be excluded.</p>
      </section>
      <section>
        <h2>Contact and applicable law</h2>
        <p>For questions about these terms or an order, contact Boutique La Différence at {STORE.addressLine}, Kigali, Rwanda, by phone or WhatsApp at {STORE.phoneDisplay}. These terms are subject to applicable laws of Rwanda, without limiting any mandatory consumer protections.</p>
      </section>
    </LegalLayout>
  );
}
