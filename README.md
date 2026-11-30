# SignSpeak AI

An AI-assisted sign-to-audio converter: a webcam feed is tracked with
MediaPipe Hands, hand shapes are classified into a defined sign vocabulary,
and each recognized sign is converted to spoken audio using the Web Speech
API. Pure client-side JavaScript — no backend, no build step.

## Project structure

```
signspeak-ai/
├── index.html              Page markup, loads MediaPipe + app scripts
├── css/
│   └── styles.css          All styling
├── src/
│   ├── main.js              Entry point — wires the modules together
│   ├── handTracker.js        MediaPipe Hands / Camera wrapper
│   ├── gestureClassifier.js  Landmark → feature vector → gesture matching
│   ├── gestures.data.js      The gesture vocabulary (edit this to extend)
│   └── ui.js                 DOM rendering (status, log, vocab chips)
├── docs/
│   └── ARCHITECTURE.md      Pipeline diagram + design notes (useful for viva)
└── README.md
```

Each module has a single responsibility, which keeps the classification
logic testable independently of the camera/DOM, and makes it easy to point
to a specific file when explaining a specific part of the pipeline.

## How to run

Camera access requires a **secure context** — `https://` or
`http://localhost`. Opening `index.html` directly as a `file://` path will
fail with a permission error.

**In VS Code:**
1. Install the **Live Server** extension (by Ritwick Dey).
2. Right-click `index.html` → **Open with Live Server**.
3. Click **Start camera** and allow the permission prompt.

**Or from a terminal:**
```bash
python3 -m http.server 5500
# then open http://localhost:5500
```

## How it works (pipeline)

1. **Capture** — `handTracker.js` starts the webcam and feeds frames into
   MediaPipe Hands, which returns 21 normalized (x, y, z) landmarks per
   detected hand.
2. **Feature extraction** — `gestureClassifier.js`'s `extractFeatures()`
   turns those 21 points into a compact feature vector: whether each of
   the five fingers is extended or curled, plus which way the thumb is
   pointing (for telling "thumbs up" from "thumbs down").
3. **Classification** — `classifyGesture()` matches that feature vector
   against the vocabulary defined in `gestures.data.js`.
4. **Stability filter** — `main.js` only accepts a gesture once it's held
   for ~8 consecutive frames (~1 second), to avoid flickering between
   signs while your hand is moving into position.
5. **Output** — the matched gesture's text is shown on screen, spoken via
   `speech.js` (`SpeechSynthesisUtterance`), and appended to the
   recognition log.

## Current vocabulary

Numbers (One–Four), common gestures (Hello, Stop, Yes, No, Call Me, Rock
On, I Love You), and a couple of static ASL handshapes (L). Full list and
emoji are shown live in the app's sidebar.

## Scope & limitations (read before a viva/demo)

This is a **rule-based geometric classifier**, not a trained machine
learning model, and it is **not full ASL recognition**:
- It only distinguishes signs by which fingers are extended/curled plus
  coarse thumb direction. Many real ASL letters (e.g. M, N, T, S) differ
  only by exact thumb placement between or across fingers, which this
  heuristic can't reliably separate — they're intentionally left out
  rather than mis-classified.
- It assumes the hand is held roughly upright facing the camera; thumb
  direction detection especially depends on this.
- It recognizes **static** handshapes only — signs involving motion (like
  the ASL letters J and Z) are out of scope.

## Extending it

- **Add a new sign:** add an entry to the `GESTURES` array in
  `src/gestures.data.js` with its finger pattern — no other file needs to
  change.
- **Improve accuracy / go beyond finger on-off states:** replace the
  binary extend/curl check in `gestureClassifier.js` with continuous curl
  angles, or swap the whole classifier for a small trained model (e.g. a
  TensorFlow.js network trained on landmark data you collect from this
  same pipeline) to support a much larger or more precise vocabulary.
- **Support two-handed signs:** `handTracker.js` currently requests
  `maxNumHands: 1`; raising this and extending `extractFeatures()` to
  take both hands is the natural next step.

## Troubleshooting

- **"Permission denied" with no browser prompt** — you're likely on a
  `file://` page or an embedded preview. Run it via Live Server /
  `localhost` as described above.
- Check your OS-level camera privacy settings allow your browser.
- Only one app/tab can use the camera at a time.
