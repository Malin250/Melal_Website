import React, { useState } from 'react';
import { ArrowRight, Check, History, LoaderCircle, LogOut, MapPin, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useDeliveryLocation } from '../context/DeliveryLocationContext.jsx';
import { DEFAULT_NEIGHBORHOOD_ID, KIGALI_NEIGHBORHOODS } from '../config/delivery.js';
import { getWhatsAppUrl } from '../config/store.js';
import '../styles/account.css';

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.99-4.3 2.99-7.36Z" />
      <path fill="currentColor" d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.23-2.51c-.89.6-2.03.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z" />
      <path fill="currentColor" d="M6.41 13.92a6 6 0 0 1 0-3.84V7.49H3.07a10 10 0 0 0 0 9.02l3.34-2.59Z" />
      <path fill="currentColor" d="M12 5.96c1.47 0 2.79.5 3.82 1.5l2.87-2.86A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59A6 6 0 0 1 12 5.96Z" />
    </svg>
  );
}

function PreferredDeliveryLocationEditor() {
  const { location, loading, saving, error, saveLocation, removeLocation } = useDeliveryLocation();
  const [neighborhoodId, setNeighborhoodId] = useState(DEFAULT_NEIGHBORHOOD_ID);
  const [details, setDetails] = useState('');
  const [message, setMessage] = useState('');

  React.useEffect(() => {
    setNeighborhoodId(location?.neighborhoodId || DEFAULT_NEIGHBORHOOD_ID);
    setDetails(location?.details || '');
  }, [location]);

  const handleSave = async (event) => {
    event.preventDefault();
    setMessage('');
    try {
      await saveLocation({ neighborhoodId, details });
      setMessage('Your preferred delivery location is saved.');
    } catch {
      setMessage('The location was not saved. Please try again when connected.');
    }
  };

  const handleRemove = async () => {
    setMessage('');
    try {
      await removeLocation();
      setMessage('Your preferred delivery location was removed.');
    } catch {
      setMessage('The location could not be removed. Please try again when connected.');
    }
  };

  return (
    <section className="account-panel account-location" aria-labelledby="account-location-heading">
      <h2 id="account-location-heading"><MapPin size={22} aria-hidden="true" /> Preferred delivery address</h2>
      <p>We’ll use this address at checkout. You can change it for any order.</p>
      {loading ? <p role="status">Loading your saved location…</p> : (
        <form onSubmit={handleSave}>
          <label>
            <span>Neighborhood</span>
            <select value={neighborhoodId} onChange={(event) => setNeighborhoodId(event.target.value)}>
              {KIGALI_NEIGHBORHOODS.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
            </select>
          </label>
          <label>
            <span>Street or landmark <small>(optional)</small></span>
            <input type="text" maxLength={180} autoComplete="street-address" value={details} onChange={(event) => setDetails(event.target.value)} placeholder="e.g. Blue gate near the market" />
          </label>
          <div className="account-location-actions">
            <button className="account-location-save" type="submit" disabled={saving}>{saving ? 'Saving…' : location ? 'Save changes' : 'Save location'}</button>
            {location && <button className="account-location-remove" type="button" onClick={handleRemove} disabled={saving}>Remove location</button>}
          </div>
        </form>
      )}
      {(error || message) && <p className="account-location-message" role={error ? 'alert' : 'status'}>{error || message}</p>}
    </section>
  );
}

export function AccountPage() {
  const { user, loading, authBusy, authError, signInWithGoogle, signOut, deleteAccount, clearAuthError } = useAuth();
  const { eraseAccountData } = useCart();
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const signedOut = !loading && !user;
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Customer';

  const handleSignIn = async () => {
    setNotice('');
    clearAuthError();
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    setNotice('');
    clearAuthError();
    if (await signOut()) setNotice('You’re signed out. You can continue shopping as a guest.');
  };

  const handleDeleteAccount = async () => {
    setNotice('');
    clearAuthError();
    if (await deleteAccount(eraseAccountData)) {
      setConfirmDelete(false);
      setNotice('Your account, saved orders, and preferred delivery location have been deleted. You can continue shopping as a guest.');
    }
  };

  return (
    <div className={signedOut ? 'account-page account-signin' : 'account-page'}>
      <section className="account-hero" aria-labelledby="account-heading">
        <div className="account-grid">
          {!signedOut && <h1 id="account-heading">Your account</h1>}

          <div className="account-panel" aria-busy={loading || authBusy}>
            {loading ? (
              <div className="account-loading" role="status"><LoaderCircle className="account-spinner" size={28} aria-hidden="true" /><h2>Checking your sign-in…</h2><p>You can browse products while this page loads.</p><Link to="/products" className="account-text-link">Browse products <ArrowRight size={18} aria-hidden="true" /></Link></div>
            ) : user ? (
              <>
                <div className="account-panel-top"><span className="account-label">Profile</span><span className="account-signed-in"><Check size={16} aria-hidden="true" /> Signed in</span></div>
                <div className="account-identity"><span className="account-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span><div><h2>{displayName}</h2>{user.email && <p>{user.email}</p>}</div></div>
                <nav className="account-actions" aria-label="Quick actions">
                  <Link to="/orders"><History size={19} aria-hidden="true" />View your orders<ArrowRight size={17} aria-hidden="true" /></Link>
                  <Link to="/products"><ShoppingBag size={19} aria-hidden="true" />Browse products<ArrowRight size={17} aria-hidden="true" /></Link>
                </nav>
                <footer className="account-security">
                  <h3>Account &amp; Security</h3>
                  {!confirmDelete ? (
                    <div className="account-security-actions">
                      <button type="button" onClick={handleSignOut} disabled={authBusy}>{authBusy ? <LoaderCircle className="account-spinner" size={18} aria-hidden="true" /> : <LogOut size={18} aria-hidden="true" />}{authBusy ? 'Signing out…' : 'Sign out'}</button>
                      <button type="button" className="account-delete-button" onClick={() => setConfirmDelete(true)} disabled={authBusy}><Trash2 size={17} aria-hidden="true" /> Delete account</button>
                    </div>
                  ) : (
                    <div className="account-delete-confirm" role="group" aria-label="Confirm account deletion">
                      <p>After Google verifies your identity, we’ll permanently delete your shop account, saved orders and delivery address. This won’t affect your Google account or guest orders.</p>
                      <button type="button" className="account-delete-button" onClick={handleDeleteAccount} disabled={authBusy}>{authBusy ? <LoaderCircle className="account-spinner" size={18} aria-hidden="true" /> : <Trash2 size={18} aria-hidden="true" />}{authBusy ? 'Deleting account…' : 'Confirm deletion'}</button>
                      <button type="button" className="account-delete-cancel" onClick={() => setConfirmDelete(false)} disabled={authBusy}>Keep my account</button>
                    </div>
                  )}
                </footer>
              </>
            ) : (
              <>
                <h1 id="account-heading">Log into Your <span className="whitespace-nowrap">La Différence</span> Account</h1>
                <p className="account-intro">View your orders and save your delivery address for faster checkout.</p>
                <button type="button" className="account-google" onClick={handleSignIn} disabled={authBusy}>{authBusy ? <LoaderCircle className="account-spinner" size={20} aria-hidden="true" /> : <GoogleMark />}{authBusy ? 'Opening Google sign-in…' : 'Continue with Google'}</button>
                <p className="account-google-note">Your first sign-in creates your shop account.</p>
              </>
            )}

            {authError && <div className="account-message account-message--error" role="alert"><p>{authError}</p><button type="button" onClick={clearAuthError} aria-label="Dismiss sign-in message"><X size={18} aria-hidden="true" /></button></div>}
            {notice && !authError && <p className="account-message" role="status">{notice}</p>}
            {authBusy && <span className="account-sr-only" role="status">{user ? (confirmDelete ? 'Deleting account…' : 'Signing out…') : 'Google sign-in is in progress. Complete it in the Google window.'}</span>}
          </div>
          {!loading && user && <PreferredDeliveryLocationEditor />}
        </div>
      </section>

      {signedOut && (
        <p className="account-guest-note">
          Ordering in a hurry? You can still <Link to="/products">browse</Link> and{' '}
          <a href={getWhatsAppUrl('Hello, I’d like to place an order.')} target="_blank" rel="noreferrer">order on WhatsApp</a> without an account.
        </p>
      )}
    </div>
  );
}
