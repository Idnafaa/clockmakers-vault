// Canvas painting for the three chambers. West is the library,
// centre is the vault door, east is the workshop bench. No image
// assets anywhere: every object is paths and gradients, and each
// clickable object also publishes its rectangle as a hotspot.

import { DIAL_FACES } from "./state.js";

export const VIEW_NAMES = [
  "West · Library",
  "Vault Door",
  "East · Workshop",
];

const spot = (id, x, y, w, h, label) => ({ id, x, y, w, h, label });

export const HOTSPOTS = [
  // library
  [
    spot("painting", 150, 96, 320, 258, "Painting"),
    spot("books", 548, 84, 372, 446, "Bookshelf"),
    spot("calendar", 986, 116, 178, 232, "Calendar"),
    spot("armchair", 196, 392, 210, 168, "Armchair"),
    spot("lamp", 1006, 380, 120, 190, "Reading lamp"),
  ],
  // vault door
  [
    spot("door", 462, 78, 356, 486, "Vault door"),
    spot("padlock", 596, 330, 92, 110, "Brass padlock"),
    spot("dial", 540, 168, 200, 92, "Star dial"),
    spot("keypad", 852, 216, 118, 178, "Keypad"),
    spot("clock", 128, 82, 186, 482, "Grandfather clock"),
    spot("desk", 872, 428, 316, 142, "Desk & drawer"),
  ],
  // workshop
  [
    spot("vent", 132, 128, 218, 178, "Vent grille"),
    spot("pegboard", 430, 96, 360, 250, "Tool board"),
    spot("bench", 392, 396, 500, 168, "Workbench"),
    spot("plant", 968, 330, 190, 238, "Plant pot"),
    spot("gears", 952, 92, 220, 190, "Wall gears"),
  ],
];

// Palette shorthand: teal shadow, walnut browns, brass, candlelight.
const COL = {
  wallTop: "#22304f",
  wallLow: "#131d33",
  wainscot: "#1a1430",
  floorTop: "#4a3220",
  floorLow: "#38240f",
  wood: "#6b4423",
  woodDark: "#4a2c14",
  brass: "#e8b64c",
  brassDark: "#9a742a",
  cream: "#f7ecd0",
  teal: "#2e7f86",
  red: "#a63d40",
  green: "#3fae7a",
  ink: "#0d1329",
};

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, colour] of stops) {
    gradient.addColorStop(offset, colour);
  }
  return gradient;
}

function halo(ctx, x, y, radius, colour) {
  const gradient = ctx.createRadialGradient(x, y, 4, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function namePlaque(ctx, centreX, y, text) {
  ctx.font = "bold 15px Georgia";
  const width = ctx.measureText(text).width + 26;
  ctx.fillStyle = "rgba(10,14,28,.82)";
  rounded(ctx, centreX - width / 2, y, width, 26, 13);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, centreX, y + 14);
}

function paintShell(ctx, time, accent) {
  ctx.fillStyle = linear(ctx, 0, 0, 0, 720, [
    [0, COL.wallTop],
    [0.62, COL.wallLow],
    [1, COL.ink],
  ]);
  ctx.fillRect(0, 0, 1280, 720);

  // Faint damask diamonds across the wallpaper.
  ctx.fillStyle = "rgba(255,233,168,.045)";
  for (let x = 40; x < 1280; x += 84) {
    for (let y = 60; y < 470; y += 84) {
      ctx.save();
      ctx.translate(x + ((y / 84) % 2) * 42, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }
  }

  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(0, 0, 1280, 470);
  ctx.globalAlpha = 1;

  // Wainscoting band and its brass rail.
  ctx.fillStyle = COL.wainscot;
  ctx.fillRect(0, 462, 1280, 104);
  ctx.fillStyle = COL.brassDark;
  ctx.fillRect(0, 458, 1280, 5);
  ctx.strokeStyle = "rgba(232,182,76,.22)";
  ctx.lineWidth = 2;
  for (let x = 36; x < 1240; x += 168) {
    rounded(ctx, x, 482, 128, 64, 8);
    ctx.stroke();
  }

  // Floorboards converging toward the back wall.
  ctx.fillStyle = linear(ctx, 0, 566, 0, 720, [
    [0, COL.floorTop],
    [1, COL.floorLow],
  ]);
  ctx.fillRect(0, 566, 1280, 154);
  ctx.strokeStyle = "rgba(0,0,0,.45)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i += 1) {
    ctx.beginPath();
    ctx.moveTo(640 + (i - 6) * 62, 566);
    ctx.lineTo(640 + (i - 6) * 178, 720);
    ctx.stroke();
  }
  for (const y of [592, 628, 676]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,190,90,.10)";
  ctx.fillRect(0, 566, 1280, 10);

  // Candlelight breathing, then a vignette to close the frame.
  const flicker = 0.05 + Math.sin(time * 2.3) * 0.012;
  halo(ctx, 640, 300, 780, `rgba(255,176,66,${flicker})`);
  const vignette = ctx.createRadialGradient(640, 340, 380, 640, 340, 880);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(2,4,10,.62)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 1280, 720);
}

