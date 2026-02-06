// ==========================================
// GeoInfotech — AI Analysis Service
// ==========================================
// This service handles integration with Google Cloud Vision API / Vertex AI
// for object detection, people detection, label classification, text detection,
// and cross-referencing against the user's reference database.
//
// SETUP REQUIRED:
// 1. Enable Cloud Vision API in your GCP project
// 2. Create a Cloud Function that proxies requests to Vision API
// 3. Set REACT_APP_ANALYSIS_ENDPOINT in your .env file
//
// The Cloud Function approach keeps your API key secure on the server side.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { ImageAnalysis, MissionImage, ReferenceEntry, DatabaseMatch, MissionAISummary } from '../types';

const ANALYSIS_ENDPOINT = process.env.REACT_APP_ANALYSIS_ENDPOINT || '/api/analyze';

// ---- Analyze Single Image ----
export async function analyzeImage(image: MissionImage, userId: string): Promise<ImageAnalysis> {
  // Update status to processing
  await updateDoc(doc(db, 'missionImages', image.id), { analysisStatus: 'processing' });

  try {
    // Call the analysis endpoint (Cloud Function)
    const response = await fetch(ANALYSIS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageUrl: image.fileUrl,
        userId,
        features: ['LABEL_DETECTION', 'OBJECT_LOCALIZATION', 'TEXT_DETECTION', 'IMAGE_PROPERTIES', 'FACE_DETECTION'],
      }),
    });

    if (!response.ok) {
      throw new Error(`Analysis API returned ${response.status}`);
    }

    const result = await response.json();

    // Parse Vision API response into our format
    const analysis = parseVisionResponse(result);

    // Cross-reference with user's reference database
    const dbMatches = await crossReferenceDatabase(image, userId, result);
    analysis.dbMatches = dbMatches;

    // Save analysis results
    await updateDoc(doc(db, 'missionImages', image.id), {
      analysis,
      analysisStatus: 'completed',
    });

    // Update mission analyzed count
    const missionRef = doc(db, 'missions', image.missionId);
    const missionSnap = await getDoc(missionRef);
    if (missionSnap.exists()) {
      const missionData = missionSnap.data();
      await updateDoc(missionRef, {
        analyzedCount: (missionData.analyzedCount || 0) + 1,
        status: 'analyzing',
        updatedAt: Date.now(),
      });
    }

    return analysis;
  } catch (error) {
    await updateDoc(doc(db, 'missionImages', image.id), { analysisStatus: 'failed' });
    throw error;
  }
}

// ---- Parse Vision API Response ----
function parseVisionResponse(response: any): ImageAnalysis {
  const startTime = Date.now();

  // Parse labels
  const labels = (response.labelAnnotations || []).map((l: any) => ({
    description: l.description,
    score: l.score,
  }));

  // Parse objects
  const objects = (response.localizedObjectAnnotations || []).map((o: any) => ({
    name: o.name,
    score: o.score,
    boundingBox: normalizeBoundingPoly(o.boundingPoly),
  }));

  // Parse people (from face detection + object detection "Person")
  const faces = response.faceAnnotations || [];
  const personObjects = objects.filter((o: any) => o.name.toLowerCase() === 'person');
  const people = [
    ...faces.map((f: any, i: number) => ({
      score: f.detectionConfidence || 0.9,
      boundingBox: normalizeBoundingPoly(f.boundingPoly),
      isDbMatch: false,
    })),
    ...personObjects.map((p: any) => ({
      score: p.score,
      boundingBox: p.boundingBox,
      isDbMatch: false,
    })),
  ];

  // Parse text
  const textAnnotations = response.textAnnotations || [];
  const text = textAnnotations.length > 0
    ? [{
        text: textAnnotations[0].description || '',
        score: 1.0,
        boundingBox: textAnnotations[0].boundingPoly
          ? normalizeBoundingPoly(textAnnotations[0].boundingPoly)
          : { x: 0, y: 0, width: 1, height: 1 },
      }]
    : [];

  // Parse colors
  const colorInfo = response.imagePropertiesAnnotation?.dominantColors?.colors || [];
  const colors = colorInfo.slice(0, 5).map((c: any) => ({
    red: c.color?.red || 0,
    green: c.color?.green || 0,
    blue: c.color?.blue || 0,
    score: c.score || 0,
    pixelFraction: c.pixelFraction || 0,
  }));

  return {
    labels,
    objects: objects.filter((o: any) => o.name.toLowerCase() !== 'person'),
    people,
    text,
    colors,
    dbMatches: [],
    analyzedAt: Date.now(),
    processingTimeMs: Date.now() - startTime,
  };
}

// ---- Normalize Bounding Poly ----
function normalizeBoundingPoly(poly: any): { x: number; y: number; width: number; height: number } {
  if (!poly?.normalizedVertices?.length && !poly?.vertices?.length) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const vertices = poly.normalizedVertices || poly.vertices;
  const xs = vertices.map((v: any) => v.x || 0);
  const ys = vertices.map((v: any) => v.y || 0);

  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

// ---- Cross-Reference Database ----
async function crossReferenceDatabase(
  image: MissionImage,
  userId: string,
  visionResponse: any
): Promise<DatabaseMatch[]> {
  try {
    // Get user's reference entries
    const refQuery = query(
      collection(db, 'referenceEntries'),
      where('userId', '==', userId),
      where('embeddingStatus', '==', 'ready')
    );
    const refSnap = await getDocs(refQuery);
    const references = refSnap.docs.map((d) => d.data() as ReferenceEntry);

    if (references.length === 0) return [];

    // Call cross-reference endpoint
    const response = await fetch(`${ANALYSIS_ENDPOINT}/cross-reference`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageUrl: image.fileUrl,
        referenceIds: references.map((r) => r.id),
        userId,
      }),
    });

    if (!response.ok) return [];

    const matches = await response.json();

    return (matches || []).map((m: any) => {
      const ref = references.find((r) => r.id === m.referenceId);
      return {
        referenceId: m.referenceId,
        referenceName: ref?.name || 'Unknown',
        category: ref?.categoryName || 'Unknown',
        confidence: m.confidence,
        boundingBox: m.boundingBox || { x: 0, y: 0, width: 0, height: 0 },
        metadata: ref?.metadata || {},
      };
    });
  } catch (error) {
    console.error('Cross-reference failed:', error);
    return [];
  }
}

