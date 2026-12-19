export const PLAYER_A = [
  "....KK....",
  "...KKKK...",
  "...KKKK...",
  "...WWWW...",
  "...WKWK...",
  "....WW....",
  "..YYYYYY..",
  ".YYYYYYYY.",
  ".YYRRRRYY.",
  ".YYYYYYYY.",
  "..YY..YY..",
  "..YY..YY.."
];

export const PLAYER_B = [
  "....KK....",
  "...KKKK...",
  "...KKKK...",
  "...WWWW...",
  "...WKWK...",
  "....WW....",
  "..YYYYYY..",
  ".YYYYYYYY.",
  ".YYRRRRYY.",
  ".YYYYYYYY.",
  "...YYYY...",
  "...Y..Y..."
];

// インベーダー風のカラフルなエイリアン5種（各11x9、2コマアニメーション）
export const ALIEN_TYPES = [
  {
    name: "classic",
    color: "#ff2222",
    frames: [
      [
        ".C.......C.",
        "..C.....C..",
        "...CCCCC...",
        "..CCCCCCC..",
        ".CCWCCCWCC.",
        ".CCCCCCCCC.",
        "..CMMMMMC..",
        "...CCCCC...",
        "..CC...CC.."
      ],
      [
        "..C.....C..",
        "...C...C...",
        "...CCCCC...",
        "..CCCCCCC..",
        ".CCWCCCWCC.",
        ".CCCCCCCCC.",
        "..CMMMMMC..",
        "...CCCCC...",
        "...C...C..."
      ]
    ]
  },
  {
    name: "crab",
    color: "#ff00ff",
    frames: [
      [
        "..C.....C..",
        "...C...C...",
        "..CCCCCCC..",
        ".CCWCCCWCC.",
        "CCCCCCCCCCC",
        "C.CCCCCCC.C",
        "C.C.....C.C",
        "...CC.CC...",
        "..........."
      ],
      [
        "..C.....C..",
        "C..C...C..C",
        "C.CCCCCCC.C",
        "CCCWCCCWCCC",
        "CCCCCCCCCCC",
        ".CCCCCCCCC.",
        "..C.....C..",
        ".C.......C.",
        "..........."
      ]
    ]
  },
  {
    name: "squid",
    color: "#00ffff",
    frames: [
      [
        ".....C.....",
        "....CCC....",
        "...CCCCC...",
        "..CCWCWCC..",
        "..CCCCCCC..",
        "....C.C....",
        "...C.C.C...",
        "..C..C..C..",
        "..........."
      ],
      [
        ".....C.....",
        "....CCC....",
        "...CCCCC...",
        "..CCWCWCC..",
        "..CCCCCCC..",
        "...C...C...",
        "..C.CCC.C..",
        "...C...C...",
        "..........."
      ]
    ]
  },
  {
    name: "octopus",
    color: "#ff8800",
    frames: [
      [
        "...CCCCC...",
        ".CCCCCCCCC.",
        "CCCCCCCCCCC",
        "CCWCCCCCWCC",
        "CCCCCCCCCCC",
        "...CC.CC...",
        "..CC.C.CC..",
        "CC.......CC",
        "..........."
      ],
      [
        "...CCCCC...",
        ".CCCCCCCCC.",
        "CCCCCCCCCCC",
        "CCWCCCCCWCC",
        "CCCCCCCCCCC",
        "..CC...CC..",
        ".CC.CCC.CC.",
        "..CC...CC..",
        "..........."
      ]
    ]
  },
  {
    name: "jelly",
    color: "#ff66bb",
    frames: [
      [
        "...CCCCC...",
        "..CCCCCCC..",
        ".CCWCCCWCC.",
        "CCCCCCCCCCC",
        "CC.CCCCC.CC",
        "..CCCCCCC..",
        ".C..C.C..C.",
        "C..C...C..C",
        "..........."
      ],
      [
        "...CCCCC...",
        "..CCCCCCC..",
        ".CCWCCCWCC.",
        ".CCCCCCCCC.",
        "CCCCCCCCCCC",
        "..CCCCCCC..",
        "..C.C.C.C..",
        ".C.......C.",
        "..........."
      ]
    ]
  }
];

export const UFO = [
  "......GGGGG......",
  "....GGGGGGGGG....",
  "...GGKGGKGGKGG...",
  ".GGGGGGGGGGGGGGG.",
  "GGGGGGGGGGGGGGGGG"
];

export const ARROW_UP = [
  "...X...",
  "..XXX..",
  ".XXXXX.",
  "XXXXXXX",
  "...X...",
  "...X...",
  "...X..."
];

export const LETTERS = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"]
};
