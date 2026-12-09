import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

export function getFirebaseApp() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Firebase environment variables are missing. Configure .env.local from .env.example."
    );
  }
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseApp());
}

export function getFirebaseDb() {
  return getFirestore(getFirebaseApp());
}

export function getFirebaseFunctions() {
  return getFunctions(getFirebaseApp());
}

/**
 * Secondary Firebase Auth instance so an Admin creating a student account
 * on Spark plan does not overwrite their own signed-in Admin session.
 */
export function getSecondaryFirebaseAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Firebase environment variables are missing. Configure .env.local from .env.example."
    );
  }
  const existing = getApps().find((a) => a.name === "AdminStudentProvisioner");
  const secondaryApp =
    existing || initializeApp(firebaseConfig, "AdminStudentProvisioner");
  return getAuth(secondaryApp);
}
