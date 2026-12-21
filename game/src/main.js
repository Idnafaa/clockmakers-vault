// Game flow: clicks become puzzle actions, the inventory bar and
// HUD mirror the state, a ten-minute countdown runs underneath,
// and ?shot= modes stage the four screenshots.

import {
  CLOCK_TIME,
  DIAL_FACES,
  DIAL_ORDER,
  ITEMS,
  KEYPAD_CODE,
  freshState,
  gradeFor,
  locksOpen,
  nextHint,
  objectiveFor,
} from "./state.js";
import { HOTSPOTS, VIEW_NAMES, drawScene } from "./scene.js";
import {
  booksPanel,
  calendarPanel,
  clockPanel,
  closePanel,
  dialPanel,
  keypadPanel,
  notePanel,
  paintingPanel,
  panelOpen,
} from "./puzzles.js";
import { initAudio, sfx, toggleSound } from "./audio.js";

const byId = (id) => document.getElementById(id);
const canvas = byId("room");
const ctx = canvas.getContext("2d");

let state = freshState();
let hoverId = null;
let toastTimer = null;
let lastShownSecond = -1;

function toast(message, ms = 3400) {
  state.message = message;
  const element = byId("toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => element.classList.remove("show"),
    ms,
  );
}

function award(item, message) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
  sfx.pickup();
  toast(message);
  refreshHud();
}

const LOCK_CHIPS = [
  ["lock-pad", "padlockOpen", "🔒"],
  ["lock-key", "keypadOpen", "🔢"],
  ["lock-dial", "dialOpen", "☾"],
];

function refreshHud() {
  byId("objective").textContent = objectiveFor(state);
  byId("room-name").textContent = VIEW_NAMES[state.view];
  byId("nav-left").disabled = state.view === 0;
  byId("nav-right").disabled = state.view === 2;

  for (const [chipId, flag, shutGlyph] of LOCK_CHIPS) {
    const chip = byId(chipId);
    const open = state.flags[flag];
    chip.classList.toggle("open", open);
    chip.textContent = chip.textContent.replace(
      /^[🔒🔢☾🔓✓]+/,
      open ? "✓" : shutGlyph,
    );
  }

  const slots = byId("inv-slots");
  slots.innerHTML = "";
  for (let i = 0; i < 6; i += 1) {
    slots.appendChild(buildSlot(state.inventory[i]));
  }
}

function buildSlot(item) {
  const slot = document.createElement("div");
  const classes = ["slot", item ? "filled" : "empty"];
  if (item && state.selected === item) classes.push("selected");
  slot.className = classes.join(" ");
  if (!item) return slot;

  slot.innerHTML =
    `<span class="icon">${ITEMS[item].icon}</span>` +
    `<span class="name">${ITEMS[item].name}</span>`;
  slot.title = ITEMS[item].name;
  slot.addEventListener("click", () => {
    initAudio();
    if (item === "note") {
      notePanel();
      return;
    }
    state.selected = state.selected === item ? null : item;
    sfx.click();
    toast(
      state.selected
        ? `${ITEMS[item].icon} ${ITEMS[item].name} in hand — click where to use it.`
        : "Put away.",
      1800,
    );
    refreshHud();
  });
  return slot;
}

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return `${minutes}:${rest}`;
}

function announceIfDoorReady() {
  if (locksOpen(state) === 3) {
    toast("🔓🔓🔓 All three locks are open! Click the vault door!", 5200);
  }
}

