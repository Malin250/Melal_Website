import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase.js';
import { normalizePreferredLocation, preferredLocationKey } from '../config/delivery.js';

function locationRef(uid) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error('Your account changed. Please try again.');
  return doc(db, 'users', uid, 'preferences', preferredLocationKey);
}

export function watchPreferredDeliveryLocation(uid, onLocation, onError) {
  return onSnapshot(locationRef(uid), (snapshot) => {
    onLocation(snapshot.exists() ? normalizePreferredLocation(snapshot.data()) : null);
  }, onError);
}

export async function savePreferredDeliveryLocation(uid, value) {
  const location = normalizePreferredLocation(value);
  if (!location) throw new Error('Choose a valid Kigali neighborhood.');
  await setDoc(locationRef(uid), { ...location, updatedAt: serverTimestamp() });
  return location;
}

export function deletePreferredDeliveryLocation(uid) {
  return deleteDoc(locationRef(uid));
}