function paintRug(ctx, x, y, w, h, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -0.16, 0.42, 0, 0);
  ctx.fillStyle = colour;
  rounded(ctx, -w / 2, -h / 2, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = COL.brass;
  ctx.lineWidth = 5;
  rounded(ctx, -w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 12);
  ctx.stroke();
  ctx.strokeStyle = "rgba(247,236,208,.5)";
  ctx.lineWidth = 3;
  rounded(ctx, -w / 2 + 40, -h / 2 + 40, w - 80, h - 80, 8);
  ctx.stroke();
  ctx.fillStyle = "rgba(247,236,208,.55)";
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate((i * w) / 5.4, 0);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-13, -13, 26, 26);
    ctx.restore();
  }
  ctx.restore();
}

function paintCandle(ctx, x, y, time, scale = 1) {
  halo(ctx, x, y - 26 * scale, 95 * scale, "rgba(255,176,66,.30)");
  ctx.fillStyle = COL.brassDark;
  ctx.fillRect(x - 16 * scale, y, 32 * scale, 6 * scale);
  ctx.fillStyle = "#f3e5c3";
  rounded(ctx, x - 7 * scale, y - 34 * scale, 14 * scale, 34 * scale, 4);
  ctx.fill();
  const sway = Math.sin(time * 9 + x) * 2.4;
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.ellipse(
    x + sway,
    y - 46 * scale,
    6.5 * scale,
    13 * scale,
    sway * 0.04,
    0,
    7,
  );
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.ellipse(x + sway, y - 42 * scale, 3 * scale, 7 * scale, 0, 0, 7);
  ctx.fill();
}

function paintGear(ctx, x, y, radius, teeth, rotation, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = colour;
  for (let i = 0; i < teeth; i += 1) {
    ctx.save();
    ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-radius * 0.13, -radius * 1.18, radius * 0.26, radius * 0.34);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 7);
  ctx.fill();
  ctx.fillStyle = COL.ink;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, 7);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.16, 0, 7);
  ctx.fill();
  ctx.restore();
}