// One handler per hotspot id; the chain lives here.
const ACTIONS = {
  plant() {
    const f = state.flags;
    if (!f.plantSearched) {
      f.plantSearched = true;
      award(
        "smallKey",
        "🗝️ Under the plant pot: a small brass key, still warm from the soil.",
      );
    } else {
      toast("Just soil and roots now. The fern approves of you.");
    }
  },

  desk() {
    const f = state.flags;
    if (!f.drawerOpen) {
      if (state.inventory.includes("smallKey")) {
        f.drawerOpen = true;
        state.selected = null;
        sfx.unlock();
        toast(
          "🔓 The small key turns. The drawer slides open — take what is inside!",
        );
      } else {
        sfx.denied();
        toast("The desk drawer is locked. A small lock wants a small key.");
      }
    } else if (!state.inventory.includes("screwdriver")) {
      award(
        "screwdriver",
        "🪛 A screwdriver! Bram kept his tools where his secrets were.",
      );
    } else if (!state.inventory.includes("torch")) {
      award("torch", "🔦 A torch, too. The dark corners feel less smug now.");
    } else {
      toast("Empty but for pencil shavings and a smell of cedar.");
    }
  },

  vent() {
    const f = state.flags;
    if (!f.ventOpen) {
      if (state.inventory.includes("screwdriver")) {
        f.ventOpen = true;
        state.selected = null;
        sfx.creak();
        toast(
          "🌀 Four screws out. The grille swings open — something brass glints inside!",
        );
      } else {
        sfx.denied();
        toast("A vent grille, held by four screws. You need a screwdriver.");
      }
    } else if (
      !state.inventory.includes("gear") &&
      !f.gearInClock
    ) {
      award(
        "gear",
        "⚙️ A heavy brass gear, hidden in the vent. Something is missing this.",
      );
    } else {
      toast("Dust, cobwebs, and one very relieved spider.");
    }
  },

  clock() {
    const f = state.flags;
    if (!f.gearInClock) {
      if (state.inventory.includes("gear")) {
        f.gearInClock = true;
        state.selected = null;
        state.inventory = state.inventory.filter(
          (item) => item !== "gear",
        );
        sfx.unlock();
        toast(
          "⚙️ The gear seats with a clunk. Tick… tock… the clock lives! Click it again to set the hands.",
        );
        refreshHud();
      } else {
        toast(
          "The grandfather clock is silent — a gear is missing from its works.",
        );
      }
      return;
    }
    if (f.clockSolved) {
      toast("The clock ticks contentedly at 7:24, Bram’s favourite moment.");
      return;
    }
    clockPanel(state, adjustClock, tryChime);
  },

  painting() {
    state.flags.paintingSeen = true;
    sfx.click();
    paintingPanel();
  },

  calendar() {
    state.flags.calendarSeen = true;
    sfx.click();
    calendarPanel();
  },

  books() {
    state.flags.booksSeen = true;
    sfx.click();
    booksPanel();
  },

  padlock() {
    const f = state.flags;
    if (f.padlockOpen) {
      toast("The padlock hangs open, defeated.");
    } else if (state.inventory.includes("brassKey")) {
      f.padlockOpen = true;
      state.selected = null;
      sfx.unlock();
      toast("🔓 CLICK! The brass padlock springs open. One lock down!");
      announceIfDoorReady();
    } else {
      sfx.denied();
      toast("A heavy brass padlock. It wants its brass key.");
    }
  },

  keypad() {
    if (state.flags.keypadOpen) {
      toast("The keypad glows green: OPEN.");
      return;
    }
    keypadPanel(state, pressKey);
  },

  dial() {
    if (state.flags.dialOpen) {
      toast("☾ ★ ☀ — the star dial rests open.");
      return;
    }
    dialPanel(state, turnWheel);
  },

  door() {
    if (locksOpen(state) === 3) {
      winGame();
      return;
    }
    sfx.denied();
    toast(
      `The vault door holds fast — ${3 - locksOpen(state)} of its 3 locks still shut: padlock, keypad, star dial.`,
    );
  },

  armchair() {
    toast(
      "A deep armchair. Bram napped here; the cushion still holds his shape.",
    );
    sfx.click();
  },

  lamp() {
    toast(
      "The reading lamp hums. Under its shade, someone underlined “moon wakes” three times.",
    );
    sfx.click();
  },

  pegboard() {
    toast(
      "Hammers, saws, clamps — every tool but the one you need. Typical Bram.",
    );
    sfx.click();
  },

  bench() {
    toast(
      "A half-mended clock and a blueprint: “vault door — 3 locks”. He built his own puzzle.",
    );
    sfx.click();
  },

  gears() {
    toast("Wall gears turn slowly, driven by something deep in the house.");
    sfx.click();
  },
};

function adjustClock(direction) {
  sfx.dial();
  const set = state.clockSet;
  if (direction === "h+") set.h = (set.h % 12) + 1;
  if (direction === "h-") set.h = ((set.h + 10) % 12) + 1;
  if (direction === "m+") set.m = (set.m + 1) % 60;
  if (direction === "m-") set.m = (set.m + 59) % 60;
}

function tryChime() {
  const { h, m } = state.clockSet;
  if (h !== CLOCK_TIME.h || m !== CLOCK_TIME.m) {
    sfx.denied();
    toast("🔔 A dull, wrong chime. That is not the time it is waiting for.");
    return;
  }
  state.flags.clockSolved = true;
  sfx.chime();
  closePanel();
  award(
    "brassKey",
    "🔔 The clock chimes seven-and-twenty-four! A compartment pops open: the brass key!",
  );
  if (!state.inventory.includes("note")) {
    state.inventory.push("note");
  }
  refreshHud();
}

