// ==========================================
// GeoInfotech — Reference Database Service
// ==========================================

import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
} from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from './firebase';
import { ReferenceCategory, ReferenceEntry } from '../types';

// ---- Categories ----
export async function createCategory(
  userId: string,
  name: string,
  description: string,
  icon: string,
  color: string
): Promise<ReferenceCategory> {
  const catRef = doc(collection(db, 'referenceCategories'));
  const category: ReferenceCategory = {
    id: catRef.id,
    userId,
    name,
    description,
    icon,
    color,
    entryCount: 0,
    createdAt: Date.now(),
  };
  await setDoc(catRef, category);
  return category;
}

export async function getUserCategories(userId: string): Promise<ReferenceCategory[]> {
  const q = query(
    collection(db, 'referenceCategories'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as ReferenceCategory);
}

export async function updateCategory(
  categoryId: string,
  data: Partial<ReferenceCategory>
): Promise<void> {
  await updateDoc(doc(db, 'referenceCategories', categoryId), data);
}

export async function deleteCategory(categoryId: string, userId: string): Promise<void> {
  // Delete all entries in this category
  const entriesQuery = query(
    collection(db, 'referenceEntries'),
    where('categoryId', '==', categoryId)
  );
  const entriesSnap = await getDocs(entriesQuery);
  for (const entryDoc of entriesSnap.docs) {
    const entry = entryDoc.data() as ReferenceEntry;
    // Delete images from storage
    for (const url of entry.imageUrls) {
      try {
        const storageRef = ref(storage, url);
        await deleteObject(storageRef);
      } catch (e) { /* ignore */ }
    }
    await deleteDoc(entryDoc.ref);
  }

  await deleteDoc(doc(db, 'referenceCategories', categoryId));
}

// ---- Reference Entries ----
export async function createReferenceEntry(
  userId: string,
  categoryId: string,
  categoryName: string,
  name: string,
  description: string,
  metadata: Record<string, string>,
  files: File[]
): Promise<ReferenceEntry> {
  const entryRef = doc(collection(db, 'referenceEntries'));

  // Upload reference images
  const imageUrls: string[] = [];
  for (const file of files) {
    const storagePath = `references/${userId}/${categoryId}/${entryRef.id}/${file.name}`;
    const storageRef = ref(storage, storagePath);
    const snapshot = await uploadBytesResumable(storageRef, file);
    const url = await getDownloadURL(snapshot.ref);
    imageUrls.push(url);
  }

  const entry: ReferenceEntry = {
    id: entryRef.id,
    userId,
    categoryId,
    categoryName,
    name,
    description,
    metadata,
    imageUrls,
    thumbnailUrl: imageUrls[0] || undefined,
    embeddingStatus: 'pending',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await setDoc(entryRef, entry);

  // Update category entry count
  const catRef = doc(db, 'referenceCategories', categoryId);
  const catSnap = await getDoc(catRef);
  if (catSnap.exists()) {
    const catData = catSnap.data() as ReferenceCategory;
    await updateDoc(catRef, { entryCount: (catData.entryCount || 0) + 1 });
  }

  return entry;
}

export async function getCategoryEntries(
  categoryId: string,
  userId: string
): Promise<ReferenceEntry[]> {
  const q = query(
    collection(db, 'referenceEntries'),
    where('categoryId', '==', categoryId),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as ReferenceEntry);
}

export async function getAllUserEntries(userId: string): Promise<ReferenceEntry[]> {
  const q = query(
    collection(db, 'referenceEntries'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as ReferenceEntry);
}

export async function getEntry(entryId: string): Promise<ReferenceEntry | null> {
  const docRef = doc(db, 'referenceEntries', entryId);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  return docSnap.data() as ReferenceEntry;
}

export async function updateEntry(
  entryId: string,
  data: Partial<ReferenceEntry>
): Promise<void> {
  await updateDoc(doc(db, 'referenceEntries', entryId), { ...data, updatedAt: Date.now() });
}

export async function deleteEntry(entryId: string, categoryId: string): Promise<void> {
  const entryDoc = await getDoc(doc(db, 'referenceEntries', entryId));
  if (entryDoc.exists()) {
    const entry = entryDoc.data() as ReferenceEntry;
    // Delete images from storage
    for (const url of entry.imageUrls) {
      try {
        const storageRef = ref(storage, url);
        await deleteObject(storageRef);
      } catch (e) { /* ignore */ }
    }
  }

  await deleteDoc(doc(db, 'referenceEntries', entryId));

  // Update category count
  const catRef = doc(db, 'referenceCategories', categoryId);
  const catSnap = await getDoc(catRef);
  if (catSnap.exists()) {
    const catData = catSnap.data() as ReferenceCategory;
    await updateDoc(catRef, { entryCount: Math.max(0, (catData.entryCount || 0) - 1) });
  }
}
