// ==========================================
// GeoInfotech — Missions Service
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
  limit,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
} from 'firebase/storage';
import { db, storage } from './firebase';
import { Mission, MissionImage, MissionType, MissionStatus } from '../types';

// ---- Create Mission ----
export async function createMission(
  userId: string,
  name: string,
  description: string,
  type: MissionType,
  tags: string[],
  hlsUrl?: string
): Promise<Mission> {
  const missionRef = doc(collection(db, 'missions'));
  const mission: Mission = {
    id: missionRef.id,
    userId,
    name,
    description,
    type,
    status: 'created',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    imageCount: 0,
    analyzedCount: 0,
    hlsUrl: hlsUrl || undefined,
    tags,
  };

  await setDoc(missionRef, mission);
  return mission;
}

// ---- Get User Missions ----
export async function getUserMissions(userId: string): Promise<Mission[]> {
  const q = query(
    collection(db, 'missions'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as Mission);
}

// ---- Get Single Mission ----
export async function getMission(missionId: string): Promise<Mission | null> {
  const docRef = doc(db, 'missions', missionId);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  return docSnap.data() as Mission;
}

// ---- Update Mission ----
export async function updateMission(missionId: string, data: Partial<Mission>): Promise<void> {
  await updateDoc(doc(db, 'missions', missionId), { ...data, updatedAt: Date.now() });
}

// ---- Delete Mission ----
export async function deleteMission(missionId: string, userId: string): Promise<void> {
  // Delete all images from storage
  const storageRef = ref(storage, `missions/${userId}/${missionId}`);
  try {
    const fileList = await listAll(storageRef);
    await Promise.all(fileList.items.map((item) => deleteObject(item)));
  } catch (e) {
    // Storage folder may not exist
  }

  // Delete image documents
  const imgQuery = query(collection(db, 'missionImages'), where('missionId', '==', missionId));
  const imgSnap = await getDocs(imgQuery);
  await Promise.all(imgSnap.docs.map((d) => deleteDoc(d.ref)));

  // Delete mission document
  await deleteDoc(doc(db, 'missions', missionId));
}

// ---- Upload Image ----
export async function uploadMissionImage(
  file: File,
  missionId: string,
  userId: string,
  onProgress?: (progress: number) => void
): Promise<MissionImage> {
  const imageId = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storagePath = `missions/${userId}/${missionId}/${imageId}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress?.(progress);
      },
      (error) => reject(error),
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

        const imageDoc: MissionImage = {
          id: imageId,
          missionId,
          userId,
          fileName: file.name,
          fileUrl: downloadURL,
          uploadedAt: Date.now(),
          fileSize: file.size,
          analysisStatus: 'pending',
        };

        await setDoc(doc(db, 'missionImages', imageId), imageDoc);

        // Update mission image count
        const missionRef = doc(db, 'missions', missionId);
        const missionSnap = await getDoc(missionRef);
        if (missionSnap.exists()) {
          const current = missionSnap.data() as Mission;
          await updateDoc(missionRef, {
            imageCount: (current.imageCount || 0) + 1,
            status: 'uploading',
            updatedAt: Date.now(),
          });
        }

        resolve(imageDoc);
      }
    );
  });
}

// ---- Get Mission Images ----
export async function getMissionImages(missionId: string): Promise<MissionImage[]> {
  const q = query(
    collection(db, 'missionImages'),
    where('missionId', '==', missionId),
    orderBy('uploadedAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as MissionImage);
}

// ---- Get Single Image ----
export async function getMissionImage(imageId: string): Promise<MissionImage | null> {
  const docRef = doc(db, 'missionImages', imageId);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  return docSnap.data() as MissionImage;
}

// ---- Update Image Analysis ----
export async function updateImageAnalysis(
  imageId: string,
  analysis: any,
  status: 'completed' | 'failed'
): Promise<void> {
  await updateDoc(doc(db, 'missionImages', imageId), {
    analysis,
    analysisStatus: status,
  });
}

// ---- Real-time Mission Listener ----
export function subscribeMission(missionId: string, callback: (mission: Mission | null) => void): Unsubscribe {
  return onSnapshot(doc(db, 'missions', missionId), (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data() as Mission);
    } else {
      callback(null);
    }
  });
}

// ---- Real-time Images Listener ----
export function subscribeMissionImages(
  missionId: string,
  callback: (images: MissionImage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'missionImages'),
    where('missionId', '==', missionId),
    orderBy('uploadedAt', 'desc')
  );
  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map((d) => d.data() as MissionImage));
  });
}

// ---- Get all missions (admin) ----
export async function getAllMissions(): Promise<Mission[]> {
  const q = query(collection(db, 'missions'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as Mission);
}
