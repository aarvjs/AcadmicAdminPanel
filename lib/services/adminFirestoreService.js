import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import {
  getFirebaseDb,
  getFirebaseFunctions,
  getSecondaryFirebaseAuth,
  isFirebaseConfigured,
} from "@/lib/firebase/config";

function isFunctionUnavailable(err) {
  const text = `${err?.code || ""} ${err?.message || ""}`.toLowerCase();
  return (
    text.includes("not-found") ||
    text.includes("unimplemented") ||
    text.includes("unavailable") ||
    text.includes("internal")
  );
}

function generateStudentReferralCode(fullName, uid) {
  const cleaned = String(fullName || "IPST")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, "X");
  const suffix = String(uid || "0000").slice(-4).toUpperCase();
  return `${cleaned}${suffix}`;
}

function requireDb() {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }
  return getFirebaseDb();
}

function toIsoDate(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value?.toDate === "function") {
    return value.toDate().toISOString().slice(0, 10);
  }
  return "";
}

function mapDoc(snap) {
  const data = snap.data();
  return {
    id: snap.id,
    ...data,
    createdAtIso: toIsoDate(data.createdAt),
    registrationDate: data.registrationDate || toIsoDate(data.createdAt),
    purchaseDate: data.purchaseDate || toIsoDate(data.createdAt),
    redemptionDate: data.redemptionDate || toIsoDate(data.createdAt),
  };
}

export async function fetchCollection(name, orderField = "createdAt") {
  const db = requireDb();
  try {
    const q = query(collection(db, name), orderBy(orderField, "desc"));
    const snap = await getDocs(q);
    return snap.docs.map(mapDoc);
  } catch {
    const snap = await getDocs(collection(db, name));
    return snap.docs.map(mapDoc);
  }
}

export async function fetchStudentById(studentId) {
  const db = requireDb();
  const snap = await getDoc(doc(db, "students", studentId));
  return snap.exists() ? mapDoc(snap) : null;
}

export async function fetchStudentSubRecords(studentId) {
  const db = requireDb();
  const [purchasesSnap, attendanceSnap, txSnap, redemptionsSnap] =
    await Promise.all([
      getDocs(
        query(
          collection(db, "coursePurchases"),
          where("studentId", "==", studentId)
        )
      ),
      getDocs(
        query(collection(db, "attendance"), where("studentId", "==", studentId))
      ),
      getDocs(
        query(
          collection(db, "pointTransactions"),
          where("studentId", "==", studentId)
        )
      ),
      getDocs(
        query(collection(db, "redemptions"), where("studentId", "==", studentId))
      ),
    ]);

  return {
    purchases: purchasesSnap.docs.map(mapDoc),
    attendance: attendanceSnap.docs.map(mapDoc),
    transactions: txSnap.docs.map(mapDoc),
    redemptions: redemptionsSnap.docs.map(mapDoc),
  };
}