function paintLibrary(ctx, state, time) {
  paintShell(ctx, time, "#2e7f86");

  // Painting: Bram's tower at dusk, hands frozen at 7:24.
  const px = 150;
  const py = 96;
  ctx.fillStyle = linear(ctx, px, py, px + 320, py + 258, [
    [0, "#c79a3d"],
    [1, "#7c5a18"],
  ]);
  rounded(ctx, px - 14, py - 14, 348, 286, 10);
  ctx.fill();
  ctx.fillStyle = linear(ctx, px, py, px, py + 258, [
    [0, "#f2a65a"],
    [0.55, "#c65d63"],
    [1, "#3c2a55"],
  ]);
  ctx.fillRect(px, py, 320, 258);
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath();
  ctx.arc(px + 252, py + 62, 30, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#2c2145";
  ctx.beginPath();
  ctx.moveTo(px, py + 258);
  ctx.quadraticCurveTo(px + 90, py + 168, px + 190, py + 212);
  ctx.quadraticCurveTo(px + 268, py + 240, px + 320, py + 206);
  ctx.lineTo(px + 320, py + 258);
  ctx.fill();
  ctx.fillRect(px + 128, py + 66, 58, 150);
  ctx.beginPath();
  ctx.moveTo(px + 118, py + 70);
  ctx.lineTo(px + 157, py + 18);
  ctx.lineTo(px + 196, py + 70);
  ctx.fill();
  ctx.fillStyle = COL.cream;
  ctx.beginPath();
  ctx.arc(px + 157, py + 104, 29, 0, 7);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = COL.ink;
  ctx.lineCap = "round";
  const hourAngle = (7.4 / 12) * Math.PI * 2 - Math.PI / 2;
  const minuteAngle = (24 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(px + 157, py + 104);
  ctx.lineTo(
    px + 157 + Math.cos(hourAngle) * 16,
    py + 104 + Math.sin(hourAngle) * 16,
  );
  ctx.moveTo(px + 157, py + 104);
  ctx.lineTo(
    px + 157 + Math.cos(minuteAngle) * 23,
    py + 104 + Math.sin(minuteAngle) * 23,
  );
  ctx.stroke();
  ctx.fillStyle = "rgba(247,236,208,.9)";
  ctx.font = "italic 17px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("“The Tower at Dusk” — E. Bram", px + 160, py + 240);
  namePlaque(ctx, px + 160, py + 282, "🖼 PAINTING");

  // Bookshelf: four shelves, symbol spines on the second.
  const bx = 548;
  const by = 84;
  ctx.fillStyle = COL.woodDark;
  rounded(ctx, bx - 12, by - 12, 396, 470, 12);
  ctx.fill();
  ctx.fillStyle = "#2a1a0c";
  ctx.fillRect(bx, by, 372, 446);
  const spineColours = [
    "#a63d40",
    "#2e7f86",
    "#c79a3d",
    "#5b4a8a",
    "#3f7a4e",
    "#8a5a2b",
    "#44518a",
  ];
  const spineSymbols = ["☾", "♜", "★", "⚓", "☀", "♞", "✿"];
  for (let shelf = 0; shelf < 4; shelf += 1) {
    const shelfY = by + 18 + shelf * 112;
    let x = bx + 16;
    for (let i = 0; i < 9 && x < bx + 330; i += 1) {
      const bookW = 26 + ((i * 37 + shelf * 19) % 20);
      const bookH = 78 + ((i * 23 + shelf) % 18);
      ctx.fillStyle = spineColours[(i + shelf * 3) % spineColours.length];
      rounded(ctx, x, shelfY + 96 - bookH, bookW, bookH, 4);
      ctx.fill();
      ctx.fillStyle = "rgba(255,233,168,.85)";
      ctx.fillRect(x + 3, shelfY + 96 - bookH + 8, bookW - 6, 3);
      if (shelf === 1 && i % 2 === 0) {
        ctx.fillStyle = "#ffe9a8";
        ctx.font = "bold 21px Georgia";
        ctx.textAlign = "center";
        ctx.fillText(
          spineSymbols[(i / 2 + shelf) % spineSymbols.length],
          x + bookW / 2,
          shelfY + 62,
        );
      }
      x += bookW + 5;
    }
    ctx.fillStyle = COL.wood;
    ctx.fillRect(bx + 6, shelfY + 96, 360, 12);
  }

  // Rhyme note tucked against the second shelf.
  ctx.save();
  ctx.translate(bx + 300, by + 168);
  ctx.rotate(-0.09);
  ctx.fillStyle = COL.cream;
  rounded(ctx, -42, -30, 84, 60, 4);
  ctx.fill();
  ctx.fillStyle = "#8a3b12";
  ctx.font = "italic bold 15px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("moon wakes", 0, -8);
  ctx.fillText("star between", 0, 10);
  ctx.fillText("sun sleeps", 0, 28);
  ctx.restore();

  // Calendar, December, with 1893 ringed in red.
  const cx = 986;
  const cy = 116;
  ctx.fillStyle = COL.cream;
  rounded(ctx, cx, cy, 178, 232, 8);
  ctx.fill();
  ctx.fillStyle = COL.red;
  rounded(ctx, cx, cy, 178, 52, 8);
  ctx.fill();
  ctx.fillRect(cx, cy + 38, 178, 14);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 27px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("DECEMBER", cx + 89, cy + 36);
  ctx.fillStyle = "#3a2c14";
  ctx.font = "17px Georgia";
  for (let row = 0; row < 5; row += 1) {
    for (let day = 0; day < 7 && row * 7 + day < 31; day += 1) {
      ctx.fillText(
        String(row * 7 + day + 1),
        cx + 24 + day * 22,
        cy + 80 + row * 21,
      );
    }
  }
  ctx.strokeStyle = COL.red;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx + 89, cy + 200, 58, 23, -0.05, 0, 7);
  ctx.stroke();
  ctx.fillStyle = COL.red;
  ctx.font = "bold 30px Georgia";
  ctx.fillText("1893", cx + 89, cy + 211);
  namePlaque(ctx, cx + 89, cy + 244, "📅 CALENDAR");

  // Rug, armchair, reading lamp, a stray candle.
  paintRug(ctx, 640, 618, 780, 190, "#5d2a3a");
  ctx.fillStyle = "#274b5c";
  rounded(ctx, 216, 428, 170, 128, 34);
  ctx.fill();
  ctx.fillStyle = "#315d71";
  rounded(ctx, 196, 392, 64, 150, 30);
  ctx.fill();
  rounded(ctx, 342, 392, 64, 150, 30);
  ctx.fill();
  ctx.fillStyle = "#3d7189";
  rounded(ctx, 238, 452, 126, 62, 22);
  ctx.fill();
  ctx.fillStyle = COL.woodDark;
  ctx.fillRect(232, 548, 16, 26);
  ctx.fillRect(356, 548, 16, 26);
  ctx.fillStyle = COL.cream;
  ctx.save();
  ctx.translate(300, 470);
  ctx.rotate(-0.18);
  rounded(ctx, -34, -24, 68, 48, 4);
  ctx.fill();
  ctx.restore();
  halo(ctx, 1066, 420, 170, "rgba(255,190,90,.34)");
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.moveTo(1022, 428);
  ctx.lineTo(1042, 372);
  ctx.lineTo(1090, 372);
  ctx.lineTo(1110, 428);
  ctx.fill();
  ctx.fillStyle = COL.brassDark;
  ctx.fillRect(1062, 428, 8, 128);
  ctx.fillRect(1028, 552, 76, 10);
  paintCandle(ctx, 500, 540, time, 0.9);
}

function paintVault(ctx, state, time) {
  paintShell(ctx, time, "#8a6a2a");
  const f = state.flags;

  // Grandfather clock standing west of the door.
  const kx = 128;
  const ky = 82;
  ctx.fillStyle = linear(ctx, kx, ky, kx + 186, ky, [
    [0, "#7a4e26"],
    [0.5, "#96622f"],
    [1, "#5e3a18"],
  ]);
  rounded(ctx, kx, ky, 186, 482, 16);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 3;
  rounded(ctx, kx + 10, ky + 10, 166, 462, 12);
  ctx.stroke();
  ctx.fillStyle = COL.cream;
  ctx.beginPath();
  ctx.arc(kx + 93, ky + 96, 66, 0, 7);
  ctx.fill();
  ctx.strokeStyle = COL.brass;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = COL.ink;
  ctx.font = "bold 19px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const numerals = [
    "XII", "I", "II", "III", "IIII", "V",
    "VI", "VII", "VIII", "IX", "X", "XI",
  ];
  numerals.forEach((numeral, i) => {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(
      numeral,
      kx + 93 + Math.cos(angle) * 48,
      ky + 96 + Math.sin(angle) * 48,
    );
  });
  const shownTime = f.clockSolved ? { h: 7, m: 24 } : state.clockSet;
  const hourAngle =
    (((shownTime.h % 12) + shownTime.m / 60) / 12) * Math.PI * 2 -
    Math.PI / 2;
  const minuteAngle = (shownTime.m / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = COL.ink;
  ctx.lineCap = "round";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(kx + 93, ky + 96);
  ctx.lineTo(
    kx + 93 + Math.cos(hourAngle) * 34,
    ky + 96 + Math.sin(hourAngle) * 34,
  );
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(kx + 93, ky + 96);
  ctx.lineTo(
    kx + 93 + Math.cos(minuteAngle) * 52,
    ky + 96 + Math.sin(minuteAngle) * 52,
  );
  ctx.stroke();
  ctx.fillStyle = COL.brass;
  ctx.beginPath();
  ctx.arc(kx + 93, ky + 96, 7, 0, 7);
  ctx.fill();

  // Pendulum window; it only swings once the gear is seated.
  ctx.fillStyle = "#141c33";
  rounded(ctx, kx + 38, ky + 196, 110, 216, 52);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  const swing = f.gearInClock ? Math.sin(time * 2.4) * 0.2 : 0.14;
  ctx.save();
  ctx.translate(kx + 93, ky + 212);
  ctx.rotate(swing);
  ctx.strokeStyle = COL.brass;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 148);
  ctx.stroke();
  ctx.fillStyle = linear(ctx, -30, 130, 30, 190, [
    [0, "#ffd970"],
    [1, "#9a742a"],
  ]);
  ctx.beginPath();
  ctx.arc(0, 162, 25, 0, 7);
  ctx.fill();
  ctx.restore();
  if (f.gearInClock) {
    paintGear(ctx, kx + 93, ky + 232, 20, 9, time * 1.4, COL.brass);
  }
  ctx.fillStyle = f.clockSolved ? "#9fe8c4" : "#c9a44e";
  ctx.font = "bold 16px Georgia";
  const clockCaption = f.clockSolved
    ? "♪ CHIMED ♪"
    : f.gearInClock
      ? "tick… tock…"
      : "— silent —";
  ctx.fillText(clockCaption, kx + 93, ky + 448);

  // The vault door and its frame.
  const dx = 462;
  const dy = 78;
  ctx.fillStyle = "#2c2110";
  rounded(ctx, dx - 22, dy - 18, 400, 510, 26);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 4;
  ctx.stroke();

  if (state.won) {
    paintDawnDoor(ctx, dx, dy);
  } else {
    paintLockedDoor(ctx, state, dx, dy, time);
  }

  paintKeypad(ctx, state);
  paintDesk(ctx, state, time);
  paintRug(ctx, 640, 622, 700, 180, "#274b5c");
}

