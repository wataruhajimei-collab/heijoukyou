import { COLS, ROWS, DIRS, DIR_NAMES } from "./config.js";

export function tileKey(x, y) {
  return `${x},${y}`;
}

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

export function isStreetBase(x, y) {
  return inBounds(x, y) && (x % 3 === 0 || y % 3 === 0);
}

export function isStreet(walls, x, y) {
  return isStreetBase(x, y) && !walls[tileKey(x, y)];
}

export function allConnected(walls) {
  const seen = {};
  const stack = [[9, 12]];
  let total = 0;
  let reached = 0;

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (isStreet(walls, x, y)) total++;
    }
  }

  seen[tileKey(9, 12)] = true;
  while (stack.length) {
    const cur = stack.pop();
    reached++;
    for (let i = 0; i < 4; i++) {
      const d = DIRS[DIR_NAMES[i]];
      const nx = cur[0] + d.x;
      const ny = cur[1] + d.y;
      if (isStreet(walls, nx, ny) && !seen[tileKey(nx, ny)]) {
        seen[tileKey(nx, ny)] = true;
        stack.push([nx, ny]);
      }
    }
  }
  return reached === total;
}

export function generateMaze() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const walls = {};
    let count = 0;
    for (let y = 1; y < ROWS - 1; y++) {
      for (let x = 1; x < COLS - 1; x++) {
        if (!isStreetBase(x, y)) continue;
        if (x % 3 === 0 && y % 3 === 0) continue;
        if (Math.abs(x - 9) + Math.abs(y - 12) < 3) continue;
        if (Math.random() < 0.15) {
          walls[tileKey(x, y)] = true;
          count++;
        }
      }
    }
    if (count < 7) continue;
    if (allConnected(walls)) return walls;
  }
  return {};
}

export function randomStreetTile({ walls, holes, player, aliens, minDistFromPlayer }) {
  for (let i = 0; i < 300; i++) {
    const x = Math.floor(Math.random() * COLS);
    const y = Math.floor(Math.random() * ROWS);
    if (!isStreet(walls, x, y) || holes[tileKey(x, y)]) continue;
    if (player && Math.abs(x - player.tx) + Math.abs(y - player.ty) < minDistFromPlayer) continue;
    if (aliens.some((a) => a.tx === x && a.ty === y)) continue;
    return { x, y };
  }
  return { x: 0, y: 0 };
}
