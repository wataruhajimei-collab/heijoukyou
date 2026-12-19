import {
  DIRS, DIR_NAMES, OPP, DIG_INTERVAL, MAX_HOLES, PROLIFERATE_AT,
  PATTERNS, ALIEN_SPEED, TRAP_TIME, SCORE_RANGE,
  PLAYER_SPEED, TURN_BEFORE, TURN_AFTER, BUFFER_TIME,
  rand, choice
} from "./config.js";
import { tileKey, isStreet, generateMaze, randomStreetTile } from "./maze.js";
import { ALIEN_TYPES } from "./sprites.js";

function makePlayer() {
  return {
    tx: 9,
    ty: 12,
    x: 9,
    y: 12,
    dir: null,
    facing: "up",
    desired: null,
    desiredT: 0,
    walkPhase: 0,
    movingVisual: false,
    deadT: 0
  };
}

function makeAlien(x, y, kind = 0) {
  return {
    tx: x,
    ty: y,
    nx: null,
    ny: null,
    x,
    y,
    dir: choice(DIR_NAMES),
    kind: kind % ALIEN_TYPES.length,
    state: "free",
    trapTimer: 0,
    fallTime: 0,
    stun: 0,
    phase: Math.random() * 10
  };
}

function turnLimit(offset, moveSign) {
  if (moveSign !== 0 && offset !== 0 && Math.sign(offset) === moveSign) {
    return TURN_AFTER;
  }
  return TURN_BEFORE;
}

export class Game {
  constructor({ audio, ui }) {
    this.audio = audio;
    this.ui = ui;

    this.state = "title"; // title / intro / playing / dying / clear / gameover
    this.paused = false;
    this.score = 0;
    this.hiScore = 0;
    this.lives = 3;
    this.pattern = 1;
    this.loopCount = 0;
    this.nextExtend = 10000;

    this.walls = {};
    this.holes = {};
    this.player = null;
    this.aliens = [];

    this.stageTime = 0;
    this.proliferating = false;
    this.proliferateTimer = 0;
    this.warned = false;

    this.stateTimer = 0;
    this.titleT = 0;
    this.toastTimer = 0;
    this.shake = 0;
    this.particles = [];
    this.popups = [];

    this.actionHeld = null;
    this.actionTimer = 0;
    this.swing = 0;
    this.remainingAtDeath = 4;
  }

  cfg() {
    return PATTERNS[(this.pattern - 1) % 9];
  }

  holeAt(x, y) {
    return this.holes[tileKey(x, y)] || null;
  }

  playerPassable(x, y) {
    return isStreet(this.walls, x, y) && !this.holeAt(x, y);
  }

  alienPassable(x, y) {
    return isStreet(this.walls, x, y);
  }

  initTitle() {
    this.titleT = 0;
    this.walls = generateMaze();
    this.holes = {};
    this.player = makePlayer();
    this.aliens = [];
    for (let i = 0; i < 4; i++) {
      const sp = randomStreetTile({
        walls: this.walls,
        holes: this.holes,
        player: this.player,
        aliens: this.aliens,
        minDistFromPlayer: 9
      });
      this.aliens.push(makeAlien(sp.x, sp.y, i));
    }
    this.syncHud();
  }

  startStage(alienCount) {
    this.walls = generateMaze();
    this.holes = {};
    this.particles = [];
    this.popups = [];
    this.player = makePlayer();
    this.aliens = [];
    for (let i = 0; i < alienCount; i++) {
      const p = randomStreetTile({
        walls: this.walls,
        holes: this.holes,
        player: this.player,
        aliens: this.aliens,
        minDistFromPlayer: 9
      });
      this.aliens.push(makeAlien(p.x, p.y, i + this.pattern - 1));
    }
    this.stageTime = 0;
    this.proliferating = false;
    this.proliferateTimer = 0;
    this.warned = false;
    this.actionHeld = null;
    this.ui.refreshButtons(null);
    this.syncHud();
  }