function paintDawnDoor(ctx, dx, dy) {
  // Door swung wide: dawn, hills, birds, the tower beyond.
  ctx.fillStyle = linear(ctx, dx, dy, dx, dy + 486, [
    [0, "#ffe9a8"],
    [0.6, "#ffb84d"],
    [1, "#ff8a5c"],
  ]);
  rounded(ctx, dx, dy, 356, 486, 18);
  ctx.fill();
  ctx.fillStyle = "#fff7dd";
  ctx.beginPath();
  ctx.arc(dx + 178, dy + 330, 74, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#7a4a3a";
  ctx.beginPath();
  ctx.moveTo(dx, dy + 486);
  ctx.lineTo(dx + 120, dy + 356);
  ctx.lineTo(dx + 240, dy + 420);
  ctx.lineTo(dx + 356, dy + 340);
  ctx.lineTo(dx + 356, dy + 486);
  ctx.fill();
  ctx.strokeStyle = "#5c3a2e";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  const birds = [
    [dx + 84, dy + 120],
    [dx + 150, dy + 88],
    [dx + 262, dy + 140],
  ];
  for (const [birdX, birdY] of birds) {
    ctx.beginPath();
    ctx.moveTo(birdX - 16, birdY);
    ctx.quadraticCurveTo(birdX - 5, birdY - 10, birdX, birdY);
    ctx.quadraticCurveTo(birdX + 5, birdY - 10, birdX + 16, birdY);
    ctx.stroke();
  }
  ctx.fillStyle = "#4a2c3a";
  ctx.fillRect(dx + 286, dy + 238, 34, 150);
  ctx.beginPath();
  ctx.moveTo(dx + 280, dy + 242);
  ctx.lineTo(dx + 303, dy + 196);
  ctx.lineTo(dx + 326, dy + 242);
  ctx.fill();
  halo(ctx, dx + 178, dy + 300, 430, "rgba(255,200,90,.5)");

  // The open leaf, foreshortened against the right jamb.
  ctx.save();
  ctx.translate(dx + 356, dy);
  ctx.transform(0.2, 0.1, 0, 1, 0, 0);
  ctx.fillStyle = "#2e4638";
  rounded(ctx, 0, 0, 356, 486, 18);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();
}

function paintLockedDoor(ctx, state, dx, dy, time) {
  const f = state.flags;
  ctx.fillStyle = linear(ctx, dx, dy, dx + 356, dy, [
    [0, "#3d5a4a"],
    [0.5, "#4d7260"],
    [1, "#2e4638"],
  ]);
  rounded(ctx, dx, dy, 356, 486, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.5)";
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(dx + i * 89, dy + 14);
    ctx.lineTo(dx + i * 89, dy + 472);
    ctx.stroke();
  }
  ctx.fillStyle = COL.brassDark;
  for (let i = 0; i < 8; i += 1) {
    for (const rivetX of [dx + 24, dx + 332]) {
      ctx.beginPath();
      ctx.arc(rivetX, dy + 36 + i * 60, 7, 0, 7);
      ctx.fill();
    }
  }

  // Arched window with a crescent moon.
  ctx.fillStyle = "#16264a";
  rounded(ctx, dx + 128, dy + 26, 100, 108, 48);
  ctx.fill();
  ctx.strokeStyle = COL.brass;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#fdf6d8";
  ctx.beginPath();
  ctx.arc(dx + 196, dy + 66, 17, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#16264a";
  ctx.beginPath();
  ctx.arc(dx + 205, dy + 60, 14, 0, 7);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(dx + 178, dy + 28);
  ctx.lineTo(dx + 178, dy + 132);
  ctx.stroke();

  // Star dial: three brass wheels in a recessed plate.
  ctx.fillStyle = "#1c2b22";
  rounded(ctx, dx + 78, dy + 150, 200, 92, 16);
  ctx.fill();
  ctx.strokeStyle = f.dialOpen ? COL.green : COL.brassDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  state.dials.forEach((face, i) => {
    const wheelX = dx + 118 + i * 60;
    const wheelY = dy + 196;
    ctx.fillStyle = linear(
      ctx,
      wheelX - 26,
      wheelY - 26,
      wheelX + 26,
      wheelY + 26,
      [
        [0, "#ffd970"],
        [1, "#9a742a"],
      ],
    );
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, 27, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "#5e4712";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#2a1c05";
    ctx.font = "bold 30px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(DIAL_FACES[face], wheelX, wheelY + 2);
  });
  ctx.fillStyle = f.dialOpen ? "#9fe8c4" : "#ffe9a8";
  ctx.font = "bold 15px Georgia";
  ctx.fillText(
    f.dialOpen ? "☾ ★ ☀ — DIAL OPEN" : "STAR DIAL",
    dx + 178,
    dy + 158,
  );

  // Handle wheel; it idles round once every lock is open.
  ctx.strokeStyle = COL.brass;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(dx + 178, dy + 300, 40, 0, 7);
  ctx.stroke();
  const allOpen = f.padlockOpen && f.keypadOpen && f.dialOpen;
  for (let i = 0; i < 4; i += 1) {
    const spoke = (i * Math.PI) / 2 + (allOpen ? time * 0.8 : 0.4);
    ctx.beginPath();
    ctx.moveTo(dx + 178, dy + 300);
    ctx.lineTo(
      dx + 178 + Math.cos(spoke) * 40,
      dy + 300 + Math.sin(spoke) * 40,
    );
    ctx.stroke();
  }

  // Hasp and the brass padlock itself.
  ctx.fillStyle = "#222";
  rounded(ctx, dx + 150, dy + 356, 56, 44, 8);
  ctx.fill();
  const lockX = dx + 178;
  const lockY = dy + 408;
  ctx.strokeStyle = f.padlockOpen ? COL.green : "#d8d8e0";
  ctx.lineWidth = 11;
  ctx.beginPath();
  if (f.padlockOpen) {
    ctx.arc(lockX - 8, lockY - 26, 24, Math.PI * 0.95, Math.PI * 2.05);
  } else {
    ctx.arc(lockX, lockY - 24, 24, Math.PI, 0);
  }
  ctx.stroke();
  ctx.fillStyle = linear(ctx, lockX - 36, lockY - 26, lockX + 36, lockY + 44, [
    [0, "#ffd970"],
    [1, "#a87c28"],
  ]);
  rounded(ctx, lockX - 37, lockY - 26, 74, 72, 14);
  ctx.fill();
  ctx.strokeStyle = "#5e4712";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#2a1c05";
  ctx.beginPath();
  ctx.arc(lockX, lockY + 2, 9, 0, 7);
  ctx.fill();
  ctx.fillRect(lockX - 4, lockY + 2, 8, 20);
  ctx.font = "bold 14px Georgia";
  ctx.fillText(f.padlockOpen ? "OPEN" : "PADLOCK", lockX, lockY + 60);
}

function paintKeypad(ctx, state) {
  const f = state.flags;
  const kx = 852;
  const ky = 216;
  ctx.fillStyle = linear(ctx, kx, ky, kx + 118, ky + 178, [
    [0, "#2a3760"],
    [1, "#141d3d"],
  ]);
  rounded(ctx, kx, ky, 118, 178, 16);
  ctx.fill();
  ctx.strokeStyle = f.keypadOpen ? COL.green : COL.brassDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#06120c";
  rounded(ctx, kx + 14, ky + 14, 90, 38, 8);
  ctx.fill();
  ctx.fillStyle = f.keypadOpen ? "#5df2a0" : "#ffb84d";
  ctx.font = "bold 24px Courier New";
  ctx.textAlign = "center";
  ctx.fillText(
    f.keypadOpen ? "OPEN" : state.codeEntry.padEnd(4, "·"),
    kx + 59,
    ky + 40,
  );
  const glyphs = "123456789*0#";
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const keyX = kx + 16 + col * 32;
      const keyY = ky + 64 + row * 27;
      ctx.fillStyle = "#35477c";
      rounded(ctx, keyX, keyY, 26, 21, 6);
      ctx.fill();
      ctx.fillStyle = "#ffe9a8";
      ctx.font = "bold 14px Georgia";
      ctx.fillText(glyphs[row * 3 + col], keyX + 13, keyY + 11);
    }
  }
  ctx.fillStyle = f.keypadOpen ? COL.green : COL.red;
  ctx.beginPath();
  ctx.arc(kx + 59, ky + 8, 5, 0, 7);
  ctx.fill();
  namePlaque(ctx, kx + 59, ky + 186, "🔢 KEYPAD");
}

