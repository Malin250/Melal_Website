import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

// Firebase web configuration identifies the app; database rules protect its data.
// VITE_* overrides are optional for separate development/production projects.
const env = import.meta.env || {};
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyDEABKnJXOS_Vkcft3TOY4xNc2I3UeYv3w',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'melal-website.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'melal-website',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'melal-website.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '496917585694',
  appId: env.VITE_FIREBASE_APP_ID || '1:496917585694:web:7d9ecdcddad28f2dd0b30f'
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Explicit development opt-in. Production builds always use the real project.
if (env.DEV && env.VITE_FIREBASE_EMULATORS === 'true' && !globalThis.__melalEmulatorsConnected) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  globalThis.__melalEmulatorsConnected = true;
}
