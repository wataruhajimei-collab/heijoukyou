import {
  COLS, ROWS, TILE, OX, OY, CW, CH, DIRS, TRAP_TIME, COLORS, rand
} from "./config.js";
import { isStreet } from "./maze.js";
import {
  PLAYER_A, PLAYER_B, ALIEN_TYPES, UFO, ARROW_UP, LETTERS
} from "./sprites.js";

function px(v) {
  return OX + (v + 0.5) * TILE;
}

function py(v) {
  return OY + (v + 0.5) * TILE;
}

// 見た目は1/3タイルずつ離散ステップで移動
function quantize(v) {
  return Math.round(v * 3) / 3;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
  }

  drawSprite(rows, palette, cx, cy, ps, maxRows) {
    const ctx = this.ctx;
    const h = Math.min(rows.length, maxRows || rows.length);
    const w = rows[0].length;
    const x0 = Math.round(cx - (w * ps) / 2);
    const y0 = Math.round(cy - (rows.length * ps) / 2);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const col = palette[rows[r][c]];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x0 + c * ps, y0 + r * ps, ps, ps);
      }
    }
  }

  draw(game) {
    if (game.state === "title") {
      this.drawTitle();
      return;
    }
    if (game.state === "gameover") {
      this.drawGameOver(game);
      return;
    }

    const ctx = this.ctx;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CW, CH);

    ctx.save();
    if (game.shake > 0) {
      ctx.translate(Math.round(rand(-2, 2)), Math.round(rand(-2, 2)));
    }

    // 蛍光緑のベタ塗りブロック（通路以外すべて）
    ctx.fillStyle = COLORS.wall;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!isStreet(game.walls, x, y)) {
          ctx.fillRect(OX + x * TILE, OY + y * TILE, TILE, TILE);
        }
      }
    }

    // 太い緑の外枠
    ctx.strokeStyle = COLORS.wall;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, CW - 6, CH - 6);

    for (const hk in game.holes) {
      this.drawHole(game.holes[hk]);
    }
    game.aliens.forEach((a) => {
      if (a.state === "trapped") this.drawAlien(a, true, game.cfg().tier);
    });
    game.aliens.forEach((a) => {
      if (a.state === "free") this.drawAlien(a, false, game.cfg().tier);
    });
    if (game.player) this.drawPlayer(game);
    if (game.player && game.player.desired && game.state === "playing") {
      this.drawDesiredArrow(game.player);
    }

    // 土煙（白い四角ドット）
    ctx.fillStyle = COLORS.white;
    game.particles.forEach((p) => {
      ctx.fillRect(Math.round(px(quantize(p.x))) - 1, Math.round(py(quantize(p.y))) - 1, 2, 2);
    });

    // 得点ポップアップ
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    game.popups.forEach((p) => {
      ctx.fillStyle = COLORS.yellow;
      ctx.fillText(p.text, px(p.x), py(p.y) - 10 - Math.floor(p.t * 4) * 4);
    });

    ctx.restore();

    if (game.paused && game.state === "playing") {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(40, CH / 2 - 26, CW - 80, 52);
      ctx.strokeStyle = COLORS.wall;
      ctx.lineWidth = 4;
      ctx.strokeRect(40, CH / 2 - 26, CW - 80, 52);
      ctx.fillStyle = COLORS.yellow;
      ctx.font = "22px DotGothic16, monospace";
      ctx.textAlign = "center";
      ctx.fillText("一時停止", CW / 2, CH / 2 + 8);
    }
  }

  drawHole(h) {
    const ctx = this.ctx;
    const cx = px(h.x);
    const cy = py(h.y);
    const half = [0, 2, 3, 4, 5, 6][h.stage];
    for (let r = -4; r <= 4; r++) {
      const t = r / 4;
      const w = Math.round(half * Math.sqrt(Math.max(0, 1 - t * t)));
      if (w <= 0) continue;
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(cx - w - 1, cy + r, (w + 1) * 2, 1);
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(cx - w, cy + r, w * 2, 1);
    }
  }

  drawPlayer(game) {
    const ctx = this.ctx;
    const player = game.player;
    const cx = px(quantize(player.x));
    let cy = py(quantize(player.y));
    const ascending = game.state === "dying";
    if (ascending) cy -= Math.floor(player.deadT * 6) * 6;
    const frame = player.movingVisual && Math.floor(player.walkPhase) % 2 === 0;
    const palette = {
      K: COLORS.black,
      W: COLORS.white,
      Y: ascending ? COLORS.white : COLORS.yellow,
      R: COLORS.red
    };
    this.drawSprite(frame ? PLAYER_A : PLAYER_B, palette, cx, cy, 1);
    if (game.swing > 0 && !ascending) {
      const f = DIRS[player.facing];
      const reach = game.swing > 0.5 ? 8 : 11;
      ctx.fillStyle = COLORS.white;
      ctx.fillRect(Math.round(cx + f.x * reach) - 2, Math.round(cy + 3 + f.y * reach) - 1, 4, 3);
    }
    if (ascending) {
      ctx.fillStyle = COLORS.yellow;
      ctx.fillRect(Math.round(cx) - 6, Math.round(cy) - 11, 12, 2);
    }
  }

  drawDesiredArrow(player) {
    const ctx = this.ctx;
    const d = DIRS[player.desired];
    const cx = Math.round(px(quantize(player.x)) + d.x * 11);
    const cy = Math.round(py(quantize(player.y)) + d.y * 11);
    const blink = Math.floor(performance.now() / 160) % 2 === 0;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? COLORS.black : (blink ? COLORS.yellow : COLORS.white);
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (ARROW_UP[r][c] !== "X") continue;
          const ox = c - 3;
          const oy = r - 3;
          let rx, ry;
          if (player.desired === "up") {
            rx = ox; ry = oy;
          } else if (player.desired === "down") {
            rx = -ox; ry = -oy;
          } else if (player.desired === "right") {
            rx = -oy; ry = ox;
          } else {
            rx = oy; ry = -ox;
          }
          if (pass === 0) ctx.fillRect(cx + rx - 1, cy + ry - 1, 3, 3);
          else ctx.fillRect(cx + rx, cy + ry, 1, 1);
        }
      }
    }
  }

  drawAlien(a, trapped, tier) {
    let cx = px(quantize(a.x));
    let cy = py(quantize(a.y));
    const urgency = trapped ? Math.max(0, 1 - a.trapTimer / TRAP_TIME[tier]) : 0;
    if (trapped) {
      if (urgency > 0.6 && Math.floor(performance.now() / 120) % 2 === 0) cx += 1;
      cy += 3 - Math.floor(urgency * 3);
    }
    const type = ALIEN_TYPES[a.kind % ALIEN_TYPES.length] || ALIEN_TYPES[0];
    const palette = { C: type.color, W: COLORS.white, M: COLORS.black };
    const frame = Math.floor(a.phase) % 2 === 0 ? 0 : 1;
    this.drawSprite(type.frames[frame], palette, cx, cy, 1, trapped ? 7 : 9);
  }

  drawTinyAlien(x, y, color = COLORS.red) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x + 4, y, 1, 1);
    ctx.fillRect(x + 1, y + 1, 3, 1);
    ctx.fillRect(x, y + 2, 5, 1);
    ctx.fillRect(x + 1, y + 3, 1, 1);
    ctx.fillRect(x + 3, y + 3, 1, 1);
  }

  drawTitle() {
    const ctx = this.ctx;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CW, CH);
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.yellow;
    ctx.font = "7px 'Press Start 2P', monospace";
    ctx.fillText("THEORETICAL SCIENCE GROUP", CW / 2, 18);
    ctx.fillText("UNIV. OF TOKYO", CW / 2, 30);

    ctx.font = "62px DotGothic16, monospace";
    ctx.fillText("平城京", CW / 2, 104);

    this.drawSprite(UFO, { G: COLORS.wall, K: COLORS.bg }, CW / 2, 126, 2);

    const word = "ALIEN";
    const cellW = 7;
    const cellH = 7;
    const letterW = 5 * cellW;
    const gap = 7;
    const totalW = word.length * letterW + (word.length - 1) * gap;
    const x0 = (CW - totalW) / 2;
    const y0 = 150;
    for (let i = 0; i < word.length; i++) {
      const rows = LETTERS[word[i]];
      const letterColor = ALIEN_TYPES[i % ALIEN_TYPES.length].color;
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 5; c++) {
          if (rows[r][c] !== "1") continue;
          this.drawTinyAlien(
            x0 + i * (letterW + gap) + c * cellW + (6 - r) * 2,
            y0 + r * cellH,
            letterColor
          );
        }
      }
    }

    ctx.fillStyle = COLORS.yellow;
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillText("HEIJOKYO ALIEN", CW / 2, 224);
    if (Math.floor(performance.now() / 550) % 2 === 0) {
      ctx.fillStyle = COLORS.white;
      ctx.fillText("PUSH START", CW / 2, 244);
    }

    ctx.fillStyle = COLORS.cyan;
    ctx.textAlign = "left";
    ctx.fillText("CREDIT 0", 10, CH - 10);
    ctx.textAlign = "right";
    ctx.fillText("1 COIN 1 PLAY", CW - 10, CH - 10);
  }

  drawGameOver(game) {
    const ctx = this.ctx;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, CW, CH);
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.yellow;
    ctx.font = "44px DotGothic16, monospace";
    ctx.fillText("平城京", CW / 2, 70);

    this.drawSprite(UFO, { G: COLORS.wall, K: COLORS.bg }, CW / 2, 92, 2);

    ctx.fillStyle = COLORS.red;
    ctx.font = "16px 'Press Start 2P', monospace";
    ctx.fillText("GAME OVER", CW / 2, 140);

    ctx.fillStyle = COLORS.white;
    ctx.font = "9px 'Press Start 2P', monospace";
    ctx.fillText("SCORE " + game.score, CW / 2, 172);
    ctx.fillStyle = COLORS.yellow;
    ctx.fillText("HI-SCORE " + game.hiScore, CW / 2, 192);

    if (game.score >= game.hiScore && game.score > 0) {
      ctx.fillStyle = COLORS.cyan;
      ctx.font = "18px DotGothic16, monospace";
      ctx.fillText("新記録！", CW / 2, 220);
    }
    if (Math.floor(performance.now() / 550) % 2 === 0) {
      ctx.fillStyle = COLORS.white;
      ctx.font = "8px 'Press Start 2P', monospace";
      ctx.fillText("PUSH START", CW / 2, 244);
    }
    ctx.fillStyle = COLORS.cyan;
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.textAlign = "left";
    ctx.fillText("CREDIT 0", 10, CH - 10);
  }
}
