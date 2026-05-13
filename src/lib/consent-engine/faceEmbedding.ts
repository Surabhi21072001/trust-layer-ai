'use client';

// Models served locally from /public/models (avoids CDN 404s)
const MODEL_URL = '/models';

let modelsLoaded = false;

async function ensureModels(): Promise<void> {
  if (modelsLoaded) return;
  const faceapi = await import('face-api.js');
  await Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  modelsLoaded = true;
}

export type EmbeddingResult =
  | { ok: true; embedding: number[] }
  | { ok: false; error: 'no_face' | 'multiple_faces' | 'embedding_failed' };

/**
 * Loads face-api models, detects faces in the image element,
 * and returns the 128-d face descriptor. Does NOT store the image.
 */
export async function extractFaceEmbedding(
  imgElement: HTMLImageElement
): Promise<EmbeddingResult> {
  try {
    await ensureModels();
    const faceapi = await import('face-api.js');

    const detections = await faceapi
      .detectAllFaces(imgElement, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.7 }))
      .withFaceLandmarks()
      .withFaceDescriptors();

    if (detections.length === 0) return { ok: false, error: 'no_face' };

    // If multiple faces detected, use the largest (most prominent) one by bounding box area.
    // This handles busy backgrounds where the model picks up distant/partial faces.
    const primary = detections.reduce((best, d) => {
      const area = d.detection.box.width * d.detection.box.height;
      const bestArea = best.detection.box.width * best.detection.box.height;
      return area > bestArea ? d : best;
    });

    return { ok: true, embedding: Array.from(primary.descriptor) };
  } catch (err) {
    console.error('[faceEmbedding] error:', err);
    return { ok: false, error: 'embedding_failed' };
  }
}
