// ==========================================
// GeoInfotech — Authentication Service
// ==========================================

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  deleteDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, UserRole } from '../types';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// ---- Sign Up with Email/Password ----
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<UserProfile> {
  const userCred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(userCred.user, { displayName });

  const profile: UserProfile = {
    uid: userCred.user.uid,
    email: email.toLowerCase(),
    displayName,
    role: 'user',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isActive: true,
  };

  await setDoc(doc(db, 'users', userCred.user.uid), profile);
  return profile;
}

// ---- Sign In with Email/Password ----
export async function signInWithEmail(email: string, password: string): Promise<UserProfile> {
  const userCred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await getUserProfile(userCred.user.uid);
  if (!profile) throw new Error('User profile not found');
  if (!profile.isActive) throw new Error('Account is deactivated. Contact your administrator.');
  return profile;
}

// ---- Sign In with Google ----
export async function signInWithGoogle(): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;

  let profile = await getUserProfile(user.uid);

  if (!profile) {
    profile = {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || 'User',
      photoURL: user.photoURL || undefined,
      role: 'user',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isActive: true,
    };
    await setDoc(doc(db, 'users', user.uid), profile);
  } else if (!profile.isActive) {
    await signOut(auth);
    throw new Error('Account is deactivated. Contact your administrator.');
  }

  return profile;
}

// ---- Sign Out ----
export async function logOut(): Promise<void> {
  await signOut(auth);
}

// ---- Forgot Password ----
export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

// ---- OTP Generation & Verification ----
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function storeOTP(email: string, otp: string): Promise<void> {
  const otpRef = doc(db, 'otpVerifications', email.toLowerCase());
  await setDoc(otpRef, {
    email: email.toLowerCase(),
    otp,
    createdAt: Date.now(),
    expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
    verified: false,
  });
}

export async function verifyOTP(email: string, otp: string): Promise<boolean> {
  const otpRef = doc(db, 'otpVerifications', email.toLowerCase());
  const otpDoc = await getDoc(otpRef);

  if (!otpDoc.exists()) return false;

  const data = otpDoc.data();
  if (data.otp !== otp) return false;
  if (Date.now() > data.expiresAt) return false;
  if (data.verified) return false;

  await updateDoc(otpRef, { verified: true });
  return true;
}

// ---- User Profile Management ----
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  return docSnap.data() as UserProfile;
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  const docRef = doc(db, 'users', uid);
  await updateDoc(docRef, { ...data, updatedAt: Date.now() });
}

// ---- Admin Functions ----
export async function getAllUsers(): Promise<UserProfile[]> {
  const q = query(collection(db, 'users'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as UserProfile);
}

export async function setUserRole(uid: string, role: UserRole): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { role, updatedAt: Date.now() });
}

export async function toggleUserActive(uid: string, isActive: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { isActive, updatedAt: Date.now() });
}

export async function deleteUserProfile(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid));
}

// ---- Admin Auth (separate login for /admin route) ----
export async function signInAdmin(email: string, password: string): Promise<UserProfile> {
  const userCred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await getUserProfile(userCred.user.uid);

  if (!profile) {
    await signOut(auth);
    throw new Error('Profile not found');
  }

  if (profile.role !== 'admin' && profile.role !== 'superadmin') {
    await signOut(auth);
    throw new Error('Insufficient privileges. Admin or SuperAdmin access required.');
  }

  if (!profile.isActive) {
    await signOut(auth);
    throw new Error('Account is deactivated.');
  }

  return profile;
}
