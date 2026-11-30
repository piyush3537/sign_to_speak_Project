

/**
 * @param {{videoEl: HTMLVideoElement, onResults: (results:any)=>void}} opts
 * @returns {{ hands: any }}
 */
export function createHandTracker({ videoEl, onResults }) {
  const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });
  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.6
  });
  hands.onResults(onResults);
  return { hands };
}

/**
 * Starts the webcam and begins feeding frames into the Hands model.
 * Throws if getUserMedia is denied/unavailable — caller should catch.
 * @param {{videoEl: HTMLVideoElement, hands: any}} opts
 * @returns {Promise<{ camera: any, stop: () => void }>}
 */
export async function startCamera({ videoEl, hands }) {
  const camera = new Camera(videoEl, {
    onFrame: async () => { await hands.send({ image: videoEl }); },
    width: 640,
    height: 480
  });
  await camera.start();
  return {
    camera,
    stop() {
      camera.stop();
      const tracks = videoEl.srcObject ? videoEl.srcObject.getTracks() : [];
      tracks.forEach((t) => t.stop());
    }
  };
}