  startGame() {
    this.paused = false;
    this.ui.setPaused(false);
    this.score = 0;
    this.lives = 3;
    this.pattern = 1;
    this.loopCount = 0;
    this.nextExtend = 10000;
    this.startStage(this.cfg().n);
    this.ui.showBanner(
      "PATTERN 1",
      "エイリアン 4匹。穴を掘って待ち伏せよ。<br>交差点の手前でスワイプ／キー入力すると自動で曲がる。",
      false
    );
    this.state = "intro";
    this.stateTimer = 1.6;
    this.syncHud();
  }

  togglePause() {
    if (this.state !== "playing") return false;
    this.paused = !this.paused;
    if (this.paused) {
      this.actionHeld = null;
      this.ui.refreshButtons(null);
    }
    this.ui.setPaused(this.paused);
    return this.paused;
  }

  syncHud() {
    this.ui.updateHud({
      score: this.score,
      hiScore: Math.max(this.hiScore, this.score),
      pattern: this.pattern,
      aliens: this.aliens.length,
      lives: Math.max(this.lives, 0)
    });
  }

  showToast(msg, sec = 2.2) {
    this.toastTimer = sec;
    this.ui.showToast(msg);
  }

  addScore(n, x, y, label = "") {
    this.score += n;
    this.popups.push({ x, y, text: label + n, t: 0 });
    if (this.score >= this.nextExtend) {
      this.lives++;
      this.nextExtend += 20000;
      this.showToast("衛士が1人増えた！", 2.4);
      this.audio.sfx("extend");
    }
    this.syncHud();
  }