function pressKey(key) {
  sfx.beep();
  if (key === "C") state.codeEntry = "";
  else if (key === "⌫") state.codeEntry = state.codeEntry.slice(0, -1);
  else if (state.codeEntry.length < 4) state.codeEntry += key;

  if (state.codeEntry.length < 4) return true;
  if (state.codeEntry === KEYPAD_CODE) {
    state.flags.keypadOpen = true;
    sfx.unlock();
    closePanel();
    toast("🔢 1-8-9-3… BEEP-BEEP! The keypad lock releases!");
    announceIfDoorReady();
    refreshHud();
    return false;
  }
  sfx.denied();
  toast("🚫 Wrong code. The calendar in the library remembers…");
  state.codeEntry = "";
  return true;
}

function turnWheel(index) {
  sfx.dial();
  state.dials[index] =
    (state.dials[index] + 1) % DIAL_FACES.length;
  const showing = state.dials.map((face) => DIAL_FACES[face]).join();
  if (showing !== DIAL_ORDER.join()) return true;
  state.flags.dialOpen = true;
  sfx.unlock();
  closePanel();
  toast("☾ ★ ☀ Moon, star, sun — the star dial clicks open!");
  announceIfDoorReady();
  refreshHud();
  return false;
}

function act(id) {
  if (!state.started || state.won || state.lost) return;
  state.clicks += 1;
  initAudio();
  const handler = ACTIONS[id];
  if (handler) handler();
  else sfx.click();
  refreshHud();
}

function showOverlay(kicker, heading, html, buttonText) {
  byId("overlay-kicker").textContent = kicker;
  document.querySelector("#overlay-card h1").innerHTML = heading;
  byId("overlay-text").innerHTML = html;
  byId("start-btn").textContent = buttonText;
}

function winGame() {
  state.won = true;
  sfx.creak();
  setTimeout(() => sfx.fanfare(), 350);
  closePanel();
  refreshHud();
  const usedSeconds = 600 - Math.ceil(state.secondsLeft);
  const hintWord = state.hintsUsed === 1 ? "hint" : "hints";
  showOverlay(
    "🌅 DAWN BREAKS OVER THE TOWER",
    "You Escaped!",
    `The vault door swings wide and morning pours in. You escaped in
     <b>${formatClock(usedSeconds)}</b> with
     <b>${formatClock(state.secondsLeft)}</b> to spare,
     ${state.hintsUsed} ${hintWord} used, ${state.clicks} clicks.<br>
     <span style="font-size:1.5em;color:#ffd970">Grade ${gradeFor(state)}</span>`,
    "↻  Play again",
  );
  setTimeout(() => byId("overlay").classList.remove("hidden"), 900);
}

function loseGame() {
  state.lost = true;
  sfx.bell();
  closePanel();
  showOverlay(
    "🔔 THE TOWER BELL TOLLS",
    "Locked In…",
    `Ten minutes gone, and the bell seals the workshop for another night.
     You opened <b>${locksOpen(state)} of 3</b> locks. Bram's clues are still
     hiding in plain sight — try again, quicker and cleverer.`,
    "↻  Try again",
  );
  byId("overlay").classList.remove("hidden");
}

function startGame() {
  state = freshState();
  state.started = true;
  state.view = 1;
  byId("overlay").classList.add("hidden");
  closePanel();
  initAudio();
  sfx.unlock();
  toast(
    "🔒 Midnight. Three locks, ten minutes. Search the chambers — start anywhere.",
    4600,
  );
  refreshHud();
}

function goView(view) {
  state.view = Math.max(0, Math.min(2, view));
  sfx.click();
  closePanel();
  refreshHud();
}

function useHint() {
  if (!state.started || state.won || state.lost) return;
  state.hintsUsed += 1;
  state.secondsLeft = Math.max(1, state.secondsLeft - 30);
  sfx.beep();
  toast(`💡 ${nextHint(state)}  (−30s)`, 6000);
}

// ---- pointer input over the painted chambers ----

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

function hotspotAt(point) {
  // Smallest rectangle wins, so locks beat the door behind them.
  const hits = HOTSPOTS[state.view].filter(
    (entry) =>
      point.x >= entry.x &&
      point.x <= entry.x + entry.w &&
      point.y >= entry.y &&
      point.y <= entry.y + entry.h,
  );
  hits.sort((a, b) => a.w * a.h - b.w * b.h);
  return hits[0] || null;
}

canvas.addEventListener("mousemove", (event) => {
  const hit = hotspotAt(canvasPoint(event));
  hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit ? "pointer" : "default";
});

