export const COLS = 19;
export const ROWS = 25;
export const TILE = 12;
export const OX = 6;
export const OY = 6;
export const CW = 240;
export const CH = 312;

export const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

export const DIR_NAMES = ["up", "down", "left", "right"];

export const OPP = {
  up: "down",
  down: "up",
  left: "right",
  right: "left"
};

export const DIG_INTERVAL = 0.17;
export const MAX_HOLES = 16;
export const PROLIFERATE_AT = 80;

export const PATTERNS = [
  { n: 4, tier: 0 }, { n: 6, tier: 0 }, { n: 8, tier: 0 },
  { n: 4, tier: 1 }, { n: 6, tier: 1 }, { n: 8, tier: 1 },
  { n: 4, tier: 2 }, { n: 6, tier: 2 }, { n: 8, tier: 2 }
];

export const ALIEN_SPEED = [2.5, 3.0, 3.5];
export const TRAP_TIME = [7.0, 6.4, 5.8];
export const SCORE_RANGE = [[100, 300], [300, 500], [500, 700]];

export const PLAYER_SPEED = 4.6;
export const TURN_BEFORE = 0.62;  // 交差点中心の手前この範囲で入力が吸い付く
export const TURN_AFTER = 0.95;   // 中心を過ぎてからもこの範囲まで吸い付いて曲がる
export const BUFFER_TIME = 0.65;  // 先行入力を保持する秒数

export const SWIPE_FIRST = 9;     // 初回登録の閾値(px)
export const SWIPE_AGAIN = 26;    // 連続方向転換の再判定閾値(px)
export const SWIPE_RATIO = 1.5;   // 再判定に必要な優勢比

export const COLORS = {
  bg: "#0000ff",
  wall: "#00e600",
  yellow: "#ffff00",
  cyan: "#00ffff",
  red: "#ff0000",
  white: "#ffffff",
  black: "#000000"
};

export function rand(a, b) {
  return a + Math.random() * (b - a);
}

export function choice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
