import { initializeApp } from "firebase/app";
import { ReCaptchaEnterpriseProvider, initializeAppCheck } from "firebase/app-check";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

// Config web do Firebase: vem do arquivo .env (veja .env.example e o README).
const CHAVES = [
  `VITE_APPCHECK_SITE_KEY`,
  `VITE_FIREBASE_API_KEY`,
  `VITE_FIREBASE_APP_ID`,
  `VITE_FIREBASE_AUTH_DOMAIN`,
  `VITE_FIREBASE_MESSAGING_SENDER_ID`,
  `VITE_FIREBASE_PROJECT_ID`,
  `VITE_FIREBASE_STORAGE_BUCKET`,
  `VITE_PUBLIC_URL`,
];
export const env = Object.fromEntries(
  CHAVES.map((k) => [k, import.meta.env[k] || ``]),
);

export const firebaseConfigured = !!(
  env.VITE_FIREBASE_API_KEY &&
  env.VITE_FIREBASE_PROJECT_ID &&
  env.VITE_FIREBASE_APP_ID
);

export const firebaseApp = firebaseConfigured
  ? initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    })
  : null;

if (firebaseApp && env.VITE_APPCHECK_SITE_KEY) {
  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaEnterpriseProvider(env.VITE_APPCHECK_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

export const auth = firebaseApp ? getAuth(firebaseApp) : null;

export const firestoreDb = firebaseApp
  ? initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
      ignoreUndefinedProperties: true,
    })
  : null;

// Modo emulador (npm run dev:emulador): login e banco locais, nada vai para a nuvem
if (firebaseApp && import.meta.env.VITE_USE_EMULATORS === `true`) {
  connectAuthEmulator(auth, `http://127.0.0.1:9099`, { disableWarnings: true });
  connectFirestoreEmulator(firestoreDb, `127.0.0.1`, 8080);
}
