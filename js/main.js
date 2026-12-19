import { AudioEngine } from "./audio.js";
import { Renderer } from "./renderer.js";
import { Game } from "./game.js";
import { InputController } from "./input.js";

const canvas = document.getElementById("game");
const banner = document.getElementById("banner");
const bannerTitle = document.getElementById("bannerTitle");
const bannerText = document.getElementById("bannerText");
const startBtn = document.getElementById("startBtn");
const toast = document.getElementById("toast");
const digBtn = document.getElementById("digBtn");
const fillBtn = document.getElementById("fillBtn");
const pauseBtn = document.getElementById("pauseBtn");
const soundBtn = document.getElementById("soundBtn");
const helpBtn = document.getElementById("helpBtn");
const helpOverlay = document.getElementById("helpOverlay");
const helpClose = document.getElementById("helpClose");

const hudEls = {
  score: document.getElementById("hudScore"),
  hiScore: document.getElementById("hudHi"),
  pattern: document.getElementById("hudPattern"),
  aliens: document.getElementById("hudAliens"),
  lives: document.getElementById("hudLives")
};

const ui = {
  updateHud({ score, hiScore, pattern, aliens, lives }) {
    hudEls.score.textContent = score;
    hudEls.hiScore.textContent = hiScore;
    hudEls.pattern.textContent = pattern;
    hudEls.aliens.textContent = aliens;
    hudEls.lives.textContent = lives;
  },
  showBanner(title, htmlText, showStart) {
    bannerTitle.textContent = title;
    bannerTitle.hidden = false;
    bannerText.innerHTML = htmlText;
    bannerText.hidden = false;
    startBtn.style.display = showStart ? "" : "none";
    banner.classList.remove("titleMode");
    banner.hidden = false;
  },
  showTitleBanner() {
    bannerTitle.hidden = true;
    bannerText.hidden = true;
    startBtn.style.display = "";
    banner.classList.add("titleMode");
    banner.hidden = false;
  },
  hideBanner() {
    banner.hidden = true;
  },
  showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
  },
  hideToast() {
    toast.hidden = true;
  },
  refreshButtons(actionHeld) {
    digBtn.classList.toggle("on", actionHeld === "dig");
    fillBtn.classList.toggle("on", actionHeld === "fill");
  },
  setPaused(isPaused) {
    pauseBtn.textContent = isPaused ? "▶" : "II";
  },
  setStartButtonLabel(label) {
    startBtn.textContent = label;
  }
};

const audio = new AudioEngine();
const renderer = new Renderer(canvas);
const game = new Game({ audio, ui });

let helpPausedGame = false;

function closeHelp() {
  if (helpOverlay.hidden) return;
  helpOverlay.hidden = true;
  if (helpPausedGame && game.paused) game.togglePause();
  helpPausedGame = false;
}

function openHelp() {
  helpOverlay.hidden = false;
  helpPausedGame = game.state === "playing" && !game.paused;
  if (helpPausedGame) game.togglePause();
}

function startOrRestart() {
  audio.ensure();
  startBtn.textContent = "スタート";
  game.startGame();
}

function toggleSound() {
  const on = audio.toggle();
  soundBtn.textContent = on ? "音" : "×";
}

const input = new InputController({
  game,
  audio,
  digBtn,
  fillBtn,
  onTogglePause: () => game.togglePause(),
  onToggleSound: toggleSound,
  onStartOrRestart: startOrRestart,
  onEscape: () => {
    if (!helpOverlay.hidden) closeHelp();
    else if (game.state === "playing") game.togglePause();
  }
});

startBtn.addEventListener("click", startOrRestart);
pauseBtn.addEventListener("click", () => game.togglePause());
soundBtn.addEventListener("click", toggleSound);
helpBtn.addEventListener("click", openHelp);
helpClose.addEventListener("click", closeHelp);

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state === "playing" && !game.paused) {
    game.togglePause();
  }
});

game.initTitle();

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;
  game.update(dt, input.getHeldDirection());
  renderer.draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
