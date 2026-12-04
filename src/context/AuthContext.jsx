import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { deleteUser, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleProvider } from '../../firebase.js';

const AuthContext = createContext(null);

function authMessage(error) {
  // Firebase error codes are safe to show and let support distinguish provider,
  // domain, and browser failures without exposing the raw error or user data.
  const errorCode = typeof error?.code === 'string' && /^[a-z0-9-]+\/[a-z0-9-]+$/i.test(error.code)
    ? error.code
    : '';
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'The Google window was closed. Your account and saved data were not deleted.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'Google sign-in is not available at this website address yet. You can still order as a guest.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Google sign-in is not available yet. You can still browse and order as a guest.';
    case 'auth/network-request-failed':
      return 'Could not connect to Google sign-in. Check your connection and try again.';
    case 'auth/web-storage-unsupported':
      return 'Google sign-in needs browser storage. Enable cookies and site data for this shop, then try again.';
    case 'auth/invalid-api-key':
      return 'Google sign-in is misconfigured for this website. Please contact the shop and share code auth/invalid-api-key.';
    case 'auth/auth-domain-config-required':
      return 'Google sign-in needs an Authentication domain configured for this website. Please contact the shop and share code auth/auth-domain-config-required.';
    case 'auth/internal-error':
      return 'Google sign-in could not finish. Please try again; if it continues, contact the shop and share code auth/internal-error.';
    case 'auth/too-many-requests':
      return 'There have been too many sign-in attempts. Please try again in a little while.';
    case 'auth/user-token-expired':
    case 'auth/requires-recent-login':
      return 'Google needs a fresh sign-in before this account can be deleted. Please try again.';
    case 'app/account-changed':
      return 'Your account changed. Please sign in again before deleting it.';
    case 'app/account-data-delete-failed':
      return 'Account data could not be removed. Your account was not deleted. Reconnect and try again.';
    case 'app/auth-delete-failed':
      return 'Your saved orders and delivery location were removed, but Firebase could not finish deleting the shop account. Return here and try again.';
    default:
      return `Your account could not be updated. Please try again. Guest checkout is still available.${errorCode ? ` Support code: ${errorCode}.` : ''}`;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const operation = useRef(false);

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser);
    setLoading(false);
  }, (error) => {
    setUser(null);
    setLoading(false);
    setAuthError(authMessage(error));
  }), []);

  const runAuthAction = async (action) => {
    if (operation.current) return false;
    operation.current = true;
    setAuthBusy(true);
    setAuthError('');
    try {
      await action();
      return true;
    } catch (error) {
      setAuthError(authMessage(error));
      return false;
    } finally {
      operation.current = false;
      setAuthBusy(false);
    }
  };

  return (
    <AuthContext.Provider value={{
      user, loading, authBusy, authError,
      signInWithGoogle: () => runAuthAction(() => signInWithPopup(auth, googleProvider)),
      signOut: () => runAuthAction(() => firebaseSignOut(auth)),
      deleteAccount: (eraseAccountData) => runAuthAction(async () => {
        const currentUser = auth.currentUser;
        if (!currentUser || currentUser.uid !== user?.uid) throw Object.assign(new Error('Account changed'), { code: 'app/account-changed' });
        // Refresh Google credentials first so a stale session cannot clear the
        // account's database records without being able to finish deletion.
        await reauthenticateWithPopup(currentUser, googleProvider);
        const erased = await eraseAccountData?.(currentUser.uid);
        if (!erased) throw Object.assign(new Error('Account data could not be removed'), { code: 'app/account-data-delete-failed' });
        try {
          await deleteUser(currentUser);
        } catch (error) {
          throw Object.assign(new Error(error?.message || 'Firebase account deletion failed'), { code: 'app/auth-delete-failed' });
        }
      }),
      clearAuthError: () => setAuthError('')
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