export async function createStudentViaFunction(payload) {
  try {
    const fn = httpsCallable(getFirebaseFunctions(), "adminCreateStudent");
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;

    const db = requireDb();
    const secondaryAuth = getSecondaryFirebaseAuth();
    const email = String(payload.email || "").trim().toLowerCase();
    const fullName = String(payload.fullName || "").trim();
    const phone = String(payload.mobile || payload.phone || "").trim();
    const initialPoints = Math.max(0, Number(payload.initialPoints || 0));
    const courseId = String(payload.courseId || "").trim();
    const pendingReferralCode = String(payload.referralCode || "")
      .trim()
      .toUpperCase();

    const existingSnap = await getDocs(
      query(collection(db, "students"), where("email", "==", email))
    );
    if (!existingSnap.empty) {
      throw new Error("A student account with this email already exists.");
    }

    const normalizedRefCode = pendingReferralCode.includes("ref=")
      ? pendingReferralCode.split("ref=").pop().split("&")[0].trim().toUpperCase()
      : pendingReferralCode.includes("/REF/")
        ? pendingReferralCode.split("/REF/").pop().split("?")[0].trim().toUpperCase()
        : pendingReferralCode;

    if (normalizedRefCode) {
      const refCheck = await getDocs(
        query(collection(db, "students"), where("referralCode", "==", normalizedRefCode))
      );
      if (refCheck.empty) {
        throw new Error(
          `Referral code "${normalizedRefCode}" does not match any existing student.`
        );
      }
    }

    const tempPassword =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? `${crypto.randomUUID()}Aa1!`
        : `Ipst#${Date.now()}Aa1!`;

    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      email,
      tempPassword
    );
    const uid = cred.user.uid;
    await updateProfile(cred.user, { displayName: fullName });
    await sendPasswordResetEmail(secondaryAuth, email);
    await signOut(secondaryAuth);

    const generatedCode = generateStudentReferralCode(fullName, uid);
    const batch = writeBatch(db);

    batch.set(doc(db, "users", uid), {
      uid,
      role: "student",
      name: fullName,
      email,
      phone,
      status: "Active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, "students", uid), {
      id: uid,
      uid,
      name: fullName,
      email,
      phone,
      program: payload.program || "3-Year Program",
      referralCode: generatedCode,
      referralLink: `https://ipst.ac.in/register?ref=${generatedCode}`,
      pendingReferralCode: pendingReferralCode || null,
      referredBy: pendingReferralCode ? "Pending Verification" : "Direct Admission",
      enrolledCourses: courseId ? [courseId] : [],
      totalPoints: initialPoints,
      attendancePercentage: 0,
      totalClasses: 0,
      presentDays: 0,
      absentDays: 0,
      totalReferrals: 0,
      successfulAdmissions: 0,
      referralPointsEarned: 0,
      status: "Active",
      role: "student",
      fcmTokens: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, "wallets", uid), {
      studentId: uid,
      availablePoints: initialPoints,
      totalEarned: initialPoints,
      totalSpent: 0,
      pendingPoints: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (initialPoints > 0) {
      const txRef = doc(collection(db, "pointTransactions"));
      batch.set(txRef, {
        id: txRef.id,
        studentId: uid,
        studentName: fullName,
        activity: "Initial Welcome Bonus",
        direction: "credit",
        pointsEarned: initialPoints,
        pointsDeducted: 0,
        description: "Initial points assigned by administrator during enrollment.",
        createdAt: serverTimestamp(),
      });
    }

    if (courseId) {
      const courseSnap = await getDoc(doc(db, "courses", courseId));
      const courseTitle = courseSnap.exists()
        ? courseSnap.data().title
        : courseId;
      const purchaseRef = doc(collection(db, "coursePurchases"));
      batch.set(purchaseRef, {
        id: purchaseRef.id,
        studentId: uid,
        studentName: fullName,
        studentEmail: email,
        courseId,
        courseName: courseTitle,
        price: 0,
        amountPaid: 0,
        pointsUsed: 0,
        paymentMethod: "Admin Assigned",
        paymentStatus: "Paid",
        enrollmentStatus: "Enrolled",
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();

    if (normalizedRefCode) {
      await qualifyReferralInFirestore({
        referredStudentId: uid,
        referralCode: normalizedRefCode,
      });
    }

    return {
      studentId: uid,
      referralCode: generatedCode,
      passwordSetupEmailSentTo: email,
    };
  }
}

export async function updateStudentViaFunction(payload) {
  try {
    const fn = httpsCallable(getFirebaseFunctions(), "adminUpdateStudent");
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;
    const db = requireDb();
    const { studentId, ...updates } = payload;
    const clean = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) clean.name = updates.name;
    if (updates.phone !== undefined) clean.phone = updates.phone;
    if (updates.program !== undefined) clean.program = updates.program;
    if (updates.status !== undefined) clean.status = updates.status;
    if (updates.enrolledCourses !== undefined) {
      clean.enrolledCourses = updates.enrolledCourses;
    }

    await Promise.all([
      updateDoc(doc(db, "students", studentId), clean),
      setDoc(
        doc(db, "users", studentId),
        {
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
          ...(updates.status !== undefined ? { status: updates.status } : {}),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
    return { success: true };
  }
}

// Courses (text-based only, no Firebase Storage)
export async function createCourse(courseData) {
  const db = requireDb();
  const ref = await addDoc(collection(db, "courses"), {
    title: courseData.title.trim(),
    shortDescription: courseData.shortDescription.trim(),
    fullDescription: courseData.fullDescription.trim(),
    duration: courseData.duration.trim(),
    price: Number(courseData.price || 0),
    requiredPoints: Number(courseData.requiredPoints || 0),
    purchaseRewardPoints: Number(courseData.purchaseRewardPoints || 0),
    rewardPoints: Number(courseData.requiredPoints || courseData.purchaseRewardPoints || 0),
    pointsPurchaseEnabled: courseData.pointsPurchaseEnabled !== false,
    directPurchaseEnabled: courseData.directPurchaseEnabled !== false,
    hybridPurchaseEnabled: Boolean(courseData.hybridPurchaseEnabled),
    status: courseData.status || "Active",
    enrolledCount: 0,
    purchasesCount: 0,
    revenue: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCourse(courseId, updates) {
  const db = requireDb();
  await updateDoc(doc(db, "courses", courseId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCourse(courseId) {
  const db = requireDb();
  await deleteDoc(doc(db, "courses", courseId));
}

export async function fetchCourseById(courseId) {
  const db = requireDb();
  const snap = await getDoc(doc(db, "courses", courseId));
  return snap.exists() ? mapDoc(snap) : null;
}

export async function fetchPurchaseById(purchaseId) {
  const db = requireDb();
  const snap = await getDoc(doc(db, "coursePurchases", purchaseId));
  return snap.exists() ? mapDoc(snap) : null;
}

export async function fetchReferralById(referralId) {
  const db = requireDb();
  const snap = await getDoc(doc(db, "referrals", referralId));
  return snap.exists() ? mapDoc(snap) : null;
}

// Points Rules & Manual Adjustments
export async function savePointRule(ruleId, ruleData) {
  const db = requireDb();
  const ref = ruleId
    ? doc(db, "pointRules", ruleId)
    : doc(collection(db, "pointRules"));
  await setDoc(
    ref,
    {
      ...ruleData,
      id: ref.id,
      updatedAt: serverTimestamp(),
      ...(ruleId ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );
  return ref.id;
}

async function adjustWalletInFirestore({
  studentId,
  action,
  points,
  reason,
  activity = "Admin Adjustment",
  idempotencyKey,
}) {
  const db = requireDb();
  const pts = Math.max(0, Math.round(Number(points || 0)));
  if (!pts) throw new Error("Points must be greater than zero.");

  return runTransaction(db, async (tx) => {
    const walletRef = doc(db, "wallets", studentId);
    const studentRef = doc(db, "students", studentId);
    const [walletSnap, studentSnap] = await Promise.all([
      tx.get(walletRef),
      tx.get(studentRef),
    ]);

    const wallet = walletSnap.exists()
      ? walletSnap.data()
      : { availablePoints: 0, totalEarned: 0, totalSpent: 0, pendingPoints: 0 };
    const student = studentSnap.exists() ? studentSnap.data() : {};

    const currentAvail = Number(wallet.availablePoints || 0);
    const isDebit = action === "deduct" || action === "debit";
    if (isDebit && currentAvail < pts) {
      throw new Error(
        `Insufficient wallet balance (${currentAvail} pts available).`
      );
    }

    const nextAvailable = isDebit ? currentAvail - pts : currentAvail + pts;
    const nextEarned = isDebit
      ? Number(wallet.totalEarned || 0)
      : Number(wallet.totalEarned || 0) + pts;
    const nextSpent = isDebit
      ? Number(wallet.totalSpent || 0) + pts
      : Number(wallet.totalSpent || 0);

    tx.set(
      walletRef,
      {
        studentId,
        availablePoints: nextAvailable,
        totalEarned: nextEarned,
        totalSpent: nextSpent,
        pendingPoints: Number(wallet.pendingPoints || 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    tx.set(
      studentRef,
      {
        totalPoints: nextAvailable,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const txRef = idempotencyKey
      ? doc(db, "pointTransactions", String(idempotencyKey))
      : doc(collection(db, "pointTransactions"));

    tx.set(txRef, {
      id: txRef.id,
      studentId,
      studentName: student.name || "",
      activity,
      direction: isDebit ? "debit" : "credit",
      pointsEarned: isDebit ? 0 : pts,
      pointsDeducted: isDebit ? pts : 0,
      description: reason || activity,
      createdAt: serverTimestamp(),
    });

    return { success: true, availablePoints: nextAvailable };
  });
}

export async function qualifyReferralInFirestore({
  referredStudentId,
  referralCode,
}) {
  const db = requireDb();
  const raw = String(referralCode || "").trim();
  const code = (
    raw.includes("ref=")
      ? raw.split("ref=").pop().split("&")[0]
      : raw.toLowerCase().includes("/ref/")
        ? raw.split(/\/ref\//i).pop().split("?")[0]
        : raw
  )
    .trim()
    .toUpperCase();

  if (!code) throw new Error("Referral code is required.");

  const referredRef = doc(db, "students", referredStudentId);
  const referredSnap = await getDoc(referredRef);
  if (!referredSnap.exists()) {
    throw new Error("Referred student record not found.");
  }
  const referred = referredSnap.data();

  if (referred.referralCode === code) {
    throw new Error("Self-referrals are not permitted.");
  }

  const referrerQuery = await getDocs(
    query(collection(db, "students"), where("referralCode", "==", code))
  );
  if (referrerQuery.empty) {
    throw new Error(`Invalid referral code "${code}".`);
  }

  const referrerDoc = referrerQuery.docs[0];
  if (referrerDoc.id === referredStudentId) {
    throw new Error("Self-referrals are not permitted.");
  }
  const referrer = referrerDoc.data();

  const existingRefDoc = await getDoc(doc(db, "referrals", referredStudentId));
  if (
    existingRefDoc.exists() &&
    existingRefDoc.data()?.status === "Completed"
  ) {
    return { alreadyProcessed: true, pointsAwarded: existingRefDoc.data().pointsAwarded || 0 };
  }

  const settingsSnap = await getDoc(doc(db, "settings", "rewards"));
  const settings = settingsSnap.exists() ? settingsSnap.data() : {};
  const enabled = settings.referralRewardsEnabled !== false;
  const configuredPoints = Number(settings.referralRewardPoints ?? 20);
  const awardedPoints = enabled && configuredPoints > 0 ? configuredPoints : 0;

  if (awardedPoints > 0) {
    await adjustWalletInFirestore({
      studentId: referrerDoc.id,
      action: "credit",
      points: awardedPoints,
      activity: "Referral Admission",
      reason: `Referral reward for ${referred.name || referredStudentId} (${code}).`,
      idempotencyKey: `referral_credit_${referredStudentId}`,
    });

    await updateDoc(doc(db, "students", referrerDoc.id), {
      totalReferrals: increment(1),
      successfulAdmissions: increment(1),
      referralPointsEarned: increment(awardedPoints),
      updatedAt: serverTimestamp(),
    });

    await addDoc(collection(db, "notifications"), {
      userId: referrerDoc.id,
      title: "Referral Reward Credited!",
      body: `You earned +${awardedPoints} points for ${referred.name || "a new student"}'s referral admission.`,
      type: "referral",
      isRead: false,
      createdAt: serverTimestamp(),
    });
  }

  await setDoc(
    doc(db, "referrals", referredStudentId),
    {
      id: referredStudentId,
      code,
      referringStudentId: referrerDoc.id,
      referringStudentName: referrer.name || "",
      referredStudentId,
      referredStudentName: referred.name || "",
      program: referred.program || "3-Year Program",
      pointsAwarded: awardedPoints,
      status: awardedPoints > 0 ? "Completed" : "Recorded",
      updatedAt: serverTimestamp(),
      ...(existingRefDoc.exists() ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );

  await updateDoc(referredRef, {
    referredBy: `${referrer.name || ""} (${referrerDoc.id})`,
    pendingReferralCode: null,
    updatedAt: serverTimestamp(),
  });

  return { alreadyProcessed: false, pointsAwarded: awardedPoints };
}

export async function approvePendingReferralViaAdmin({
  referredStudentId,
  referralCode,
}) {
  try {
    const fn = httpsCallable(
      getFirebaseFunctions(),
      "processReferralQualification"
    );
    const res = await fn({ studentId: referredStudentId, referralCode });
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;
    return qualifyReferralInFirestore({ referredStudentId, referralCode });
  }
}

export async function adjustWalletPointsViaFunction(payload) {
  try {
    const fn = httpsCallable(getFirebaseFunctions(), "adminAdjustWalletPoints");
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;
    return adjustWalletInFirestore(payload);
  }
}

// Rewards / Prizes (text-based only, no Firebase Storage)
export async function saveRewardPrize(prizeId, prizeData) {
  const db = requireDb();
  const ref = prizeId
    ? doc(db, "rewards", prizeId)
    : doc(collection(db, "rewards"));
  await setDoc(
    ref,
    {
      id: ref.id,
      name: prizeData.name.trim(),
      description: (prizeData.description || "").trim(),
      requiredPoints: Number(prizeData.requiredPoints || 0),
      availability: Number(prizeData.availability || 0),
      status: prizeData.status || "Active",
      updatedAt: serverTimestamp(),
      ...(prizeId ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );
  return ref.id;
}

export async function deleteRewardPrize(prizeId) {
  const db = requireDb();
  await deleteDoc(doc(db, "rewards", prizeId));
}

export async function reviewRedemptionViaFunction(payload) {
  try {
    const fn = httpsCallable(getFirebaseFunctions(), "reviewRedemptionRequest");
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;
    const db = requireDb();
    const { redemptionId, status } = payload;

    return runTransaction(db, async (tx) => {
      const ref = doc(db, "redemptions", redemptionId);
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error("Redemption request not found.");
      const data = snap.data();

      if (data.status === "Rejected" || data.status === status) {
        tx.update(ref, { status, updatedAt: serverTimestamp() });
        return { success: true };
      }

      if (status === "Rejected" && Number(data.requiredPoints || 0) > 0) {
        const walletRef = doc(db, "wallets", data.studentId);
        const studentRef = doc(db, "students", data.studentId);
        const walletSnap = await tx.get(walletRef);
        const currentAvail = Number(walletSnap.data()?.availablePoints || 0);
        const refundPts = Number(data.requiredPoints || 0);
        const nextAvail = currentAvail + refundPts;

        tx.set(
          walletRef,
          {
            availablePoints: nextAvail,
            totalSpent: Math.max(
              0,
              Number(walletSnap.data()?.totalSpent || 0) - refundPts
            ),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        tx.update(studentRef, {
          totalPoints: nextAvail,
          updatedAt: serverTimestamp(),
        });

        if (data.rewardId) {
          const rewardRef = doc(db, "rewards", data.rewardId);
          const rewardSnap = await tx.get(rewardRef);
          if (rewardSnap.exists()) {
            tx.update(rewardRef, {
              availability: Number(rewardSnap.data().availability || 0) + 1,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      tx.update(ref, { status, updatedAt: serverTimestamp() });
      return { success: true };
    });
  }
}

export async function approvePendingCoursePurchaseViaAdmin(purchaseId) {
  const db = requireDb();
  const ref = doc(db, "coursePurchases", purchaseId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error("Course purchase record not found.");
  const data = snap.data();

  if (data.enrollmentStatus === "Enrolled" && data.paymentStatus === "Paid") {
    return { success: true, alreadyEnrolled: true };
  }

  const pts = Math.max(0, Number(data.pointsUsed || 0));
  if (pts > 0) {
    await adjustWalletInFirestore({
      studentId: data.studentId,
      action: "debit",
      points: pts,
      activity: "Course Purchase",
      reason: `Enrolled in ${data.courseName || data.courseId} with ${pts} points.`,
      idempotencyKey: `course_pts_${purchaseId}`,
    });
  }

  await Promise.all([
    updateDoc(ref, {
      paymentStatus: "Paid",
      enrollmentStatus: "Enrolled",
      updatedAt: serverTimestamp(),
    }),
    updateDoc(doc(db, "students", data.studentId), {
      enrolledCourses: arrayUnion(data.courseId),
      updatedAt: serverTimestamp(),
    }),
  ]);

  return { success: true };
}

// Attendance
export async function markAttendanceViaFunction(payload) {
  try {
    const fn = httpsCallable(getFirebaseFunctions(), "adminMarkAttendance");
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;
    const db = requireDb();
    const { studentId, courseId, courseName, date, status } = payload;
    const recordId = `${courseId}_${date}_${studentId}`;

    let awardedAttendancePoints = false;
    await runTransaction(db, async (tx) => {
      const recordRef = doc(db, "attendance", recordId);
      const studentRef = doc(db, "students", studentId);
      const rulesRef = doc(db, "attendanceRules", "default");

      const [recordSnap, studentSnap, rulesSnap] = await Promise.all([
        tx.get(recordRef),
        tx.get(studentRef),
        tx.get(rulesRef),
      ]);

      const prevStatus = recordSnap.exists() ? recordSnap.data().status : null;
      const student = studentSnap.exists() ? studentSnap.data() : {};
      let totalClasses = Number(student.totalClasses || 0);
      let presentDays = Number(student.presentDays || 0);
      let absentDays = Number(student.absentDays || 0);

      if (!prevStatus) {
        totalClasses += 1;
        if (status === "Present") presentDays += 1;
        else absentDays += 1;
      } else if (prevStatus !== status) {
        if (status === "Present") {
          presentDays += 1;
          absentDays = Math.max(0, absentDays - 1);
        } else {
          absentDays += 1;
          presentDays = Math.max(0, presentDays - 1);
        }
      }

      const attendancePercentage =
        totalClasses > 0
          ? Number(((presentDays / totalClasses) * 100).toFixed(1))
          : 0;

      tx.set(
        recordRef,
        {
          id: recordId,
          studentId,
          studentName: student.name || "",
          courseId,
          course: courseName || courseId,
          date,
          status,
          updatedAt: serverTimestamp(),
          ...(recordSnap.exists() ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true }
      );

      tx.set(
        studentRef,
        {
          totalClasses,
          presentDays,
          absentDays,
          attendancePercentage,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      const rules = rulesSnap.exists() ? rulesSnap.data() : {};
      const ptsPerClass = Number(rules.perPresentClassPoints || 0);
      if (
        !prevStatus &&
        status === "Present" &&
        rules.enabled !== false &&
        rules.rewardsEnabled !== false &&
        ptsPerClass > 0
      ) {
        awardedAttendancePoints = true;
      }
    });

    if (awardedAttendancePoints) {
      const rulesSnap = await getDoc(doc(db, "attendanceRules", "default"));
      const ptsPerClass = Number(rulesSnap.data()?.perPresentClassPoints || 0);
      if (ptsPerClass > 0) {
        await adjustWalletInFirestore({
          studentId,
          action: "credit",
          points: ptsPerClass,
          activity: "Attendance Bonus",
          reason: `Present in ${courseName || courseId} on ${date}`,
          idempotencyKey: `att_${recordId}`,
        });
      }
    }

    return { success: true };
  }
}

export async function saveAttendanceRules(rules) {
  const db = requireDb();
  await setDoc(
    doc(db, "attendanceRules", "default"),
    {
      ...rules,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

function normalizeAttendanceTiers(rawTiers, fallbackDoc = null) {
  if (Array.isArray(rawTiers) && rawTiers.length > 0) {
    return rawTiers
      .map((t, idx) => ({
        id: t.id || `tier-${idx + 1}`,
        minPercent: Math.max(0, Math.min(100, Number(t.minPercent ?? 0))),
        points: Math.max(0, Number(t.points ?? 0)),
      }))
      .sort((a, b) => b.minPercent - a.minPercent);
  }

  const t1Min = Number(
    fallbackDoc?.tier1MinPercent ??
      fallbackDoc?.minAttendancePercentage ??
      fallbackDoc?.minAttendancePercent ??
      90
  );
  const t1Pts = Number(
    fallbackDoc?.tier1Points ?? fallbackDoc?.monthlyAttendanceBonus ?? 10
  );
  const t2Min = Number(fallbackDoc?.tier2MinPercent ?? 80);
  const t2Pts = Number(fallbackDoc?.tier2Points ?? 5);

  return [
    { id: "tier-1", minPercent: t1Min, points: t1Pts },
    { id: "tier-2", minPercent: t2Min, points: t2Pts },
  ].sort((a, b) => b.minPercent - a.minPercent);
}

export function resolveSemesterAttendanceRule(attendanceRulesDoc, semester) {
  const baseTiers = normalizeAttendanceTiers(
    attendanceRulesDoc?.tiers,
    attendanceRulesDoc
  );
  const base = {
    enabled: attendanceRulesDoc?.enabled !== false,
    tiers: baseTiers,
  };

  const override = attendanceRulesDoc?.semesterRules?.[semester];
  if (!override) return base;

  const overrideTiers = Array.isArray(override.tiers) && override.tiers.length > 0
    ? normalizeAttendanceTiers(override.tiers)
    : override.tier1MinPercent !== undefined || override.tier2MinPercent !== undefined
      ? normalizeAttendanceTiers(null, override)
      : baseTiers;

  return {
    enabled:
      override.enabled !== undefined ? Boolean(override.enabled) : base.enabled,
    tiers: overrideTiers,
  };
}

export function computeAttendanceRewardPoints(percentage, rule = {}) {
  if (rule.enabled === false) return 0;
  const pct = Number(percentage);
  if (Number.isNaN(pct) || pct < 0) return 0;

  const tiers = normalizeAttendanceTiers(rule.tiers, rule);
  for (const tier of tiers) {
    if (pct >= tier.minPercent && tier.points > 0) {
      return tier.points;
    }
  }
  return 0;
}

export async function saveStudentSemesterAttendance({
  student,
  semester,
  program,
  percentage,
  ruleConfig,
}) {
  const db = requireDb();
  const studentId = student?.id || student?.uid;
  if (!studentId) throw new Error("Student ID is required.");

  const pct = Number(percentage);
  if (Number.isNaN(pct) || pct < 0 || pct > 100) {
    throw new Error("Attendance percentage must be between 0 and 100.");
  }

  const normalizedPct = Number(pct.toFixed(1));
  const semLabel = (semester || "Semester 1").trim();
  const semKey = semLabel.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const recordId = `sem_${semKey}_${studentId}`;
  const today = new Date().toISOString().slice(0, 10);

  const [existingSnap, studentRecordsSnap, rulesSnap] = await Promise.all([
    getDoc(doc(db, "attendance", recordId)),
    getDocs(
      query(collection(db, "attendance"), where("studentId", "==", studentId))
    ),
    getDoc(doc(db, "attendanceRules", "default")),
  ]);

  const activeRule =
    ruleConfig ||
    resolveSemesterAttendanceRule(
      rulesSnap.exists() ? rulesSnap.data() : null,
      semLabel
    );

  const eligiblePoints = computeAttendanceRewardPoints(normalizedPct, activeRule);
  const prevAwarded = existingSnap.exists()
    ? Number(existingSnap.data()?.pointsAwarded || 0)
    : 0;
  let finalAwardedPoints = eligiblePoints;
  const delta = eligiblePoints - prevAwarded;

  if (delta > 0) {
    await adjustWalletInFirestore({
      studentId,
      action: "credit",
      points: delta,
      activity: "Attendance Bonus",
      reason: `${semLabel} attendance (${normalizedPct}%) qualified for +${delta} pts.`,
    });
  } else if (delta < 0) {
    try {
      await adjustWalletInFirestore({
        studentId,
        action: "deduct",
        points: Math.abs(delta),
        activity: "Attendance Adjustment",
        reason: `${semLabel} attendance updated to ${normalizedPct}%.`,
      });
    } catch {
      // Never force negative wallet balance if points were already spent
      finalAwardedPoints = prevAwarded;
    }
  }

  const progLabel = (program || student.program || "3-Year Program").trim();
  await setDoc(
    doc(db, "attendance", recordId),
    {
      id: recordId,
      mode: "semester_percentage",
      studentId,
      studentName: student.name || "",
      program: progLabel,
      semester: semLabel,
      course: `${semLabel} • ${progLabel}`,
      date: today,
      percentage: normalizedPct,
      pointsAwarded: finalAwardedPoints,
      status: eligiblePoints > 0 ? "Qualified" : "Recorded",
      updatedAt: serverTimestamp(),
      ...(existingSnap.exists() ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );

  // Compute overall student attendance % across saved semester records
  const semPercentages = new Map();
  studentRecordsSnap.docs.forEach((d) => {
    const data = d.data();
    if (
      data.mode === "semester_percentage" ||
      data.percentage !== undefined
    ) {
      semPercentages.set(d.id, Number(data.percentage || 0));
    }
  });
  semPercentages.set(recordId, normalizedPct);

  const allPctValues = Array.from(semPercentages.values());
  const overallPct =
    allPctValues.length > 0
      ? Number(
          (
            allPctValues.reduce((sum, val) => sum + val, 0) /
            allPctValues.length
          ).toFixed(1)
        )
      : normalizedPct;

  await setDoc(
    doc(db, "students", studentId),
    {
      attendancePercentage: overallPct,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  if (delta > 0) {
    await addDoc(collection(db, "notifications"), {
      userId: studentId,
      title: "Attendance Reward Credited!",
      body: `You scored ${normalizedPct}% in ${semLabel} and earned +${delta} reward points.`,
      type: "attendance",
      isRead: false,
      createdAt: serverTimestamp(),
    });
  }

  return {
    success: true,
    percentage: normalizedPct,
    pointsAwarded: finalAwardedPoints,
    pointsDelta: delta,
    overallPercentage: overallPct,
  };
}

// Tasks
export async function saveTask(taskId, taskData) {
  const db = requireDb();
  const ref = taskId ? doc(db, "tasks", taskId) : doc(collection(db, "tasks"));
  await setDoc(
    ref,
    {
      id: ref.id,
      title: taskData.title.trim(),
      description: (taskData.description || "").trim(),
      instructions: (taskData.instructions || "").trim(),
      deadline: taskData.deadline || "",
      rewardPoints: Number(taskData.rewardPoints || 0),
      status: taskData.status || "Active",
      updatedAt: serverTimestamp(),
      ...(taskId ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );
  return ref.id;
}

export async function deleteTask(taskId) {
  const db = requireDb();
  await deleteDoc(doc(db, "tasks", taskId));
}

export async function reviewTaskSubmissionViaFunction(payload) {
  try {
    const fn = httpsCallable(getFirebaseFunctions(), "reviewTaskSubmission");
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    if (!isFunctionUnavailable(err)) throw err;
    const db = requireDb();
    const { submissionId, status, feedback } = payload;

    let creditInfo = null;
    await runTransaction(db, async (tx) => {
      const subRef = doc(db, "taskSubmissions", submissionId);
      const subSnap = await tx.get(subRef);
      if (!subSnap.exists()) throw new Error("Task submission not found.");
      const sub = subSnap.data();

      let rewardPoints = Number(sub.pointsAwarded || 0);
      if (status === "Approved" && sub.status !== "Approved" && sub.taskId) {
        const taskSnap = await tx.get(doc(db, "tasks", sub.taskId));
        const pts = Number(taskSnap.data()?.rewardPoints || 0);
        if (pts > 0) {
          rewardPoints = pts;
          creditInfo = {
            studentId: sub.studentId,
            points: pts,
            taskTitle: sub.taskTitle || taskSnap.data()?.title || "Task Reward",
          };
        }
      }

      tx.update(subRef, {
        status,
        feedback: feedback || "",
        pointsAwarded: status === "Approved" ? rewardPoints : 0,
        updatedAt: serverTimestamp(),
      });
    });

    if (creditInfo) {
      await adjustWalletInFirestore({
        studentId: creditInfo.studentId,
        action: "credit",
        points: creditInfo.points,
        activity: "Task Completion",
        reason: `Approved submission: ${creditInfo.taskTitle}`,
        idempotencyKey: `task_${submissionId}`,
      });
    }

    return { success: true };
  }
}

// Settings & Conversion
export async function fetchSettingsBundle() {
  const db = requireDb();
  const [generalSnap, rewardsSnap, conversionSnap, attendanceSnap] =
    await Promise.all([
      getDoc(doc(db, "settings", "general")),
      getDoc(doc(db, "settings", "rewards")),
      getDoc(doc(db, "settings", "conversion")),
      getDoc(doc(db, "attendanceRules", "default")),
    ]);

  return {
    general: generalSnap.exists() ? generalSnap.data() : null,
    rewards: rewardsSnap.exists() ? rewardsSnap.data() : null,
    conversion: conversionSnap.exists() ? conversionSnap.data() : null,
    attendanceRules: attendanceSnap.exists() ? attendanceSnap.data() : null,
  };
}

export async function saveSettingsDoc(docId, data) {
  const db = requireDb();
  await setDoc(
    doc(db, "settings", docId),
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function saveAdminProfileDoc(uid, data) {
  const db = requireDb();
  await setDoc(
    doc(db, "admins", uid),
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export const DEFAULT_ACADEMY_COURSES = [
  {
    id: "ccna-networking",
    title: "CCNA (Networking)",
    shortDescription:
      "Routing, switching, IP connectivity & enterprise network fundamentals.",
    fullDescription:
      "Master networking fundamentals, IP connectivity, routing, switching, and security basics for Cisco CCNA global certification.",
    duration: "6 Months",
    price: 18000,
    requiredPoints: 120,
    purchaseRewardPoints: 25,
    status: "Active",
  },
  {
    id: "comptia-linux-plus",
    title: "CompTIA Linux+",
    shortDescription:
      "Linux system administration, shell scripting, services & security hardening.",
    fullDescription:
      "Hands-on system administration covering Linux shell scripting, permissions, services, networking, and security.",
    duration: "6 Months",
    price: 16000,
    requiredPoints: 180,
    purchaseRewardPoints: 20,
    status: "Active",
  },
  {
    id: "aws-cloud",
    title: "AWS Cloud",
    shortDescription:
      "Core AWS compute, IAM, VPC networking, S3 storage & cloud operations.",
    fullDescription:
      "Build and deploy scalable cloud infrastructure using core AWS compute, storage, IAM, and VPC services.",
    duration: "6 Months",
    price: 22000,
    requiredPoints: 60,
    purchaseRewardPoints: 30,
    status: "Active",
  },
  {
    id: "palo-alto-firewall",
    title: "Palo Alto / Check Point",
    shortDescription:
      "Next-generation firewall architecture, NAT, App-ID & VPN perimeter defense.",
    fullDescription:
      "Next-generation firewall deployment, App-ID, Threat Prevention, VPN tunnels, and enterprise perimeter defense.",
    duration: "6 Months",
    price: 20000,
    requiredPoints: 80,
    purchaseRewardPoints: 25,
    status: "Active",
  },
  {
    id: "cisco-meraki-cloud",
    title: "Cisco Meraki Cloud",
    shortDescription:
      "Cloud-managed enterprise switching, wireless LAN, SD-WAN & Auto-VPN.",
    fullDescription:
      "Cloud-managed enterprise switching, wireless LAN, SD-WAN, and centralized dashboard operations.",
    duration: "4 Months",
    price: 15000,
    requiredPoints: 80,
    purchaseRewardPoints: 20,
    status: "Active",
  },
  {
    id: "ccnp-enterprise",
    title: "CCNP",
    shortDescription:
      "Advanced OSPF/BGP routing, SD-Access, assurance & network automation.",
    fullDescription:
      "Enterprise routing, BGP, SD-Access, network assurance, and automation for senior network engineering roles.",
    duration: "8 Months",
    price: 26000,
    requiredPoints: 200,
    purchaseRewardPoints: 40,
    status: "Active",
  },
];

export const DEFAULT_ACADEMY_PROGRAMS = [
  {
    id: "prog-2-year",
    name: "2-Year Program",
    displayLabel: "2-Year Program (4 Semester Tests)",
    semesters: ["Semester 1", "Semester 2", "Semester 3", "Semester 4"],
    status: "Active",
  },
  {
    id: "prog-3-year",
    name: "3-Year Program",
    displayLabel: "3-Year Program (6 Semester Tests)",
    semesters: [
      "Semester 1",
      "Semester 2",
      "Semester 3",
      "Semester 4",
      "Semester 5",
      "Semester 6",
    ],
    status: "Active",
  },
];

export async function fetchProgramsConfig() {
  const db = requireDb();
  const snap = await getDoc(doc(db, "settings", "programs"));
  if (snap.exists() && Array.isArray(snap.data()?.programs) && snap.data().programs.length > 0) {
    return snap.data().programs;
  }
  return DEFAULT_ACADEMY_PROGRAMS;
}

export async function saveProgramsConfig(programs) {
  const db = requireDb();
  const normalized = (programs || []).map((p, idx) => ({
    id: p.id || `prog-${idx + 1}-${Date.now()}`,
    name: String(p.name || "").trim(),
    displayLabel:
      String(p.displayLabel || "").trim() ||
      `${String(p.name || "").trim()} (${(p.semesters || []).length} Semesters)`,
    semesters: Array.isArray(p.semesters)
      ? p.semesters.map((s) => String(s).trim()).filter(Boolean)
      : ["Semester 1"],
    status: p.status || "Active",
  }));

  await setDoc(
    doc(db, "settings", "programs"),
    {
      programs: normalized,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return normalized;
}

export const STATIC_GLOBAL_CERTIFICATIONS = [
  {
    id: "cert_ms_sc300",
    name: "Identity & Access Administrator (Entra ID)",
    vendorName: "Microsoft",
    examCode: "SC-300",
    category: "Cloud Identity",
    shortDescription:
      "Implement Microsoft Entra ID identity management, authentication, and access governance.",
    description:
      "Microsoft SC-300 Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 30,
    availability: 50,
    keyTopics: [
      "Microsoft Entra ID & Hybrid Identity",
      "Conditional Access & MFA",
      "Workload Identities & App Access",
      "Identity Governance & Access Reviews",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_ms_sc200",
    name: "Security Operations Analyst (SOC)",
    vendorName: "Microsoft",
    examCode: "SC-200",
    category: "Cybersecurity",
    shortDescription:
      "Mitigate threats using Microsoft Defender XDR, Sentinel SIEM, and KQL threat hunting.",
    description:
      "Microsoft SC-200 Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 30,
    availability: 50,
    keyTopics: [
      "Microsoft Defender XDR Incident Response",
      "Microsoft Sentinel SIEM & SOAR",
      "KQL Threat Hunting & Detection Rules",
      "Endpoint & Cloud Security Operations",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_ms_az104",
    name: "Azure Administrator Associate",
    vendorName: "Microsoft",
    examCode: "AZ-104",
    category: "CloudOps",
    shortDescription:
      "Manage Azure compute, virtual networking, storage, identities, and cloud governance.",
    description:
      "Microsoft AZ-104 Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 30,
    availability: 50,
    keyTopics: [
      "Azure Subscriptions, RBAC & Governance",
      "Azure Storage & Virtual Machines",
      "Virtual Networks, Peering & Load Balancers",
      "Azure Monitor, Backup & Recovery",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_ms_az700",
    name: "Azure Network Engineer Associate",
    vendorName: "Microsoft",
    examCode: "AZ-700",
    category: "Networking",
    shortDescription:
      "Design, implement, and secure hybrid networking, ExpressRoute, and private access in Azure.",
    description:
      "Microsoft AZ-700 Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 30,
    availability: 50,
    keyTopics: [
      "Core Azure VNet & Hybrid Connectivity",
      "ExpressRoute & Site-to-Site VPNs",
      "Application Gateway, Front Door & Traffic Manager",
      "Azure Firewall & Network Security Groups",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_aws_soa_c03",
    name: "AWS CloudOps Engineer Associate",
    vendorName: "AWS",
    examCode: "SOA-C03",
    category: "CloudOps",
    shortDescription:
      "Deploy, automate, monitor, and maintain fault-tolerant workloads on Amazon Web Services.",
    description:
      "AWS SOA-C03 Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 65,
    availability: 40,
    keyTopics: [
      "CloudWatch Monitoring, Logging & Alarms",
      "EC2 High Availability, Auto Scaling & ELB",
      "VPC Networking, Route 53 & CloudFront",
      "IAM Security, KMS & Compliance Automation",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_palo_pcnsp",
    name: "Network Security Professional",
    vendorName: "Palo Alto Networks",
    examCode: "PCNSP",
    category: "Cybersecurity",
    shortDescription:
      "Configure and operate Palo Alto next-generation firewalls, App-ID, and Threat Prevention.",
    description:
      "Palo Alto PCNSP Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 85,
    availability: 30,
    keyTopics: [
      "NGFW Architecture, Zones & Security Profiles",
      "App-ID, User-ID & SSL Decryption",
      "WildFire, Threat & URL Filtering",
      "GlobalProtect & Site-to-Site IPSec VPN",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_juniper_jncia",
    name: "JNCIA-Junos (Associate)",
    vendorName: "Juniper Networks",
    examCode: "JN0-104",
    category: "Networking",
    shortDescription:
      "Build core Junos OS CLI configuration, routing fundamentals, and policy skills.",
    description:
      "Juniper JN0-104 Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 85,
    availability: 30,
    keyTopics: [
      "Junos OS Architecture & Packet Processing",
      "CLI Configuration, Rollback & Rescue",
      "Interfaces, Static & OSPF Routing Basics",
      "Routing Policies & Firewall Filters",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_cisco_ccna",
    name: "CCNA",
    vendorName: "Cisco",
    examCode: "200-301",
    category: "Networking",
    shortDescription:
      "Master IP connectivity, VLAN switching, OSPF routing, security fundamentals, and automation.",
    description:
      "Cisco CCNA (200-301) Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 120,
    availability: 30,
    keyTopics: [
      "Network Fundamentals & OSI Model",
      "VLANs, STP & EtherChannel Switching",
      "IPv4/IPv6 Subnetting & OSPF Routing",
      "ACLs, NAT, Security & Network Automation",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_checkpoint_ccsa",
    name: "CCSA (Security Administrator)",
    vendorName: "Check Point",
    examCode: "156-215.82",
    category: "Cybersecurity",
    shortDescription:
      "Deploy and manage Check Point Security Gateways, SmartConsole policies, and Threat Prevention.",
    description:
      "Check Point CCSA (156-215.82) Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 120,
    availability: 25,
    keyTopics: [
      "Gaia OS & Security Management Architecture",
      "SmartConsole Rulebase, NAT & SIC",
      "Site-to-Site & Remote Access VPN",
      "SmartLog Monitoring & Threat Prevention",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_cisco_meraki",
    name: "Meraki Solutions Specialist",
    vendorName: "Cisco | Meraki",
    examCode: "500-220 ECMS",
    category: "Networking",
    shortDescription:
      "Design and operate cloud-managed Meraki MX SD-WAN, MS switching, and MR wireless networks.",
    description:
      "Cisco Meraki (500-220 ECMS) Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 120,
    availability: 25,
    keyTopics: [
      "Meraki Cloud Dashboard & Organizations",
      "MS Cloud Switching & MR Wireless RF",
      "MX Security Appliances & Auto-VPN",
      "Meraki Insights, API & Troubleshooting",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_cisco_sdwan",
    name: "SD-WAN Implementation",
    vendorName: "Cisco",
    examCode: "300-415 ENSDWI",
    category: "SD-WAN",
    shortDescription:
      "Design, deploy, and manage Cisco Catalyst SD-WAN overlays, controllers, and security policies.",
    description:
      "Cisco SD-WAN (300-415 ENSDWI) Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 120,
    availability: 25,
    keyTopics: [
      "vManage, vSmart & vBond Controller Fabric",
      "WAN Edge Onboarding & Feature Templates",
      "OMP Routing, TLOCs & Data Policies",
      "Application-Aware Routing & Direct Cloud Access",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_comptia_linux",
    name: "Linux+",
    vendorName: "CompTIA",
    examCode: "XK0-006",
    category: "Linux",
    shortDescription:
      "Administer enterprise Linux servers covering shell scripting, storage, networking, and hardening.",
    description:
      "CompTIA Linux+ (XK0-006) Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 155,
    availability: 20,
    keyTopics: [
      "Linux System Management & systemd",
      "LVM Storage, Permissions & Package Control",
      "Networking, Firewalld & SELinux Hardening",
      "Bash Scripting, Git & Container Operations",
    ],
    type: "certification",
    status: "Active",
  },
  {
    id: "cert_cisco_ccnp",
    name: "CCNP Enterprise",
    vendorName: "Cisco",
    examCode: "350-401 + 300-410",
    category: "Networking",
    shortDescription:
      "Architect dual-stack enterprise infrastructure with advanced BGP/OSPF, SD-Access, and automation.",
    description:
      "Cisco CCNP Enterprise (350-401 + 300-410) Global IT Certification voucher redeemable with reward points.",
    requiredPoints: 265,
    availability: 15,
    keyTopics: [
      "ENCOR Architecture, VRF, LISP & VXLAN",
      "Advanced OSPF, EIGRP & MP-BGP Routing",
      "MPLS, DMVPN & Infrastructure Security",
      "Python, RESTCONF & Telemetry Assurance",
    ],
    type: "certification",
    status: "Active",
  },
];

export const DEFAULT_ACADEMY_REWARDS = STATIC_GLOBAL_CERTIFICATIONS;

export async function saveGlobalCertification(certId, certData) {
  const db = requireDb();
  const ref = certId
    ? doc(db, "rewards", certId)
    : doc(collection(db, "rewards"));
  const cleanName = String(certData.name || "").trim();
  const cleanVendor = String(certData.vendorName || "IPST").trim();
  const cleanExam = String(certData.examCode || "").trim();
  await setDoc(
    ref,
    {
      id: ref.id,
      name: cleanName,
      vendorName: cleanVendor,
      examCode: cleanExam,
      category: String(certData.category || "Networking").trim(),
      shortDescription: String(certData.shortDescription || certData.description || "").trim(),
      description: String(
        certData.shortDescription ||
          certData.description ||
          `${cleanVendor} ${cleanName} Global IT Certification`
      ).trim(),
      requiredPoints: Math.max(0, Number(certData.requiredPoints || 0)),
      availability: Math.max(0, Number(certData.availability ?? 25)),
      keyTopics: Array.isArray(certData.keyTopics) ? certData.keyTopics : [],
      type: "certification",
      status: certData.status || "Active",
      updatedAt: serverTimestamp(),
      ...(certId ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );
  return ref.id;
}

export async function deleteGlobalCertification(certId) {
  const db = requireDb();
  await deleteDoc(doc(db, "rewards", certId));
}

export async function syncStaticCertificationsToDatabase() {
  const db = requireDb();
  const ops = STATIC_GLOBAL_CERTIFICATIONS.map((cert) =>
    setDoc(
      doc(db, "rewards", cert.id),
      {
        ...cert,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    )
  );
  await Promise.all(ops);
  return STATIC_GLOBAL_CERTIFICATIONS.length;
}

export const DEFAULT_POINT_RULES = [
  {
    id: "rule-referral-admission",
    activityName: "Referral Admission",
    category: "Referral",
    points: 20,
    description: "Awarded when a referred student verifies and joins an IPST program.",
    enabled: true,
  },
  {
    id: "rule-attendance-90",
    activityName: "Attendance Bonus (>= 90%)",
    category: "Attendance",
    points: 10,
    description: "Program-based attendance consistency reward.",
    enabled: true,
  },
  {
    id: "rule-semester-top3",
    activityName: "Semester Test Top 3",
    category: "Special Activity",
    points: 10,
    description: "Awarded to top 3 candidates in 6-month semester examination.",
    enabled: true,
  },
  {
    id: "rule-semester-80pct",
    activityName: "Semester Marks (>= 80%)",
    category: "Special Activity",
    points: 5,
    description: "Awarded for scoring 80% or above in semester evaluation.",
    enabled: true,
  },
];

export async function seedDefaultAcademyCatalog() {
  const db = requireDb();
  const ops = [];

  for (const r of STATIC_GLOBAL_CERTIFICATIONS) {
    ops.push(
      setDoc(
        doc(db, "rewards", r.id),
        {
          ...r,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true }
      )
    );
  }

  ops.push(
    setDoc(
      doc(db, "settings", "programs"),
      {
        programs: DEFAULT_ACADEMY_PROGRAMS,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    )
  );

  for (const rule of DEFAULT_POINT_RULES) {
    ops.push(
      setDoc(
        doc(db, "pointRules", rule.id),
        {
          ...rule,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true }
      )
    );
  }

  ops.push(
    setDoc(
      doc(db, "settings", "rewards"),
      {
        referralRewardPoints: 20,
        referralRewardsEnabled: true,
        autoNotifyRewards: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    )
  );

  ops.push(
    setDoc(
      doc(db, "attendanceRules", "default"),
      {
        enabled: true,
        tier1MinPercent: 90,
        tier1Points: 10,
        tier2MinPercent: 80,
        tier2Points: 5,
        perPresentClassPoints: 2,
        weeklyAttendanceBonus: 5,
        monthlyAttendanceBonus: 10,
        minAttendancePercent: 90,
        rewardsEnabled: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    )
  );

  await Promise.all(ops);
}
