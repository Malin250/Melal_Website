import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth } from '../../firebase.js';
import { useAuth } from './AuthContext.jsx';
import { deletePreferredDeliveryLocation, savePreferredDeliveryLocation, watchPreferredDeliveryLocation } from '../services/deliveryLocation.js';
import { selectScopedDeliveryLocation } from '../utils/deliveryLocationScope.js';

const DeliveryLocationContext = createContext(null);

export function DeliveryLocationProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [savedLocation, setSavedLocation] = useState({ uid: null, location: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { current: currentScope, location } = selectScopedDeliveryLocation(savedLocation, user?.uid || null, auth.currentUser?.uid || null, !authLoading);

  useEffect(() => {
    setSavedLocation({ uid: user?.uid || null, location: null });
    setError('');
    if (authLoading) return undefined;
    if (!user?.uid) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    const unsubscribe = watchPreferredDeliveryLocation(user.uid, (nextLocation) => {
      if (!active || auth.currentUser?.uid !== user.uid) return;
      setSavedLocation({ uid: user.uid, location: nextLocation });
      setError('');
      setLoading(false);
    }, () => {
      if (!active || auth.currentUser?.uid !== user.uid) return;
      setError('Your saved delivery location could not be loaded.');
      setLoading(false);
    });
    return () => { active = false; unsubscribe(); };
  }, [authLoading, user?.uid]);

  const saveLocation = useCallback(async (value) => {
    const uid = user?.uid;
    if (!uid || auth.currentUser?.uid !== uid) throw new Error('Sign in again to save a delivery location.');
    setSaving(true);
    setError('');
    try {
      const saved = await savePreferredDeliveryLocation(uid, value);
      if (auth.currentUser?.uid === uid) setSavedLocation({ uid, location: saved });
      return saved;
    } catch (saveError) {
      setError('Your delivery location could not be saved. Check your connection and try again.');
      throw saveError;
    } finally {
      setSaving(false);
    }
  }, [user?.uid]);

  const removeLocation = useCallback(async () => {
    const uid = user?.uid;
    if (!uid || auth.currentUser?.uid !== uid) throw new Error('Sign in again to remove your delivery location.');
    setSaving(true);
    setError('');
    try {
      await deletePreferredDeliveryLocation(uid);
      if (auth.currentUser?.uid === uid) setSavedLocation({ uid, location: null });
    } catch (deleteError) {
      setError('Your delivery location could not be removed. Check your connection and try again.');
      throw deleteError;
    } finally {
      setSaving(false);
    }
  }, [user?.uid]);

  return (
    <DeliveryLocationContext.Provider value={{ location, loading: authLoading || !currentScope || loading, saving, error: currentScope ? error : '', saveLocation, removeLocation }}>
      {children}
    </DeliveryLocationContext.Provider>
  );
}

export function useDeliveryLocation() {
  const context = useContext(DeliveryLocationContext);
  if (!context) throw new Error('useDeliveryLocation must be used within a DeliveryLocationProvider');
  return context;
}