  dirt(tx, ty, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: tx + rand(-0.3, 0.3),
        y: ty + rand(-0.3, 0.3),
        vx: rand(-1.4, 1.4),
        vy: rand(-2.2, -0.4),
        t: 0,
        life: rand(0.3, 0.55)
      });
    }
  }

  actionTarget() {
    const d = DIRS[this.player.facing];
    return { x: this.player.tx + d.x, y: this.player.ty + d.y };
  }

  snapPlayer() {
    const rx = Math.round(this.player.x);
    const ry = Math.round(this.player.y);
    if (isStreet(this.walls, rx, ry) && !this.holeAt(rx, ry)) {
      this.player.tx = rx;
      this.player.ty = ry;
    }
    this.player.x = this.player.tx;
    this.player.y = this.player.ty;
    this.player.dir = null;
    this.player.desired = null;
    this.player.movingVisual = false;
  }

  pressAction(kind) {
    this.audio.ensure();
    if (this.state !== "playing" || this.paused) return;
    if (this.actionHeld === kind) return;
    this.actionHeld = kind;
    this.doAction(kind);
    this.actionTimer = DIG_INTERVAL;
    this.ui.refreshButtons(this.actionHeld);
  }

  releaseAction(kind) {
    if (!kind || this.actionHeld === kind) {
      this.actionHeld = null;
      this.ui.refreshButtons(null);
    }
  }

  doAction(kind) {
    if (this.state !== "playing" || this.paused) return;
    this.snapPlayer();
    const t = this.actionTarget();
    if (!isStreet(this.walls, t.x, t.y)) {
      this.audio.sfx("denied");
      return;
    }
    let h = this.holeAt(t.x, t.y);
    this.swing = 1;
    if (kind === "dig") {
      if (h && h.stage >= 5) return;
      if (!h) {
        if (Object.keys(this.holes).length >= MAX_HOLES) {
          this.showToast("穴は16個まで", 1.4);
          return;
        }
        h = { x: t.x, y: t.y, stage: 0, trapped: null };
        this.holes[tileKey(t.x, t.y)] = h;
      }
      h.stage = Math.min(5, h.stage + 1);
      this.dirt(t.x, t.y, h.stage >= 5 ? 10 : 5);
      this.audio.sfx(h.stage >= 5 ? "digDone" : "dig");
      if (h.stage >= 5) this.checkFallOnTile(h);
    } else {
      if (!h) return;
      h.stage = Math.max(0, h.stage - 1);
      this.dirt(t.x, t.y, 4);
      this.audio.sfx("fill");
      if (h.stage === 0) {
        delete this.holes[tileKey(t.x, t.y)];
        if (h.trapped) this.buryAlien(h.trapped, t.x, t.y);
      }
    }
  }

  checkFallOnTile(h) {
    for (let i = 0; i < this.aliens.length; i++) {
      const a = this.aliens[i];
      if (
        a.state === "free" &&
        a.tx === h.x &&
        a.ty === h.y &&
        Math.abs(a.x - h.x) < 0.45 &&
        Math.abs(a.y - h.y) < 0.45
      ) {
        this.trapAlien(a, h);
        return;
      }
    }
  }

  trapAlien(a, h) {
    a.state = "trapped";
    a.tx = h.x;
    a.ty = h.y;
    a.x = h.x;
    a.y = h.y;
    a.nx = null;
    a.ny = null;
    a.trapTimer = TRAP_TIME[this.cfg().tier];
    a.fallTime = this.stageTime;
    h.trapped = a;
    this.dirt(h.x, h.y, 12);
    this.shake = Math.max(this.shake, 0.15);
    this.audio.sfx("fall");
  }

  freeAlien(a, h, byRescue) {
    a.state = "free";
    a.stun = byRescue ? 0.15 : 0.55;
    a.dir = choice(
      DIR_NAMES.filter((d) => {
        const v = DIRS[d];
        return this.alienPassable(a.tx + v.x, a.ty + v.y);
      }).concat([a.dir])
    );
    delete this.holes[tileKey(h.x, h.y)];
    this.dirt(h.x, h.y, 8);
    this.audio.sfx(byRescue ? "rescue" : "climb");
    if (byRescue) this.showToast("救出された！", 1.2);
  }

  buryAlien(a, x, y) {
    const idx = this.aliens.indexOf(a);
    if (idx >= 0) this.aliens.splice(idx, 1);
    const range = SCORE_RANGE[this.cfg().tier];
    const elapsed = this.stageTime - a.fallTime;
    let pts;
    if (elapsed <= 0.9) pts = 1000;
    else if (elapsed <= 2.2) pts = range[1];
    else if (elapsed <= 4.2) pts = Math.round((range[0] + range[1]) / 2 / 10) * 10;
    else pts = range[0];

    this.addScore(pts, x, y, pts === 1000 ? "BONUS " : "");
    this.dirt(x, y, 14);
    this.shake = Math.max(this.shake, 0.18);
    this.audio.sfx("bury");
    this.syncHud();

    if (this.aliens.length === 0 && this.state === "playing") {
      this.addScore(1000, 9, 11, "CLEAR ");
      this.state = "clear";
      this.stateTimer = 2.0;
      this.ui.showBanner(
        "面クリア！",
        `都に平穏が戻った。次は PATTERN ${this.pattern + 1}。`,
        false
      );
      this.audio.sfx("clear");
    }
  }

  setDirection(dir) {
    this.audio.ensure();
    if (this.state !== "playing" || this.paused || !this.player) return;
    this.player.facing = dir;
    this.actionHeld = null;
    this.ui.refreshButtons(null);

    if (this.player.dir && dir === OPP[this.player.dir]) {
      this.player.dir = dir;
      this.player.desired = null;
      return;
    }
    if (dir === this.player.dir) {
      this.player.desired = null;
      return;
    }
    this.player.desired = dir;
    this.player.desiredT = BUFFER_TIME;
    this.tryTurn();
  }

  tryTurn() {
    if (!this.player.desired) return false;
    const d = DIRS[this.player.desired];
    const move = this.player.dir ? DIRS[this.player.dir] : { x: 0, y: 0 };
    if (d.x !== 0) {
      const iy = Math.round(this.player.y / 3) * 3;
      if (Math.abs(this.player.y - iy) > turnLimit(this.player.y - iy, move.y)) return false;
      const ix = Math.round(this.player.x);
      if (!this.playerPassable(ix, iy) || !this.playerPassable(ix + d.x, iy)) return false;
      this.player.x = ix;
      this.player.y = iy;
    } else {
      const ix2 = Math.round(this.player.x / 3) * 3;
      if (Math.abs(this.player.x - ix2) > turnLimit(this.player.x - ix2, move.x)) return false;
      const iy2 = Math.round(this.player.y);
      if (!this.playerPassable(ix2, iy2) || !this.playerPassable(ix2, iy2 + d.y)) return false;
      this.player.x = ix2;
      this.player.y = iy2;
    }
    this.player.dir = this.player.desired;
    this.player.facing = this.player.desired;
    this.player.desired = null;
    this.player.tx = Math.round(this.player.x);
    this.player.ty = Math.round(this.player.y);
    return true;
  }

  updatePlayer(dt, heldDir) {
    this.player.movingVisual = false;
    if (this.actionHeld) return;

    // PCキーボード長押し時は交差点到達まで先行入力を維持する
    if (heldDir && heldDir !== this.player.dir) {
      if (this.player.dir && heldDir === OPP[this.player.dir]) {
        this.player.dir = heldDir;
        this.player.facing = heldDir;
        this.player.desired = null;
      } else {
        this.player.desired = heldDir;
        this.player.desiredT = BUFFER_TIME;
      }
    }

    if (this.player.desired) {
      this.player.desiredT -= dt;
      if (this.player.desiredT <= 0) this.player.desired = null;
      else this.tryTurn();
    }
    if (!this.player.dir) return;

    const d = DIRS[this.player.dir];
    const step = PLAYER_SPEED * dt;
    let nx = this.player.x + d.x * step;
    let ny = this.player.y + d.y * step;
    const probeX = Math.round(nx + d.x * 0.45);
    const probeY = Math.round(ny + d.y * 0.45);
    if (!this.playerPassable(probeX, probeY)) {
      if (d.x > 0) nx = Math.min(nx, probeX - 1);
      else if (d.x < 0) nx = Math.max(nx, probeX + 1);
      else if (d.y > 0) ny = Math.min(ny, probeY - 1);
      else if (d.y < 0) ny = Math.max(ny, probeY + 1);
    }
    const moved = Math.abs(nx - this.player.x) + Math.abs(ny - this.player.y);
    this.player.x = nx;
    this.player.y = ny;
    this.player.tx = Math.round(this.player.x);
    this.player.ty = Math.round(this.player.y);
    if (moved > 0.0001) {
      this.player.movingVisual = true;
      this.player.walkPhase += moved * 3;
    }
  }

  alienChoose(a) {
    const options = DIR_NAMES.filter((d) => {
      const v = DIRS[d];
      return this.alienPassable(a.tx + v.x, a.ty + v.y);
    });
    if (!options.length) return null;
    if (options.length === 1) return options[0];
    const r = Math.random();
    const straight = options.indexOf(a.dir) >= 0;
    const back = OPP[a.dir];
    if (straight && r < 0.55) return a.dir;
    const turns = options.filter((d) => d !== a.dir && d !== back);
    if (turns.length && r < 0.93) return choice(turns);
    if (options.indexOf(back) >= 0 && r < 0.97) return back;
    return choice(options);
  }

  alienArrive(a) {
    const h = this.holeAt(a.tx, a.ty);
    if (!h) return;
    if (h.trapped && h.trapped !== a) {
      this.freeAlien(h.trapped, h, true);
    } else if (h.stage >= 5 && !h.trapped) {
      this.trapAlien(a, h);
    } else if (h.stage < 5) {
      delete this.holes[tileKey(h.x, h.y)];
      this.dirt(h.x, h.y, 4);
      this.audio.sfx("squash");
    }
  }

  moveAlien(a, speed, dt) {
    if (a.nx === null) {
      const nd = this.alienChoose(a);
      if (!nd) return;
      a.dir = nd;
      a.nx = a.tx + DIRS[nd].x;
      a.ny = a.ty + DIRS[nd].y;
    }
    const dx = a.nx - a.x;
    const dy = a.ny - a.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    const step = speed * dt;
    if (step >= dist) {
      a.x = a.nx;
      a.y = a.ny;
      a.tx = a.nx;
      a.ty = a.ny;
      a.nx = null;
      a.ny = null;
      this.alienArrive(a);
    } else {
      a.x += Math.sign(dx) * step;
      a.y += Math.sign(dy) * step;
    }
    a.phase += step * 3;
  }

  update(dt, heldDir = null) {
    if (this.state === "title") {
      this.titleT += dt;
      return;
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.ui.hideToast();
    }
    this.shake = Math.max(0, this.shake - dt);
    this.swing = Math.max(0, this.swing - dt * 4);
    this.particles = this.particles.filter((p) => {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 7 * dt;
      return p.t < p.life;
    });
    this.popups = this.popups.filter((p) => {
      p.t += dt;
      return p.t < 1.15;
    });

    if (this.state === "intro" || this.state === "clear") {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.ui.hideBanner();
        if (this.state === "clear") {
          this.pattern++;
          if ((this.pattern - 1) % 9 === 0) this.loopCount++;
          this.startStage(this.cfg().n);
          this.ui.showBanner(
            `PATTERN ${this.pattern}`,
            `エイリアン ${this.cfg().n}匹${this.cfg().tier > 0 ? "。足が速くなっている。" : "。"}`,
            false
          );
          this.state = "intro";
          this.stateTimer = 1.5;
        } else {
          this.state = "playing";
        }
      }
      return;
    }

    if (this.state === "dying") {
      this.stateTimer -= dt;
      this.player.deadT += dt;
      if (this.stateTimer <= 0) {
        if (this.lives > 0) {
          this.startStage(this.remainingAtDeath);
          this.ui.showBanner(
            `PATTERN ${this.pattern}`,
            `エイリアン ${this.remainingAtDeath}匹。仕切り直し。`,
            false
          );
          this.state = "intro";
          this.stateTimer = 1.4;
        } else {
          this.state = "gameover";
          if (this.score > this.hiScore) this.hiScore = this.score;
          this.syncHud();
          this.ui.setStartButtonLabel("もう一度");
          this.ui.showTitleBanner();
          this.audio.sfx("gameover");
        }
      }
      return;
    }

    if (this.state !== "playing" || this.paused) return;

    this.stageTime += dt;

    if (!this.proliferating && this.stageTime >= PROLIFERATE_AT - 15 && !this.warned) {
      this.warned = true;
      this.showToast("まもなくエイリアンが増殖する…", 3);
      this.audio.sfx("warn");
    }
    if (this.stageTime >= PROLIFERATE_AT && this.aliens.length < 16) {
      this.proliferating = true;
      this.proliferateTimer -= dt;
      if (this.proliferateTimer <= 0) {
        this.proliferateTimer = 3.2;
        const p = randomStreetTile({
          walls: this.walls,
          holes: this.holes,
          player: this.player,
          aliens: this.aliens,
          minDistFromPlayer: 7
        });
        this.aliens.push(makeAlien(p.x, p.y, this.aliens.length));
        this.dirt(p.x, p.y, 10);
        this.showToast(`増殖！ エイリアン ${this.aliens.length}匹`, 1.6);
        this.audio.sfx("spawn");
        this.syncHud();
      }
    }

    if (this.actionHeld) {
      this.actionTimer -= dt;
      if (this.actionTimer <= 0) {
        this.doAction(this.actionHeld);
        this.actionTimer = DIG_INTERVAL;
      }
    }
    this.updatePlayer(dt, heldDir);

    let speed = ALIEN_SPEED[this.cfg().tier] + this.loopCount * 0.12;
    if (this.proliferating) speed *= 1.45;
    this.aliens.slice().forEach((a) => {
      if (a.state === "trapped") {
        a.trapTimer -= dt;
        if (a.trapTimer <= 0) {
          const h = this.holeAt(a.tx, a.ty);
          if (h) this.freeAlien(a, h, false);
          this.showToast("這い上がってきた！", 1.2);
        }
        return;
      }
      if (a.stun > 0) {
        a.stun -= dt;
        return;
      }
      this.moveAlien(a, speed, dt);
    });

    for (let i = 0; i < this.aliens.length; i++) {
      const a = this.aliens[i];
      if (a.state !== "free" || a.stun > 0.25) continue;
      const dx = a.x - this.player.x;
      const dy = a.y - this.player.y;
      if (dx * dx + dy * dy < 0.36) {
        this.remainingAtDeath = this.aliens.length;
        this.lives--;
        this.syncHud();
        this.state = "dying";
        this.stateTimer = 2.1;
        this.player.deadT = 0;
        this.actionHeld = null;
        this.ui.refreshButtons(null);
        this.shake = 0.3;
        this.audio.sfx("eaten");
        this.showToast("食べられた！", 1.8);
        break;
      }
    }
  }
}
