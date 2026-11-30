
import { GESTURES } from "./gestures.data.js";

export function initUI() {
  const els = {
    video: document.getElementById("video"),
    canvas: document.getElementById("overlay"),
    status: document.getElementById("status"),
    detected: document.getElementById("detected"),
    log: document.getElementById("logList"),
    vocab: document.getElementById("vocab"),
    startBtn: document.getElementById("startBtn"),
    stopBtn: document.getElementById("stopBtn"),
    muteBtn: document.getElementById("muteBtn")
  };
  els.ctx = els.canvas.getContext("2d");

  renderVocabChips(els.vocab);
  return els;
}

function renderVocabChips(vocabEl) {
  GESTURES.forEach((g) => {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.textContent = g.label;
    vocabEl.appendChild(chip);
  });
}

export function setStatus(els, html) {
  els.status.innerHTML = html;
}

export function setDetectedLabel(els, text) {
  els.detected.textContent = text;
}

export function logRecognition(els, label) {
  const li = document.createElement("li");
  const time = new Date().toLocaleTimeString();
  li.innerHTML = `<span>${label}</span><span class="t">${time}</span>`;
  els.log.prepend(li);
  while (els.log.children.length > 15) els.log.removeChild(els.log.lastChild);
}

export function setButtonsRunning(els, isRunning) {
  els.startBtn.disabled = isRunning;
  els.stopBtn.disabled = !isRunning;
}

export function drawLandmarksOnCanvas(els, landmarks) {
  const { canvas, ctx, video } = els;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (window.drawConnectors) {
    drawConnectors(ctx, landmarks, Hands.HAND_CONNECTIONS, { color: "#4fd1c5", lineWidth: 3 });
    drawLandmarks(ctx, landmarks, { color: "#7c9cff", lineWidth: 1, radius: 3 });
  }
  ctx.restore();
}

export function clearCanvas(els) {
  els.ctx.clearRect(0, 0, els.canvas.width, els.canvas.height);
}