function paintDesk(ctx, state, time) {
  const f = state.flags;
  const tx = 872;
  const ty = 428;
  ctx.fillStyle = linear(ctx, tx, ty, tx, ty + 142, [
    [0, "#7a4e26"],
    [1, "#4a2c14"],
  ]);
  rounded(ctx, tx, ty + 26, 316, 116, 10);
  ctx.fill();
  ctx.fillStyle = "#96622f";
  rounded(ctx, tx - 10, ty, 336, 32, 10);
  ctx.fill();
  const drawerShift = f.drawerOpen ? 16 : 0;
  ctx.fillStyle = f.drawerOpen ? "#4a3018" : "#5e3a18";
  rounded(ctx, tx + 26, ty + 48 + drawerShift, 264, 62, 8);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (f.drawerOpen) {
    ctx.font = "30px Georgia";
    ctx.textAlign = "center";
    if (!state.inventory.includes("screwdriver")) {
      ctx.fillText("🪛", tx + 110, ty + 92);
    }
    if (!state.inventory.includes("torch")) {
      ctx.fillText("🔦", tx + 200, ty + 92);
    }
  }
  ctx.fillStyle = COL.brass;
  ctx.beginPath();
  ctx.arc(tx + 158, ty + 79 + drawerShift, 10, 0, 7);
  ctx.fill();
  paintCandle(ctx, tx + 292, ty - 2, time, 1.05);
  ctx.fillStyle = COL.cream;
  ctx.save();
  ctx.translate(tx + 86, ty + 12);
  ctx.rotate(0.08);
  rounded(ctx, -46, -16, 92, 30, 4);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#8a3b12";
  ctx.font = "italic 14px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("“mind the bell…”", tx + 86, ty + 17);
}

