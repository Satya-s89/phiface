import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import type { Point2D } from '../types/face';

let landmarkerInstance: FaceLandmarker | null = null;
let loadingPromise: Promise<FaceLandmarker> | null = null;

export interface DetectionOutput {
  landmarks: Point2D[];
  transformationMatrix?: number[];
}

export async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (landmarkerInstance) return landmarkerInstance;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks('/wasm');
    try {
      landmarkerInstance = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/face_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'IMAGE',
        numFaces: 1,
        minFaceDetectionConfidence: 0.45,
        minFacePresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: true,
      });
    } catch {
      // Fallback to CPU delegate if WebGL/GPU delegate fails on device
      landmarkerInstance = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/models/face_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        numFaces: 1,
        minFaceDetectionConfidence: 0.45,
        minFacePresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: true,
      });
    }
    return landmarkerInstance;
  })();

  return loadingPromise;
}

export async function detectFaceInImage(
  image: HTMLImageElement
): Promise<DetectionOutput | null> {
  const landmarker = await getFaceLandmarker();
  const result = landmarker.detect(image);

  if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
    return null;
  }

  const rawLandmarks = result.faceLandmarks[0];
  const landmarks: Point2D[] = rawLandmarks.map((pt) => ({
    x: pt.x,
    y: pt.y,
    z: pt.z,
  }));

  const matrixData = result.facialTransformationMatrixes?.[0]?.data;
  const transformationMatrix = matrixData ? Array.from(matrixData) : undefined;

  return {
    landmarks,
    transformationMatrix,
  };
}
