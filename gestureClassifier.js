
import { GESTURES } from "./gestures.data.js";

// MediaPipe Hands landmark indices used below.
const TIP = { thumb: 4, index: 8, middle: 12, ring: 16, pinky: 20 };
const PIP = { index: 6, middle: 10, ring: 14, pinky: 18 };
const THUMB_IP = 3;
const WRIST = 0;

/**
 * Decide whether a non-thumb finger is extended by comparing the
 * tip's height to its pip joint's height (MediaPipe's y grows
 * downward). Extended fingers point up, so tip.y < pip.y.
 * @returns {0|1}
 */
function isFingerExtended(landmarks, tipIdx, pipIdx) {
  return landmarks[tipIdx].y < landmarks[pipIdx].y ? 1 : 0;
}

/**
 * The thumb doesn't bend the same way as the other fingers, so it's
 * classified separately: "extended" means the tip is noticeably
 * farther from the wrist than the thumb's IP joint is.
 * @returns {0|1}
 */
function isThumbExtended(landmarks) {
  const wrist = landmarks[WRIST];
  const tipDist = distance(landmarks[TIP.thumb], wrist);
  const ipDist = distance(landmarks[THUMB_IP], wrist);
  return tipDist > ipDist * 1.15 ? 1 : 0;
}

/**
 * When the thumb is extended, work out roughly which way it's
 * pointing (used to tell "thumbs up" from "thumbs down", which
 * otherwise share the same finger pattern).
 * Assumes the hand is roughly upright facing the camera — see
 * README "Scope & limitations".
 * @returns {'up'|'down'|'side'|'none'}
 */
function thumbDirection(landmarks, thumbExtended) {
  if (!thumbExtended) return "none";
  const dy = landmarks[TIP.thumb].y - landmarks[WRIST].y;
  const dx = Math.abs(landmarks[TIP.thumb].x - landmarks[WRIST].x);
  if (Math.abs(dy) > dx) return dy < 0 ? "up" : "down";
  return "side";
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * @param {Array<{x:number,y:number,z:number}>} landmarks - 21 points from MediaPipe Hands
 * @returns {{thumb:0|1, index:0|1, middle:0|1, ring:0|1, pinky:0|1, thumbDir:string}}
 */
export function extractFeatures(landmarks) {
  const thumb = isThumbExtended(landmarks);
  return {
    thumb,
    index: isFingerExtended(landmarks, TIP.index, PIP.index),
    middle: isFingerExtended(landmarks, TIP.middle, PIP.middle),
    ring: isFingerExtended(landmarks, TIP.ring, PIP.ring),
    pinky: isFingerExtended(landmarks, TIP.pinky, PIP.pinky),
    thumbDir: thumbDirection(landmarks, thumb)
  };
}

/**
 * Match a FeatureVector against the gesture vocabulary.
 * @param {ReturnType<typeof extractFeatures>} features
 * @returns {object|null} the matching entry from GESTURES, or null
 */
export function classifyGesture(features) {
  const pat = [features.thumb, features.index, features.middle, features.ring, features.pinky];
  for (const gesture of GESTURES) {
    if (!arraysEqual(gesture.pattern, pat)) continue;
    if (gesture.thumbDir && gesture.thumbDir !== features.thumbDir) continue;
    return gesture;
  }
  return null;
}

/** A stable string key for a FeatureVector — used to debounce flicker. */
export function featureKey(features) {
  return `${features.thumb}${features.index}${features.middle}${features.ring}${features.pinky}:${features.thumbDir}`;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
