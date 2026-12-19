import { DIRS, SWIPE_FIRST, SWIPE_AGAIN, SWIPE_RATIO } from "./config.js";

const KEY_DIRS = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
  W: "up",
  S: "down",
  A: "left",
  D: "right"
};

function bindHold(el, down, up) {
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    down();
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => {
    el.addEventListener(ev, (e) => {
      e.preventDefault();
      if (up) up();
    });
  });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}

export class InputController {
  constructor({
    game,
    audio,
    digBtn,
    fillBtn,
    onTogglePause,
    onToggleSound,
    onStartOrRestart,
    onEscape
  }) {
    this.game = game;
    this.audio = audio;
    this.swipes = {};
    this.heldDirs = [];

    bindHold(digBtn, () => game.pressAction("dig"), () => game.releaseAction("dig"));
    bindHold(fillBtn, () => game.pressAction("fill"), () => game.releaseAction("fill"));

    this.bindSwipeEvents();
    this.bindKeyboardEvents({ onTogglePause, onToggleSound, onStartOrRestart, onEscape });
    this.bindGesturePrevention();
  }

  getHeldDirection() {
    return this.heldDirs.length ? this.heldDirs[this.heldDirs.length - 1] : null;
  }

  clearHeldState() {
    this.heldDirs = [];
    this.swipes = {};
    this.game.releaseAction(null);
  }

  swipeDirection(dx, dy, preferTurn) {
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    const horiz = dx > 0 ? "right" : "left";
    const vert = dy > 0 ? "down" : "up";
    const player = this.game.player;
    if (preferTurn && player && player.dir) {
      if (DIRS[player.dir].x !== 0) return ay >= ax * (2 / 3) ? vert : horiz;
      return ax >= ay * (2 / 3) ? horiz : vert;
    }
    return ax > ay ? horiz : vert;
  }

  swipeStart(id, x, y) {
    this.audio.ensure();
    this.swipes[id] = { x, y, dir: null };
  }

  swipeMove(id, x, y) {
    const st = this.swipes[id];
    if (!st) return;
    const dx = x - st.x;
    const dy = y - st.y;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);

    if (!st.dir) {
      if (Math.max(ax, ay) < SWIPE_FIRST) return;
      st.dir = this.swipeDirection(dx, dy, true);
      this.game.setDirection(st.dir);
      st.x = x;
      st.y = y;
      return;
    }

    if (Math.max(ax, ay) < SWIPE_AGAIN) return;
    if (Math.max(ax, ay) < Math.min(ax, ay) * SWIPE_RATIO) return;
    st.dir = this.swipeDirection(dx, dy, false);
    this.game.setDirection(st.dir);
    st.x = x;
    st.y = y;
  }

  swipeEnd(id) {
    delete this.swipes[id];
  }

  swipeExcluded(e) {
    const t = e.target;
    return !!(t && t.closest && (t.closest("button") || t.closest("#helpOverlay") || t.closest("a")));
  }

  bindSwipeEvents() {
    window.addEventListener("pointerdown", (e) => {
      if (this.swipeExcluded(e)) return;
      try {
        document.documentElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
      this.swipeStart(e.pointerId, e.clientX, e.clientY);
    });

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!this.swipes[e.pointerId]) return;
        e.preventDefault();
        this.swipeMove(e.pointerId, e.clientX, e.clientY);
      },
      { passive: false }
    );

    ["pointerup", "pointercancel"].forEach((ev) => {
      window.addEventListener(ev, (e) => this.swipeEnd(e.pointerId));
    });

    if (!window.PointerEvent) {
      window.addEventListener(
        "touchstart",
        (e) => {
          if (this.swipeExcluded(e)) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            this.swipeStart(t.identifier, t.clientX, t.clientY);
          }
        },
        { passive: true }
      );
      window.addEventListener(
        "touchmove",
        (e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (this.swipes[t.identifier]) {
              e.preventDefault();
              this.swipeMove(t.identifier, t.clientX, t.clientY);
            }
          }
        },
        { passive: false }
      );
      ["touchend", "touchcancel"].forEach((ev) => {
        window.addEventListener(ev, (e) => {
          for (let i = 0; i < e.changedTouches.length; i++) {
            this.swipeEnd(e.changedTouches[i].identifier);
          }
        });
      });
    }
  }

  bindKeyboardEvents({ onTogglePause, onToggleSound, onStartOrRestart, onEscape }) {
    document.addEventListener("keydown", (e) => {
      const dir = KEY_DIRS[e.key];
      if (dir) {
        e.preventDefault();
        if (!this.heldDirs.includes(dir)) {
          this.heldDirs.push(dir);
        }
        this.game.setDirection(dir);
        return;
      }

      if (e.key === "z" || e.key === "Z" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        if (!e.repeat) this.game.pressAction("dig");
      } else if (e.key === "x" || e.key === "X" || e.key === "k" || e.key === "K") {
        e.preventDefault();
        if (!e.repeat) this.game.pressAction("fill");
      } else if (e.key === "p" || e.key === "P") {
        onTogglePause();
      } else if (e.key === "m" || e.key === "M") {
        onToggleSound();
      } else if (e.key === "Escape") {
        onEscape();
      } else if (e.key === "Enter" || e.key === " ") {
        if (this.game.state === "title" || this.game.state === "gameover") {
          e.preventDefault();
          onStartOrRestart();
        }
      }
    });

    document.addEventListener("keyup", (e) => {
      const dir = KEY_DIRS[e.key];
      if (dir) {
        this.heldDirs = this.heldDirs.filter((d) => d !== dir);
        return;
      }
      if (e.key === "z" || e.key === "Z" || e.key === "j" || e.key === "J") {
        this.game.releaseAction("dig");
      }
      if (e.key === "x" || e.key === "X" || e.key === "k" || e.key === "K") {
        this.game.releaseAction("fill");
      }
    });

    window.addEventListener("blur", () => this.clearHeldState());
  }

  bindGesturePrevention() {
    document.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
    ["gesturestart", "gesturechange", "gestureend"].forEach((ev) => {
      document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
    });
    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches && e.touches.length > 1) e.preventDefault();
      },
      { passive: false }
    );
  }
}