canvas.addEventListener("click", (event) => {
  if (panelOpen()) return;
  const hit = hotspotAt(canvasPoint(event));
  if (hit) act(hit.id);
});

byId("nav-left").addEventListener("click", () => goView(state.view - 1));
byId("nav-right").addEventListener("click", () => goView(state.view + 1));
byId("panel-close").addEventListener("click", () => {
  closePanel();
  sfx.click();
});
byId("start-btn").addEventListener("click", startGame);
byId("restart-btn").addEventListener("click", startGame);
byId("hint-btn").addEventListener("click", useHint);
byId("sound-btn").addEventListener("click", (event) => {
  initAudio();
  event.target.textContent = toggleSound() ? "🔊" : "🔇";
});

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") goView(state.view - 1);
  else if (event.key === "ArrowRight") goView(state.view + 1);
  else if (event.key === "Escape") closePanel();
  else if (event.key === "h" || event.key === "H") useHint();
  else if (event.key === "r" || event.key === "R") startGame();
  else if (event.key === "Enter" && !state.started) startGame();
});

// ---- render loop with the countdown ----

let previousFrame = performance.now();

function frame(now) {
  const delta = Math.min(0.05, (now - previousFrame) / 1000);
  previousFrame = now;

  if (state.started && !state.won && !state.lost) {
    state.secondsLeft -= delta;
    const wholeSecond = Math.ceil(state.secondsLeft);
    if (wholeSecond !== lastShownSecond) {
      lastShownSecond = wholeSecond;
      const timer = byId("timer");
      timer.textContent = formatClock(state.secondsLeft);
      timer.classList.toggle("low", state.secondsLeft <= 60);
      if (state.secondsLeft <= 10 && state.secondsLeft > 0) {
        sfx.tick();
      }
    }
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      byId("timer").textContent = "0:00";
      loseGame();
    }
  }

  drawScene(ctx, state, now / 1000, hoverId);
  requestAnimationFrame(frame);
}

// ---- screenshot staging: ?shot=cover|library|keypad|win ----

function stageShot(name) {
  state = freshState();
  state.started = true;
  byId("overlay").classList.add("hidden");
  const f = state.flags;

  if (name === "cover") {
    state.view = 1;
    state.secondsLeft = 512;
    state.inventory = ["smallKey", "screwdriver", "torch"];
    f.plantSearched = true;
    f.drawerOpen = true;
    toast(
      "🔒 Three locks: padlock, keypad, star dial. Every answer hides in plain sight.",
      60000,
    );
  } else if (name === "library") {
    state.view = 0;
    state.secondsLeft = 447;
    state.inventory = ["smallKey", "screwdriver", "torch", "gear"];
    f.plantSearched = true;
    f.drawerOpen = true;
    f.ventOpen = true;
    f.paintingSeen = true;
    toast(
      "🖼 The painting shows the tower at 7:24. The calendar circles 1893.",
      60000,
    );
  } else if (name === "keypad") {
    state.view = 1;
    state.secondsLeft = 388;
    state.inventory = ["screwdriver", "torch", "brassKey", "note"];
    Object.assign(f, {
      plantSearched: true,
      drawerOpen: true,
      ventOpen: true,
      gearInClock: true,
      clockSolved: true,
      paintingSeen: true,
      calendarSeen: true,
      padlockOpen: true,
    });
    state.codeEntry = "189";
    act("keypad");
    state.codeEntry = "189";
    toast(
      "🔢 Padlock open! The calendar year — 1893 — is the keypad code.",
      60000,
    );
  } else if (name === "win") {
    state.view = 1;
    state.secondsLeft = 274;
    state.won = true;
    state.clicks = 41;
    state.inventory = ["screwdriver", "torch", "brassKey", "note"];
    Object.assign(f, {
      plantSearched: true,
      drawerOpen: true,
      ventOpen: true,
      gearInClock: true,
      clockSolved: true,
      padlockOpen: true,
      keypadOpen: true,
      dialOpen: true,
    });
    byId("overlay").classList.add("hidden");
    toast("🌅 All three locks open — dawn, and freedom!", 60000);
  }

  refreshHud();
  byId("timer").textContent = formatClock(state.secondsLeft);
}

const shotName = new URLSearchParams(location.search).get("shot");
if (shotName) stageShot(shotName);
else refreshHud();
requestAnimationFrame(frame);

// Handle for the headless win-path simulation.
window.__vault = {
  get state() {
    return state;
  },
  act,
  goView,
  startGame,
  useHint,
};
