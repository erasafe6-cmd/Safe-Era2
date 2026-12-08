import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase with environment variables fallback to applet config
const resolvedConfig = {
  apiKey: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_API_KEY) || firebaseConfig.apiKey,
  authDomain: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN) || firebaseConfig.authDomain,
  projectId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_PROJECT_ID) || firebaseConfig.projectId,
  storageBucket: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET) || firebaseConfig.storageBucket,
  messagingSenderId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID) || firebaseConfig.messagingSenderId,
  appId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_APP_ID) || firebaseConfig.appId,
};

const app = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);
const firestoreDbId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIRESTORE_DATABASE_ID) || firebaseConfig.firestoreDatabaseId || '(default)';

export const db = getFirestore(app, firestoreDbId);
export const storage = getStorage(app);
export const auth = getAuth(app);
export { app };

/**
 * Fetch member document from Firestore collection `members`
 * @param {string} memberId
 * @returns {Promise<object|null>}
 */
export async function fetchMemberById(memberId) {
  if (!memberId) return null;
  const cleanId = String(memberId).trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (!cleanId) return null;
  const docRef = doc(db, 'members', cleanId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/**
 * Fetch certificate document from Firestore collection `certificates`
 * @param {string} certificateId
 * @returns {Promise<object|null>}
 */
export async function fetchCertificateById(certificateId) {
  if (!certificateId) return null;
  const cleanId = String(certificateId).trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (!cleanId) return null;
  const docRef = doc(db, 'certificates', cleanId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export default db;
