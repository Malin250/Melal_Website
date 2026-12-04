import React, { useState } from 'react';
import { ArrowRight, Check, History, LoaderCircle, LogOut, ShieldCheck, Smartphone, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useDeliveryLocation } from '../context/DeliveryLocationContext.jsx';
import { DEFAULT_NEIGHBORHOOD_ID, KIGALI_NEIGHBORHOODS } from '../config/delivery.js';
import '../styles/account.css';

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.99-4.3 2.99-7.36Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.23-2.51c-.89.6-2.03.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.41 13.92a6 6 0 0 1 0-3.84V7.49H3.07a10 10 0 0 0 0 9.02l3.34-2.59Z" />
      <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.82 1.5l2.87-2.86A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59A6 6 0 0 1 12 5.96Z" />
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
    <section className="account-location" aria-labelledby="account-location-heading">
      <span className="account-label">DELIVERY PREFERENCE</span>
      <h3 id="account-location-heading">One location, ready when you are</h3>
      <p>Save one preferred Kigali neighborhood and an optional street, building, or landmark. It will be selected at checkout on your signed-in devices.</p>
      {loading ? <p role="status">Loading your saved location…</p> : (
        <form onSubmit={handleSave}>
          <label>
            <span>Neighborhood</span>
            <select value={neighborhoodId} onChange={(event) => setNeighborhoodId(event.target.value)}>
              {KIGALI_NEIGHBORHOODS.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
            </select>
          </label>
          <label>
            <span>Street, building, or nearby landmark <small>(optional)</small></span>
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
    <div className="page-editorial account-page">
      <section className="account-hero" aria-labelledby="account-heading">
        <div className="page-wrap account-grid">
          <div className="account-copy">
            <p className="account-kicker"><span aria-hidden="true" /> A LITTLE MORE CONNECTION</p>
            <h1 id="account-heading">Your everyday.<br /><em>Anywhere you are.</em></h1>
            <p className="account-intro">Keep your order history close, from your phone to your laptop. One Google account brings it all together.</p>
            <div className="account-optional"><Check size={21} aria-hidden="true" /><p>Signing in is your choice. You can always browse, build a basket, and order on WhatsApp as a guest.</p></div>
          </div>

          <div className="account-panel" aria-busy={loading || authBusy}>
            {loading ? (
              <div className="account-loading" role="status"><LoaderCircle className="account-spinner" size={28} aria-hidden="true" /><h2>Checking your sign-in…</h2><p>Your shelves are still open.</p><Link to="/products" className="account-text-link">Continue shopping <ArrowRight size={18} aria-hidden="true" /></Link></div>
            ) : user ? (
              <>
                <div className="account-panel-top"><span className="account-label">YOUR ACCOUNT</span><span className="account-signed-in"><Check size={16} aria-hidden="true" /> Signed in</span></div>
                <div className="account-identity"><span className="account-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span><div><h2>{displayName}</h2>{user.email && <p>{user.email}</p>}</div></div>
                <p className="account-panel-copy">Orders you save while signed in belong to this account. Use the same Google account on another device to see them there.</p>
                <Link to="/orders" className="account-primary">View your orders <History size={19} aria-hidden="true" /></Link>
                <Link to="/products" className="account-text-link">Back to the shelves <ArrowRight size={18} aria-hidden="true" /></Link>
                <PreferredDeliveryLocationEditor />
                <div className="account-signout"><p>On a shared device, sign out when you’re finished. Your account’s saved orders will be here when you sign in again.</p><button type="button" className="account-secondary" onClick={handleSignOut} disabled={authBusy}>{authBusy ? <LoaderCircle className="account-spinner" size={18} aria-hidden="true" /> : <LogOut size={18} aria-hidden="true" />}{authBusy ? 'Signing out…' : 'Sign out'}</button></div>
                <div className="account-delete">
                  <h3>Delete your account</h3>
                  <p>Delete your shop account, saved account orders, and preferred delivery location. This cannot be undone. It does not delete your Google account. Guest history in this browser is kept separate.</p>
                  {!confirmDelete ? (
                    <button type="button" className="account-delete-button" onClick={() => setConfirmDelete(true)} disabled={authBusy}><Trash2 size={18} aria-hidden="true" /> Delete account and data</button>
                  ) : (
                    <div className="account-delete-confirm" role="group" aria-label="Confirm account deletion">
                      <p>To verify it’s you, Google will ask you to sign in again. Then saved orders, your preferred delivery location, and this shop account will be deleted.</p>
                      <button type="button" className="account-delete-button" onClick={handleDeleteAccount} disabled={authBusy}>{authBusy ? <LoaderCircle className="account-spinner" size={18} aria-hidden="true" /> : <Trash2 size={18} aria-hidden="true" />}{authBusy ? 'Deleting account…' : 'Confirm deletion'}</button>
                      <button type="button" className="account-delete-cancel" onClick={() => setConfirmDelete(false)} disabled={authBusy}>Keep my account</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <span className="account-label">YOUR HISTORY, KEPT CLOSE</span>
                <h2>Welcome to your<br />little everyday.</h2>
                <p className="account-panel-copy">Sign in with Google to save new orders to your account and view them across your devices.</p>
                <button type="button" className="account-google" onClick={handleSignIn} disabled={authBusy}>{authBusy ? <LoaderCircle className="account-spinner" size={20} aria-hidden="true" /> : <GoogleMark />}{authBusy ? 'Opening Google sign-in…' : 'Continue with Google'}</button>
                <p className="account-google-note">Your first sign-in creates your shop account.</p>
                <div className="account-divider"><span>or keep it simple</span></div>
                <Link to="/products" className="account-text-link account-guest-link">Continue shopping as guest <ArrowRight size={18} aria-hidden="true" /></Link>
                <p className="account-guest-note">Guest orders stay in this browser profile on this device.</p>
              </>
            )}

            {authError && <div className="account-message account-message--error" role="alert"><p>{authError}</p><button type="button" onClick={clearAuthError} aria-label="Dismiss sign-in message"><X size={18} aria-hidden="true" /></button></div>}
            {notice && !authError && <p className="account-message" role="status">{notice}</p>}
            {authBusy && <span className="account-sr-only" role="status">{user ? 'Signing out. Please wait.' : 'Google sign-in is in progress. Complete it in the Google window.'}</span>}
          </div>
        </div>
      </section>

      <section className="page-wrap account-benefits" aria-label="How your order history works">
        <div><Smartphone size={24} aria-hidden="true" /><h2>Same account. Same history.</h2><p>Sign in to the website on each device. Signing in to the browser alone won’t sync your orders.</p></div>
        <div><ShieldCheck size={24} aria-hidden="true" /><h2>A history of your own.</h2><p>Guest orders stay in this browser and are kept separate from your account history.</p></div>
      </section>
    </div>
  );
}
