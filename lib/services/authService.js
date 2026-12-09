import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  confirmPasswordReset,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from "@/lib/firebase/config";

async function resolveAdminProfile(user) {
  if (!user) return { isAdmin: false, profile: null };
  const tokenResult = await user.getIdTokenResult();
  const hasAdminClaim = tokenResult.claims?.role === "admin";

  const db = getFirebaseDb();
  let adminSnap = null;
  try {
    adminSnap = await getDoc(doc(db, "admins", user.uid));
  } catch {
    adminSnap = null;
  }

  const hasAdminDoc =
    Boolean(adminSnap?.exists()) &&
    adminSnap.data()?.status !== "Inactive";

  if (!hasAdminClaim && !hasAdminDoc) {
    return { isAdmin: false, profile: null };
  }

  return {
    isAdmin: true,
    profile: adminSnap?.exists()
      ? adminSnap.data()
      : {
          uid: user.uid,
          name: user.displayName || user.email || "Administrator",
          email: user.email || "",
          roleTitle: "Administrator",
          status: "Active",
        },
  };
}

export async function loginAdmin({ email, password, remember = true }) {
  const auth = getFirebaseAuth();
  await setPersistence(
    auth,
    remember ? browserLocalPersistence : browserSessionPersistence
  );

  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  await credential.user.getIdTokenResult(true);
  const { isAdmin, profile } = await resolveAdminProfile(credential.user);

  if (!isAdmin) {
    const uid = credential.user.uid;
    await signOut(auth);
    throw new Error(
      `Access denied: admin approval pending. In Firebase Console -> Firestore -> "admins" collection, add a document with Document ID "${uid}" (status: "Active"), then sign in again.`
    );
  }

  return {
    user: credential.user,
    profile,
  };
}

export async function registerAdmin({ name, email, phone, password }) {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  const normalizedEmail = email.trim().toLowerCase();

  let credential;
  try {
    credential = await createUserWithEmailAndPassword(
      auth,
      normalizedEmail,
      password
    );
  } catch (err) {
    if (err?.code === "auth/email-already-in-use") {
      credential = await signInWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );
    } else {
      throw err;
    }
  }

  if (name?.trim()) {
    await updateProfile(credential.user, { displayName: name.trim() });
  }

  const { isAdmin } = await resolveAdminProfile(credential.user);
  if (isAdmin) {
    return {
      activated: true,
      uid: credential.user.uid,
      email: normalizedEmail,
    };
  }

  await setDoc(
    doc(db, "adminRequests", credential.user.uid),
    {
      uid: credential.user.uid,
      name: (name || "").trim(),
      email: normalizedEmail,
      phone: (phone || "").trim(),
      status: "Pending",
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );

  return {
    activated: false,
    uid: credential.user.uid,
    email: normalizedEmail,
  };
}

export async function verifyCurrentAdminSession() {
  if (!isFirebaseConfigured()) return { isAdmin: false, uid: "" };
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return { isAdmin: false, uid: "" };
  await user.getIdTokenResult(true);
  const { isAdmin, profile } = await resolveAdminProfile(user);
  return { isAdmin, profile, uid: user.uid };
}

export async function requestAdminPasswordReset(email) {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function completePasswordReset(oobCode, newPassword) {
  const auth = getFirebaseAuth();
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function logoutAdmin() {
  if (!isFirebaseConfigured()) return;
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function subscribeToAdminAuth(callback) {
  if (!isFirebaseConfigured()) {
    callback({ loading: false, user: null, profile: null, isAdmin: false });
    return () => {};
  }

  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback({ loading: false, user: null, profile: null, isAdmin: false });
      return;
    }

    try {
      const { isAdmin, profile } = await resolveAdminProfile(user);
      if (!isAdmin) {
        callback({ loading: false, user: null, profile: null, isAdmin: false });
        return;
      }

      callback({
        loading: false,
        user,
        profile,
        isAdmin: true,
      });
    } catch {
      callback({ loading: false, user: null, profile: null, isAdmin: false });
    }
  });
}
