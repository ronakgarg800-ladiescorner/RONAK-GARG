import { initializeApp, getApps } from 'firebase/app';
import { 
  getAuth as getFirebaseAuth, 
  GoogleAuthProvider as RealGoogleAuthProvider, 
  signInWithPopup as realSignInWithPopup,
  onAuthStateChanged as realOnAuthStateChanged
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

let app: any;
let db: any;
let auth: any;
let googleProvider: any;
let signInWithGoogle: () => Promise<any>;
let onAuthStateChanged: (authInstance: any, callback: (user: any) => void) => () => void;
let isFirebaseConfigured = false;

const isPlaceholder = (val?: string) => {
  if (!val) return true;
  const v = val.toLowerCase();
  return v.includes('placeholder') || v.includes('xxxxxx') || v === '';
};

const resolvedConfig = {
  apiKey: ((import.meta as any).env?.VITE_FIREBASE_API_KEY as string) || (firebaseConfig as any).apiKey || '',
  authDomain: ((import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN as string) || (firebaseConfig as any).authDomain || '',
  projectId: ((import.meta as any).env?.VITE_FIREBASE_PROJECT_ID as string) || firebaseConfig.projectId || '',
  storageBucket: ((import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET as string) || (firebaseConfig as any).storageBucket || '',
  messagingSenderId: ((import.meta as any).env?.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || (firebaseConfig as any).messagingSenderId || '',
  appId: ((import.meta as any).env?.VITE_FIREBASE_APP_ID as string) || (firebaseConfig as any).appId || '',
  measurementId: ((import.meta as any).env?.VITE_FIREBASE_MEASUREMENT_ID as string) || (firebaseConfig as any).measurementId || '',
};

const hasValidConfig = 
  resolvedConfig.apiKey && 
  !isPlaceholder(resolvedConfig.apiKey) && 
  resolvedConfig.projectId && 
  !isPlaceholder(resolvedConfig.projectId);

try {
  if (!hasValidConfig) {
    throw new Error('No valid Firebase credentials or API Keys found in the configuration.');
  }

  // Connect directly to the real configured Firebase App
  app = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(resolvedConfig);
  auth = getFirebaseAuth(app);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
  googleProvider = new RealGoogleAuthProvider();
  isFirebaseConfigured = true;

  // Implement Real Google Sign-In pop-up
  signInWithGoogle = async () => {
    const result = await realSignInWithPopup(auth, googleProvider);
    return result.user;
  };

  onAuthStateChanged = (authInstance: any, callback: (user: any) => void) => {
    return realOnAuthStateChanged(authInstance, callback);
  };

} catch (err) {
  if (err instanceof Error && err.message.includes('No valid Firebase credentials')) {
    console.log('[Firebase] Client is using sandbox/mock database and authentication mode.');
  } else {
    console.error('Failed to initialize dynamic Firebase client, falling back to mock mode:', err);
  }
  isFirebaseConfigured = false;
  
  // Entire mock/sandbox logic as ultimate fallback
  const getStoredUser = () => {
    try {
      const stored = localStorage.getItem('ladies_corner_mock_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  };

  let mockUser = getStoredUser();
  const listeners: Array<(user: any) => void> = [];

  auth = {
    currentUser: mockUser,
    signOut: async () => {
      mockUser = null;
      try {
        localStorage.removeItem('ladies_corner_mock_user');
      } catch {}
      listeners.forEach(cb => cb(null));
    }
  };

  googleProvider = {};
  db = {} as any;

  signInWithGoogle = async () => {
    const fakeUser = {
      uid: 'mock-sandbox-admin',
      email: 'ronakgarg800@gmail.com',
      displayName: 'Ronak Garg',
      photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      emailVerified: true
    };
    mockUser = fakeUser;
    auth.currentUser = fakeUser;
    try {
      localStorage.setItem('ladies_corner_mock_user', JSON.stringify(fakeUser));
    } catch {}
    listeners.forEach(cb => cb(fakeUser));
    return fakeUser;
  };

  onAuthStateChanged = (_authInstance: any, callback: (user: any) => void) => {
    listeners.push(callback);
    setTimeout(() => {
      callback(mockUser);
    }, 0);
    return () => {
      const index = listeners.indexOf(callback);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    };
  };
}

export { db, auth, googleProvider, signInWithGoogle, onAuthStateChanged, isFirebaseConfigured };