function paintWorkshop(ctx, state, time) {
  paintShell(ctx, time, "#5b4a8a");
  const f = state.flags;

  // Vent grille on the west wall; the gear hides behind it.
  const vx = 132;
  const vy = 128;
  ctx.fillStyle = "#10162a";
  rounded(ctx, vx, vy, 218, 178, 14);
  ctx.fill();
  ctx.strokeStyle = "#5c6a8a";
  ctx.lineWidth = 6;
  ctx.stroke();
  if (f.ventOpen) {
    ctx.fillStyle = "#05070f";
    rounded(ctx, vx + 14, vy + 14, 190, 150, 10);
    ctx.fill();
    const gearWaiting =
      !state.inventory.includes("gear") && !f.gearInClock;
    if (gearWaiting) {
      paintGear(ctx, vx + 109, vy + 89, 46, 10, time * 0.6, COL.brass);
      halo(ctx, vx + 109, vy + 89, 110, "rgba(255,200,90,.35)");
    } else {
      ctx.fillStyle = "#5c6a8a";
      ctx.font = "italic 18px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("empty…", vx + 109, vy + 95);
    }
    // Grille swung down on its hinge.
    ctx.save();
    ctx.translate(vx + 218, vy + 178);
    ctx.rotate(0.5);
    ctx.fillStyle = "rgba(92,106,138,.85)";
    rounded(ctx, -218, -14, 218, 16, 6);
    ctx.fill();
    ctx.restore();
  } else {
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = linear(ctx, vx, vy + 18 + i * 26, vx, vy + 36 + i * 26, [
        [0, "#7c8cae"],
        [1, "#3c4a68"],
      ]);
      rounded(ctx, vx + 16, vy + 18 + i * 26, 186, 17, 8);
      ctx.fill();
    }
    ctx.fillStyle = "#c8d2e8";
    const screws = [
      [vx + 18, vy + 18],
      [vx + 200, vy + 18],
      [vx + 18, vy + 160],
      [vx + 200, vy + 160],
    ];
    for (const [screwX, screwY] of screws) {
      ctx.beginPath();
      ctx.arc(screwX, screwY, 8, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#3c4a68";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(screwX - 5, screwY);
      ctx.lineTo(screwX + 5, screwY);
      ctx.stroke();
    }
  }
  namePlaque(
    ctx,
    vx + 109,
    vy + 188,
    f.ventOpen ? "🌀 VENT — OPEN" : "🌀 VENT GRILLE",
  );

  // Pegboard: every tool except the one you actually need.
  const px = 430;
  const py = 96;
  ctx.fillStyle = "#3a2c1c";
  rounded(ctx, px, py, 360, 250, 14);
  ctx.fill();
  ctx.strokeStyle = COL.brassDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,.5)";
  for (let x = px + 22; x < px + 350; x += 30) {
    for (let y = py + 22; y < py + 240; y += 30) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 7);
      ctx.fill();
    }
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tools = [
    ["⚒", "HAMMER"],
    ["✂", "SHEARS"],
    ["⚙", "GEARS"],
    ["📐", "SQUARE"],
    ["🔩", "BOLTS"],
    ["🪛", "DRIVER"],
  ];
  tools.forEach(([glyph, label], i) => {
    const toolX = px + 66 + (i % 3) * 114;
    const toolY = py + 60 + Math.floor(i / 3) * 118;
    ctx.fillStyle = "rgba(255,233,168,.13)";
    ctx.beginPath();
    ctx.arc(toolX, toolY, 44, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(232,182,76,.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "46px Georgia";
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(glyph, toolX, toolY - 4);
    ctx.font = "bold 12px Georgia";
    ctx.fillStyle = "#c9a44e";
    ctx.fillText(label, toolX, toolY + 34);
  });
  namePlaque(ctx, px + 180, py + 258, "🧰 TOOL BOARD");

  // Decorative wall gears, turning at their own lazy speeds.
  paintGear(ctx, 1024, 156, 58, 11, time * 0.35, "#c79a3d");
  paintGear(ctx, 1128, 222, 42, 9, -time * 0.48 + 0.4, "#8a9ab5");
  paintGear(ctx, 1006, 248, 30, 8, -time * 0.7, "#a63d40");
  namePlaque(ctx, 1062, 292, "⚙ WALL GEARS");

  paintBench(ctx, state, time);
  paintPlant(ctx, state, time);
  paintRug(ctx, 560, 624, 640, 176, "#3a2a55");
  paintCandle(ctx, 150, 548, time, 1);
}

function paintBench(ctx, state, time) {
  const bx = 392;
  const by = 396;
  ctx.fillStyle = linear(ctx, bx, by, bx, by + 168, [
    [0, "#7a4e26"],
    [1, "#3c2410"],
  ]);
  rounded(ctx, bx, by + 34, 500, 134, 10);
  ctx.fill();
  ctx.fillStyle = "#a06a34";
  rounded(ctx, bx - 14, by, 528, 40, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.4)";
  ctx.lineWidth = 2;
  for (const lineY of [by + 84, by + 128]) {
    ctx.beginPath();
    ctx.moveTo(bx + 18, lineY);
    ctx.lineTo(bx + 482, lineY);
    ctx.stroke();
  }
  for (const drawerX of [bx + 36, bx + 196, bx + 356]) {
    ctx.fillStyle = "#5e3a18";
    rounded(ctx, drawerX, by + 58, 128, 84, 9);
    ctx.fill();
    ctx.strokeStyle = COL.brassDark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = COL.brass;
    ctx.beginPath();
    ctx.arc(drawerX + 64, by + 100, 9, 0, 7);
    ctx.fill();
  }

  // Blueprint, loose gears, a half-mended clock, candle.
  ctx.fillStyle = "#1d3a5c";
  rounded(ctx, bx + 44, by - 66, 190, 62, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(180,220,255,.8)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx + 104, by - 38, 20, 0, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx + 168, by - 38, 13, 0, 7);
  ctx.stroke();
  ctx.fillStyle = "rgba(180,220,255,.9)";
  ctx.font = "italic 14px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("vault door — 3 locks", bx + 139, by - 12);
  paintGear(ctx, bx + 316, by - 24, 30, 9, time * 0.5, COL.brass);
  paintGear(ctx, bx + 386, by - 14, 20, 8, -time * 0.8, "#8a9ab5");
  paintCandle(ctx, bx + 462, by - 4, time, 1.15);
  ctx.font = "40px Georgia";
  ctx.fillText("⏰", bx + 262, by - 22);
  namePlaque(ctx, bx + 250, by + 172, "🛠 WORKBENCH");
}

function paintPlant(ctx, state, time) {
  const gx = 968;
  const gy = 330;
  halo(ctx, gx + 95, gy + 60, 170, "rgba(90,220,150,.14)");
  ctx.strokeStyle = "#2e6b3e";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i += 1) {
    const angle = -Math.PI / 2 + (i - 4) * 0.34;
    const length = 96 + (i % 3) * 30;
    const tipX = gx + 95 + Math.cos(angle) * length;
    const tipY = gy + 118 + Math.sin(angle) * length + 26;
    ctx.beginPath();
    ctx.moveTo(gx + 95, gy + 118);
    ctx.quadraticCurveTo(
      gx + 95 + Math.cos(angle) * length * 0.6,
      gy + 118 + Math.sin(angle) * length * 0.7,
      tipX,
      tipY,
    );
    ctx.stroke();
    ctx.fillStyle = i % 2 ? "#3f9a55" : "#2e7d46";
    ctx.save();
    ctx.translate(tipX, gy + 144 + Math.sin(angle) * length);
    ctx.rotate(angle + 0.7);
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 11, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = linear(ctx, gx + 30, gy + 118, gx + 160, gy + 238, [
    [0, "#b45a32"],
    [1, "#7c3a1e"],
  ]);
  ctx.beginPath();
  ctx.moveTo(gx + 34, gy + 128);
  ctx.lineTo(gx + 156, gy + 128);
  ctx.lineTo(gx + 138, gy + 238);
  ctx.lineTo(gx + 52, gy + 238);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c96a3e";
  rounded(ctx, gx + 24, gy + 108, 142, 30, 9);
  ctx.fill();
  ctx.fillStyle = "#3a2412";
  ctx.beginPath();
  ctx.ellipse(gx + 95, gy + 112, 62, 10, 0, 0, 7);
  ctx.fill();
  if (!state.flags.plantSearched) {
    // Something small and brass glints under the rim.
    const twinkle = 0.55 + Math.sin(time * 3.4) * 0.45;
    ctx.fillStyle = `rgba(255,217,112,${twinkle})`;
    ctx.font = "26px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("✦", gx + 158, gy + 226);
  }
  namePlaque(ctx, gx + 95, gy + 246, "🪴 PLANT POT");
}

export function drawScene(ctx, state, time, hoverId) {
  if (state.view === 0) paintLibrary(ctx, state, time);
  else if (state.view === 2) paintWorkshop(ctx, state, time);
  else paintVault(ctx, state, time);

  // Dashed brass halo around whatever the cursor rests on.
  if (hoverId && state.started && !state.won) {
    const target = HOTSPOTS[state.view].find(
      (entry) => entry.id === hoverId,
    );
    if (target) {
      const pulse = 0.65 + Math.sin(time * 5) * 0.3;
      ctx.strokeStyle = `rgba(255,217,112,${pulse})`;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -time * 30;
      rounded(
        ctx,
        target.x - 6,
        target.y - 6,
        target.w + 12,
        target.h + 12,
        18,
      );
      ctx.stroke();
      ctx.setLineDash([]);
      namePlaque(
        ctx,
        target.x + target.w / 2,
        Math.max(64, target.y - 38),
        target.label,
      );
    }
  }

  // Dust motes drifting through the candlelight.
  ctx.fillStyle = "rgba(255,233,168,.5)";
  for (let i = 0; i < 26; i += 1) {
    const moteX = (i * 173 + time * (6 + (i % 5))) % 1280;
    const moteY =
      90 + ((i * 97 + Math.sin(time * 0.7 + i) * 22 + 460) % 460);
    ctx.globalAlpha = 0.12 + (i % 4) * 0.07;
    ctx.beginPath();
    ctx.arc(moteX, moteY, 1.8, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
