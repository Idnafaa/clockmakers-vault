// Puzzle-chain rules and the single mutable game state.
//
// How the locks fall, in order of discovery:
//   fern pot  -> small key        desk drawer -> driver + torch
//   vent      -> brass gear       gear        -> clock ticks again
//   painting  -> clock wants 7:24 chime       -> brass key + note
//   calendar  -> circled 1893     keypad      -> that year
//   book rhyme-> moon/star/sun    star dial   -> that order
// With padlock, keypad and dial all open, the door itself wins.

export const ITEMS = {
  smallKey: { name: "Small key", icon: "🗝️" },
  screwdriver: { name: "Screwdriver", icon: "🪛" },
  torch: { name: "Torch", icon: "🔦" },
  gear: { name: "Brass gear", icon: "⚙️" },
  brassKey: { name: "Brass key", icon: "🔑" },
  note: { name: "Bram’s note", icon: "📜" },
};

// The three answers, each planted in a different chamber.
export const KEYPAD_CODE = "1893"; // year ringed on the calendar
export const CLOCK_TIME = { h: 7, m: 24 }; // hands in the painting
export const DIAL_ORDER = ["☾", "★", "☀"]; // moon, star, sun rhyme
export const DIAL_FACES = ["☀", "☾", "★", "♜", "⚓"];

const FLAG_NAMES = [
  "plantSearched",
  "drawerOpen",
  "ventOpen",
  "gearInClock",
  "clockSolved",
  "paintingSeen",
  "calendarSeen",
  "booksSeen",
  "rugLifted",
  "padlockOpen",
  "keypadOpen",
  "dialOpen",
];

export function freshState() {
  const flags = {};
  for (const name of FLAG_NAMES) flags[name] = false;
  return {
    started: false,
    won: false,
    lost: false,
    view: 1, // 0 library, 1 vault door, 2 workshop
    secondsLeft: 600,
    hintsUsed: 0,
    clicks: 0,
    inventory: [],
    selected: null,
    flags,
    clockSet: { h: 12, m: 0 },
    dials: [0, 2, 4], // faces showing: sun, star, anchor
    codeEntry: "",
    message: "",
  };
}

export function locksOpen(state) {
  const f = state.flags;
  return [f.padlockOpen, f.keypadOpen, f.dialOpen].filter(Boolean)
    .length;
}

export function objectiveFor(state) {
  const f = state.flags;
  const held = (item) => state.inventory.includes(item);
  if (state.won) return "You escaped the Clockmaker’s Vault!";
  const open = locksOpen(state);
  if (open === 3)
    return "All three locks are open — pull the vault door!";
  if (open > 0) return `${open} of 3 locks open. Keep going.`;
  if (held("brassKey"))
    return "The brass key fits the padlock. Two locks remain.";
  if (f.gearInClock && !f.clockSolved)
    return "The clock ticks again. What time is it waiting for?";
  if (held("gear"))
    return "A brass gear — something in here is missing one.";
  if (held("screwdriver"))
    return "A screwdriver. Screws, screws… where are the screws?";
  if (held("smallKey"))
    return "A small key. It must fit a small lock.";
  return "Three locks on the vault door. Search the chambers for clues.";
}

// Hints walk the chain in order and only spell an answer out once
// the player has already reached the step that needs it.
const HINT_STEPS = [
  [
    (s) => !s.flags.plantSearched,
    "Gardeners hide spare keys in the strangest places. " +
      "Check the plant pot in the workshop.",
  ],
  [
    (s) =>
      !s.inventory.includes("smallKey") && !s.flags.drawerOpen,
    "Look under the plant pot, east chamber.",
  ],
  [
    (s) => !s.flags.drawerOpen,
    "Select the small key, then click the desk drawer beside the vault door.",
  ],
  [
    (s) => !s.flags.ventOpen,
    "The vent grille by the bench has four screws. Your screwdriver fits.",
  ],
  [
    (s) =>
      !s.inventory.includes("gear") && !s.flags.gearInClock,
    "Reach into the open vent.",
  ],
  [
    (s) => !s.flags.gearInClock,
    "Select the brass gear, then click the grandfather clock.",
  ],
  [
    (s) => !s.flags.paintingSeen,
    "The painting in the library shows the tower at a very specific moment.",
  ],
  [
    (s) => !s.flags.clockSolved,
    "Set the clock to the time in the painting — 7:24 — then pull the chime lever.",
  ],
  [
    (s) => !s.flags.padlockOpen,
    "Select the brass key and click the padlock on the vault door.",
  ],
  [
    (s) => !s.flags.calendarSeen,
    "Bram circled a year on the library calendar. Keypads love years.",
  ],
  [
    (s) => !s.flags.keypadOpen,
    "The keypad code is the circled year: 1893.",
  ],
  [
    (s) => !s.flags.booksSeen,
    "Read the rhyme tucked between the library books.",
  ],
  [
    (s) => !s.flags.dialOpen,
    "Turn the star dial to moon, star, sun — in that order.",
  ],
];

export function nextHint(state) {
  for (const [applies, text] of HINT_STEPS) {
    if (applies(state)) return text;
  }
  return "All three locks are open. Click the vault door!";
}

export function gradeFor(state) {
  const left = state.secondsLeft;
  if (state.hintsUsed === 0 && left > 360)
    return "S — Master Clockmaker";
  if (left > 300) return "A — Swift Escape";
  if (left > 180) return "B — Out in Time";
  if (left > 60) return "C — Narrow Escape";
  return "D — By a Hair";
}
