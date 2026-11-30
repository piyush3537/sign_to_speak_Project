
import { extractFeatures, classifyGesture, featureKey } from "./gestureClassifier.js";
import { createHandTracker, startCamera } from "./handTracker.js";
import { createSpeaker } from "./speech.js";
import * as ui from "./ui.js";

const STABLE_FRAMES_REQUIRED = 8; // ~1s at typical webcam frame rates

const els = ui.initUI();
const speaker = createSpeaker();

let activeCamera = null;
let lastSpokenId = null;
let stableKey = "";
let stableCount = 0;

function onResults(results) {
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    ui.clearCanvas(els);
    ui.setDetectedLabel(els, "—");
    lastSpokenId = null;
    stableKey = "";
    stableCount = 0;
    return;
  }

  const landmarks = results.multiHandLandmarks[0];
  ui.drawLandmarksOnCanvas(els, landmarks);

  const features = extractFeatures(landmarks);
  const key = featureKey(features);
  stableCount = key === stableKey ? stableCount + 1 : 1;
  stableKey = key;

  const gesture = classifyGesture(features);

  if (!gesture) {
    ui.setDetectedLabel(els, "…");
    lastSpokenId = null;
    return;
  }

  if (stableCount < STABLE_FRAMES_REQUIRED) return;

  ui.setDetectedLabel(els, gesture.label);
  if (lastSpokenId !== gesture.id) {
    speaker.speak(gesture.say);
    ui.logRecognition(els, gesture.label);
    lastSpokenId = gesture.id;
  }
}

const { hands } = createHandTracker({ videoEl: els.video, onResults });

els.startBtn.addEventListener("click", async () => {
  els.startBtn.disabled = true;
  ui.setStatus(els, "Requesting camera access…");
  try {
    activeCamera = await startCamera({ videoEl: els.video, hands });
    ui.setButtonsRunning(els, true);
    ui.setStatus(els, "<b>● Live</b> — hold a sign steady for about a second.");
  } catch (err) {
    ui.setStatus(els, `Camera access failed: ${err.message}`);
    els.startBtn.disabled = false;
  }
});

els.stopBtn.addEventListener("click", () => {
  if (activeCamera) activeCamera.stop();
  activeCamera = null;
  ui.clearCanvas(els);
  ui.setDetectedLabel(els, "—");
  ui.setButtonsRunning(els, false);
  ui.setStatus(els, "Camera is off.");
});

els.muteBtn.addEventListener("click", () => {
  const muted = speaker.toggleMute();
  els.muteBtn.textContent = muted ? "🔇 Audio off" : "🔊 Audio on";
});
