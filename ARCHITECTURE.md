# Architecture

## Pipeline

```
 Webcam                MediaPipe Hands         gestureClassifier.js        gestures.data.js
┌────────┐   frames   ┌────────────────┐  21 landmarks  ┌──────────────┐  pattern   ┌───────────────┐
│ video  │───────────▶│ hand landmark  │───────────────▶│ extractFeat- │───────────▶│ classifyGesture│
│ stream │             │ detection      │                │ ures()       │  match     │ (vocabulary)   │
└────────┘             └────────────────┘                └──────────────┘            └───────┬───────┘
                                                                                               │ matched
                                                                                               ▼
                                                                        ┌───────────────────────────────┐
                                                                        │ main.js: stability filter       │
                                                                        │ (require ~8 stable frames)      │
                                                                        └───────────────┬───────────────┘
                                                                                        │ confirmed sign
                                                     ┌──────────────────────────────────┼──────────────────┐
                                                     ▼                                                     ▼
                                           ┌──────────────────┐                                 ┌──────────────────┐
                                           │ ui.js             │                                 │ speech.js          │
                                           │ (on-screen label, │                                 │ (SpeechSynthesis-  │
                                           │  recognition log) │                                 │  Utterance → audio)│
                                           └──────────────────┘                                 └──────────────────┘
```

## Module responsibilities

| Module | Responsibility |
|---|---|
| `handTracker.js` | Owns all MediaPipe Hands / Camera API calls |
| `gestureClassifier.js` | Pure functions: landmarks → features → matched gesture |
| `gestures.data.js` | Declarative vocabulary (data, not logic) |
| `ui.js` | DOM rendering only, no business logic |
| `speech.js` | Wraps `window.speechSynthesis` |
| `main.js` | Orchestrates the above; holds the stability-filter state |

## Why a stability filter?

Per-frame classification is noisy — a hand transitioning between two
signs briefly passes through unrelated finger patterns. Requiring a
gesture to match for several consecutive frames before it's accepted
(and spoken) trades a small amount of latency for much more reliable
output, without needing any temporal smoothing model.

## Why split `gestures.data.js` from `gestureClassifier.js`?

Keeping the vocabulary as plain data (rather than embedding `if`
statements per gesture) means new signs can be added by a non-programmer
reviewer, is easy to unit-test (`classifyGesture(fixedFeatureVector)`),
and keeps a clean line between "what we recognize" and "how we recognize
it" — useful to point to directly when explaining design decisions.