// ---- Generate Mission AI Summary ----
export async function generateMissionSummary(missionId: string): Promise<MissionAISummary> {
  const imgQuery = query(
    collection(db, 'missionImages'),
    where('missionId', '==', missionId),
    where('analysisStatus', '==', 'completed')
  );
  const imgSnap = await getDocs(imgQuery);
  const images = imgSnap.docs.map((d) => d.data() as MissionImage);

  let totalObjects = 0;
  let totalPeople = 0;
  let totalDbMatches = 0;
  const labelCounts: Record<string, number> = {};
  const objectCounts: Record<string, number> = {};
  const dbMatchCounts: Record<string, { name: string; category: string; count: number; totalConf: number }> = {};

  for (const img of images) {
    if (!img.analysis) continue;

    totalObjects += img.analysis.objects.length;
    totalPeople += img.analysis.people.length;
    totalDbMatches += img.analysis.dbMatches.length;

    for (const label of img.analysis.labels) {
      labelCounts[label.description] = (labelCounts[label.description] || 0) + 1;
    }

    for (const obj of img.analysis.objects) {
      objectCounts[obj.name] = (objectCounts[obj.name] || 0) + 1;
    }

    for (const match of img.analysis.dbMatches) {
      if (!dbMatchCounts[match.referenceId]) {
        dbMatchCounts[match.referenceId] = {
          name: match.referenceName,
          category: match.category,
          count: 0,
          totalConf: 0,
        };
      }
      dbMatchCounts[match.referenceId].count++;
      dbMatchCounts[match.referenceId].totalConf += match.confidence;
    }
  }

  const topLabels = Object.entries(labelCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([label, count]) => ({ label, count }));

  const topObjects = Object.entries(objectCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  const dbMatches = Object.entries(dbMatchCounts)
    .map(([refId, data]) => ({
      refId,
      refName: data.name,
      category: data.category,
      count: data.count,
      avgConfidence: data.totalConf / data.count,
    }))
    .sort((a, b) => b.count - a.count);

  const summary: MissionAISummary = {
    totalObjects,
    totalPeople,
    totalDbMatches,
    topLabels,
    topObjects,
    dbMatches,
  };

  // Save summary to mission
  await updateDoc(doc(db, 'missions', missionId), { aiSummary: summary, updatedAt: Date.now() });

  return summary;
}

// ---- Batch Analyze All Pending Images in a Mission ----
export async function batchAnalyzeMission(missionId: string, userId: string): Promise<void> {
  const imgQuery = query(
    collection(db, 'missionImages'),
    where('missionId', '==', missionId),
    where('analysisStatus', '==', 'pending')
  );
  const imgSnap = await getDocs(imgQuery);
  const images = imgSnap.docs.map((d) => d.data() as MissionImage);

  await updateDoc(doc(db, 'missions', missionId), { status: 'analyzing', updatedAt: Date.now() });

  // Process images sequentially to avoid rate limiting
  for (const image of images) {
    try {
      await analyzeImage(image, userId);
    } catch (error) {
      console.error(`Failed to analyze image ${image.id}:`, error);
    }
  }

  // Generate summary after all images are analyzed
  await generateMissionSummary(missionId);
  await updateDoc(doc(db, 'missions', missionId), { status: 'completed', updatedAt: Date.now() });
}

// ---- Demo/Simulated Analysis (for testing without API) ----
export function generateDemoAnalysis(): ImageAnalysis {
  const labels = [
    { description: 'Urban area', score: 0.95 },
    { description: 'Building', score: 0.92 },
    { description: 'Road', score: 0.88 },
    { description: 'Vehicle', score: 0.85 },
    { description: 'Infrastructure', score: 0.82 },
    { description: 'Residential', score: 0.78 },
  ];

  const objects = [
    { name: 'Building', score: 0.94, boundingBox: { x: 0.1, y: 0.1, width: 0.3, height: 0.4 } },
    { name: 'Car', score: 0.89, boundingBox: { x: 0.5, y: 0.6, width: 0.15, height: 0.1 } },
    { name: 'Tree', score: 0.87, boundingBox: { x: 0.7, y: 0.2, width: 0.2, height: 0.3 } },
  ];

  const people = [
    { score: 0.82, boundingBox: { x: 0.4, y: 0.5, width: 0.05, height: 0.12 }, isDbMatch: false },
  ];

  return {
    labels,
    objects,
    people,
    text: [],
    colors: [
      { red: 120, green: 140, blue: 100, score: 0.3, pixelFraction: 0.25 },
      { red: 80, green: 80, blue: 80, score: 0.25, pixelFraction: 0.2 },
      { red: 200, green: 200, blue: 210, score: 0.2, pixelFraction: 0.15 },
    ],
    dbMatches: [],
    analyzedAt: Date.now(),
    processingTimeMs: 2340,
  };
}
