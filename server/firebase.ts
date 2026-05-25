import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { MockFirestoreLocal } from './localDb';
import firebaseConfig from '../firebase-applet-config.json' assert { type: 'json' };

let appInstance: admin.app.App;
let realDb: any;
let useLocalDb = false;

try {
  if (admin.apps.length === 0) {
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || process.env.CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY || process.env.PRIVATE_KEY;
    const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;

    console.log('Initializing Firebase Admin. Credentials Check:', {
      hasClientEmail: !!clientEmail,
      hasPrivateKey: !!privateKey,
      projectId,
      firestoreDatabaseId: firebaseConfig.firestoreDatabaseId
    });

    if (clientEmail && privateKey) {
      const formattedPrivateKey = privateKey.replace(/\\n/g, '\n');
      appInstance = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey: formattedPrivateKey,
        }),
        projectId,
      });
    } else {
      appInstance = admin.initializeApp({
        projectId: firebaseConfig.projectId,
      });
    }
  } else {
    appInstance = admin.apps[0]!;
  }
} catch (err) {
  console.error('Firebase Admin init error, defaulting to local DB:', err);
  useLocalDb = true;
  appInstance = admin.apps[0] || {} as any;
}

// Access the specific firestore database ID
try {
  if (appInstance && typeof appInstance.options === 'object') {
    realDb = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
  } else {
    realDb = {} as any;
    useLocalDb = true;
  }
} catch (e) {
  console.error('Failed to get Firestore from admin SDK, defaulting to local DB:', e);
  useLocalDb = true;
  realDb = {} as any;
}

const localDb = new MockFirestoreLocal();

// Recursive chain-aware Proxy mapping
function createRecursiveProxy(realObj: any, localObj: any, colName: string = ''): any {
  return new Proxy(realObj, {
    get(target, prop, receiver) {
      if (prop === '__real_target__') {
        return realObj;
      }
      if (prop === '__local_target__') {
        return localObj;
      }
      if (useLocalDb) {
        return Reflect.get(localObj, prop, localObj);
      }

      // Check if accessing properties that shouldn't be proxied recursively
      if (prop === 'constructor' || prop === 'then' || prop === 'catch' || prop === 'finally' || typeof prop === 'symbol') {
        const val = Reflect.get(target, prop, receiver);
        if (typeof val === 'function') {
          return val.bind(target);
        }
        return val;
      }

      const val = Reflect.get(target, prop, receiver);

      if (typeof val === 'function') {
        return function (...args: any[]) {
          if (useLocalDb) {
            const fallbackFunc = localObj[prop];
            return typeof fallbackFunc === 'function' ? fallbackFunc.apply(localObj, args) : fallbackFunc;
          }

          try {
            const res = val.apply(target, args);

            // If it returns a Promise-like object
            if (res && typeof res.then === 'function') {
              return res.catch((err: any) => {
                const errMsg = String(err?.message || err || '');
                if (
                  errMsg.includes('permission') ||
                  errMsg.includes('PERMISSION_DENIED') ||
                  errMsg.includes('not been used') ||
                  errMsg.includes('disabled') ||
                  errMsg.includes('Insufficient Permissions')
                ) {
                  console.warn(`[LocalDB] Real Firestore returned permission/enable error on operation ${String(prop)}: ${errMsg}. Switching to local DB.`);
                  useLocalDb = true;
                  const fallbackFunc = localObj[prop];
                  if (typeof fallbackFunc === 'function') {
                    return fallbackFunc.apply(localObj, args);
                  }
                }
                throw err;
              });
            }

            // If it returns a chainable Firestore object
            if (res && typeof res === 'object' && !Array.isArray(res) && prop !== 'app' && prop !== 'parent') {
              let correspondingLocal: any = localObj;
              const localFunc = localObj[prop];
              if (typeof localFunc === 'function') {
                try {
                  correspondingLocal = localFunc.apply(localObj, args);
                } catch (le) {
                  console.warn(`[LocalDB] Failed to pre-evaluate local method ${String(prop)}:`, le);
                }
              }
              return createRecursiveProxy(res, correspondingLocal, colName);
            }

            return res;
          } catch (err: any) {
            const errMsg = String(err?.message || err || '');
            if (
              errMsg.includes('permission') ||
              errMsg.includes('PERMISSION_DENIED') ||
              errMsg.includes('not been used') ||
              errMsg.includes('disabled') ||
              errMsg.includes('Insufficient Permissions')
            ) {
              console.warn(`[LocalDB] Real Firestore synchronous error on ${String(prop)}: ${errMsg}. Switching to local DB.`);
              useLocalDb = true;
              const fallbackFunc = localObj[prop];
              if (typeof fallbackFunc === 'function') {
                return fallbackFunc.apply(localObj, args);
              }
            }
            throw err;
          }
        };
      }

      return val;
    }
  });
}

