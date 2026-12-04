import {
  collection, deleteDoc, doc, getDocsFromServer, limit, onSnapshot, orderBy,
  query, serverTimestamp, setDoc, writeBatch
} from 'firebase/firestore';
import { auth, db } from '../../firebase.js';
import { MAX_ORDER_HISTORY, normalizeOrder, normalizeOrders } from '../utils/orderHistory.js';

function accountCollection(uid) {
  if (!uid || auth.currentUser?.uid !== uid) throw new Error('Your account changed. Please try again.');
  return collection(db, 'users', uid, 'orders');
}

export function watchAccountOrders(uid, onOrders, onError) {
  return onSnapshot(query(accountCollection(uid), orderBy('createdAt', 'desc'), limit(MAX_ORDER_HISTORY)),
    { includeMetadataChanges: true },
    (snapshot) => onOrders(normalizeOrders(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }))), {
      fromCache: snapshot.metadata.fromCache,
      hasPendingWrites: snapshot.metadata.hasPendingWrites
    }), onError);
}

export function saveAccountOrder(uid, value) {
  const order = normalizeOrder(value);
  if (!order) throw new Error('This order could not be saved.');
  return setDoc(doc(accountCollection(uid), order.id), { ...order, savedAt: serverTimestamp() });
}

export function deleteAccountOrder(uid, orderId) {
  return deleteDoc(doc(accountCollection(uid), orderId));
}

export async function clearAccountOrders(uid) {
  // Fetch each page from the server: a cache-only empty result cannot confirm deletion.
  while (true) {
    const page = await getDocsFromServer(query(accountCollection(uid), limit(200)));
    if (page.empty) return;
    accountCollection(uid); // Recheck identity before committing a destructive batch.
    const batch = writeBatch(db);
    page.docs.forEach((entry) => batch.delete(entry.ref));
    await batch.commit();
  }
}
