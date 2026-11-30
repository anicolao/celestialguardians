import { initializeApp, getApps } from 'firebase/app';
import publicConfig from './firebase-config.json';
import { getAuth, connectAuthEmulator, signInAnonymously } from 'firebase/auth';
import {
  initializeFirestore,
  connectFirestoreEmulator,
  type FirestoreSettings,
} from 'firebase/firestore';
let connection: ReturnType<typeof connect> | undefined;
async function connect() {
  const emulator = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
  const config = emulator
    ? {
        apiKey: 'demo-key',
        projectId: 'demo-celestialguardians',
        appId: 'demo-app',
        authDomain: 'localhost',
      }
    : {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY || publicConfig.apiKey,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || publicConfig.projectId,
        appId: import.meta.env.VITE_FIREBASE_APP_ID || publicConfig.appId,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || publicConfig.authDomain,
      };
  if (!config.apiKey || !config.projectId || !config.appId)
    throw Error('Configure this game’s Firebase connection or start emulator mode. See README.');
  const app = getApps()[0] ?? initializeApp(config),
    auth = getAuth(app),
    db = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      useFetchStreams: false,
    } as FirestoreSettings);
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:19299', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 18299);
  }
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  return { auth, db, uid: auth.currentUser!.uid, emulator };
}
export function firebase() {
  return (connection ??= connect().catch((e) => {
    connection = undefined;
    throw e;
  }));
}