// Create a robust transparent proxy handler for adminDb
class FirestoreProxy {
  collection(name: string) {
    if (useLocalDb) {
      return localDb.collection(name);
    }
    
    try {
      const realCol = realDb.collection(name);
      return createRecursiveProxy(realCol, localDb.collection(name), name);
    } catch (e) {
      console.warn(`[LocalDB] Failed to bind proxy for collection "${name}". Forcing local database mode.`);
      useLocalDb = true;
      return localDb.collection(name);
    }
  }

  async runTransaction(callback: any) {
    if (useLocalDb) {
      return localDb.runTransaction(callback);
    }
    try {
      return await realDb.runTransaction(callback);
    } catch (err: any) {
      const errMsg = String(err?.message || err || '');
      if (
        errMsg.includes('permission') ||
        errMsg.includes('PERMISSION_DENIED') ||
        errMsg.includes('not been used') ||
        errMsg.includes('disabled') ||
        errMsg.includes('Insufficient Permissions')
      ) {
        console.warn('[LocalDB] Transaction failed due to permission. Retrying using local DB fallback.');
        useLocalDb = true;
        return localDb.runTransaction(callback);
      }
      throw err;
    }
  }

  batch() {
    const localBatch = (localDb as any).batch();
    let realBatch: any = null;
    if (!useLocalDb) {
      try {
        realBatch = realDb.batch();
      } catch (e) {
        console.warn('[LocalDB] Failed to create real batch on FirestoreProxy, using local batch only.', e);
      }
    }

    return {
      delete(docRef: any) {
        const localRef = docRef?.__local_target__ || docRef;
        localBatch.delete(localRef);

        if (realBatch) {
          try {
            const targetRef = docRef?.__real_target__ || docRef;
            realBatch.delete(targetRef);
          } catch (e) {
            console.warn('[LocalDB] realBatch.delete failed:', e);
          }
        }
        return this;
      },
      set(docRef: any, data: any, options?: any) {
        const localRef = docRef?.__local_target__ || docRef;
        localBatch.set(localRef, data, options);

        if (realBatch) {
          try {
            const targetRef = docRef?.__real_target__ || docRef;
            realBatch.set(targetRef, data, options);
          } catch (e) {
            console.warn('[LocalDB] realBatch.set failed:', e);
          }
        }
        return this;
      },
      update(docRef: any, data: any) {
        const localRef = docRef?.__local_target__ || docRef;
        localBatch.update(localRef, data);

        if (realBatch) {
          try {
            const targetRef = docRef?.__real_target__ || docRef;
            realBatch.update(targetRef, data);
          } catch (e) {
            console.warn('[LocalDB] realBatch.update failed:', e);
          }
        }
        return this;
      },
      async commit() {
        if (useLocalDb || !realBatch) {
          return await localBatch.commit();
        }
        try {
          const res = await realBatch.commit();
          try {
            await localBatch.commit();
          } catch (eLocal) {
            console.warn('[LocalDB] silent warning synchronizing local DB under active connection:', eLocal);
          }
          return res;
        } catch (err: any) {
          const errMsg = String(err?.message || err || '');
          if (
            errMsg.includes('permission') ||
            errMsg.includes('PERMISSION_DENIED') ||
            errMsg.includes('not been used') ||
            errMsg.includes('disabled') ||
            errMsg.includes('Insufficient Permissions')
          ) {
            console.warn('[LocalDB] Real batch commit returned permission error. Falling back to local DB and committing there.');
            useLocalDb = true;
            return await localBatch.commit();
          }
          throw err;
        }
      }
    };
  }
}

// Diagnostic Probe on startup to instantly check and hot-swap to LocalDB if required
async function probeFirestore() {
  if (useLocalDb) return;
  try {
    console.log('[LocalDB] Probing real Firestore connection with strict 1.5s timeout...');
    const queryPromise = realDb.collection('_connection_probe').limit(1).get();
    const timeoutPromise = new Promise<any>((_, reject) =>
      setTimeout(() => reject(new Error('Firestore connection probe timed out (1.5s)')), 1500)
    );
    await Promise.race([queryPromise, timeoutPromise]);
    console.log('[LocalDB] Real Firestore probe completed successfully.');
  } catch (err: any) {
    const errMsg = String(err?.message || err || '');
    console.warn(`[LocalDB] Real Firestore probe failed or timed out: "${errMsg}". Hot-swapping to local DB permanently.`);
    useLocalDb = true;
  }
}

probeFirestore();

export const adminDb: any = new FirestoreProxy();

let adminAuthInstance: any = null;
try {
  if (appInstance && typeof appInstance.options === 'object') {
    adminAuthInstance = admin.auth(appInstance);
  }
} catch (e) {
  console.warn('Failed to initialize adminAuth from Firebase app instance:', e);
}
export const adminAuth = adminAuthInstance;

export function getDbMode(): { isLocal: boolean; mode: string } {
  return {
    isLocal: useLocalDb,
    mode: useLocalDb ? 'LocalDB (Fallback Mode)' : 'Real Google Cloud Firestore (Active)'
  };
}

