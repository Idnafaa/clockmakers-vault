// Zoom panels: small DOM cards floating over the canvas for each
// clue and each lock mechanism. This module only renders and wires
// buttons; main.js decides what solving one means.

import { DIAL_FACES } from "./state.js";

const byId = (id) => document.getElementById(id);

export function openPanel(title, html) {
  byId("panel-title").textContent = title;
  byId("panel-body").innerHTML = html;
  byId("panel").classList.remove("hidden");
}

export function closePanel() {
  byId("panel").classList.add("hidden");
}

export function panelOpen() {
  return !byId("panel").classList.contains("hidden");
}

function wireButtons(selector, handler) {
  byId("panel-body")
    .querySelectorAll(selector)
    .forEach((button) =>
      button.addEventListener("click", () => handler(button)),
    );
}

export function paintingPanel() {
  openPanel(
    "🖼 The Tower at Dusk",
    `
    <div class="big">🌇🗼</div>
    <p>Bram painted his own tower, the evening the vault was sealed.
    The tower clock's hands are painted with unusual care:</p>
    <div class="clue">The short hand rests just past <b>seven</b>;
    the long hand points at the <b>24th minute</b>.</div>
    <p><i>Somewhere in this room, a clock is waiting to be told the time.</i></p>`,
  );
}

export function calendarPanel() {
  openPanel(
    "📅 December Calendar",
    `
    <div class="big">📅</div>
    <p>Every day is crossed out in Bram's neat hand — except the
    year at the bottom, circled three times in red ink:</p>
    <div class="clue">The year the tower fell, and the vault was built:
    <b>1893</b></div>
    <p><i>Four digits. Keypads love years.</i></p>`,
  );
}

export function booksPanel() {
  const volumes = [
    { colour: "#a63d40", symbol: "☾", label: "Moon" },
    { colour: "#2e7f86", symbol: "♜", label: "Rook" },
    { colour: "#c79a3d", symbol: "★", label: "Star" },
    { colour: "#5b4a8a", symbol: "⚓", label: "Anchor" },
    { colour: "#3f7a4e", symbol: "☀", label: "Sun" },
  ];
  const spines = volumes
    .map(
      (book, i) => `
      <div class="book"
           style="background:${book.colour};height:${118 + (i % 3) * 16}px">
        <span>${book.symbol}</span><small>${book.label}</small>
      </div>`,
    )
    .join("");
  openPanel(
    "📚 The Symbol Books",
    `
    <div class="book-row">${spines}</div>
    <p>Tucked between the spines, a rhyme in Bram's hand:</p>
    <div class="clue">“<b>Moon</b> first wakes, <b>star</b> between,
    <b>sun</b> last sleeps — that is the turning.”</div>`,
  );
}

export function notePanel() {
  openPanel(
    "📜 Bram’s Note",
    `
    <div class="clue">“If you are reading this, the clock chimed true.
    The brass key opens the padlock. The calendar remembers the
    keypad. The books remember the dial. Mind the bell. — E.B.”</div>`,
  );
}

export function clockPanel(state, onChange, onChime) {
  const render = () => {
    const { h, m } = state.clockSet;
    const shown = `${h}:${String(m).padStart(2, "0")}`;
    openPanel(
      "🕰 Set the Clock",
      `
      <p>The pendulum swings again. Turn the hands, then pull the chime lever.</p>
      <div class="clock-set">
        <button data-d="h-">−</button>
        <span class="digits">${shown}</span>
        <button data-d="h+">+</button>
      </div>
      <div class="clock-set">
        <button data-d="m-">−</button>
        <span>minutes</span>
        <button data-d="m+">+</button>
      </div>
      <button class="panel-btn" id="chime-btn">🔔 Pull the chime lever</button>`,
    );
    wireButtons("[data-d]", (button) => {
      onChange(button.dataset.d);
      render();
    });
    byId("chime-btn").addEventListener("click", onChime);
  };
  render();
}

export function keypadPanel(state, onKey) {
  const render = () => {
    const keys = "123456789C0⌫"
      .split("")
      .map((key) => `<button data-k="${key}">${key}</button>`)
      .join("");
    openPanel(
      "🔢 Vault Keypad",
      `
      <div id="code-display">${state.codeEntry.padEnd(4, "·")}</div>
      <div class="keypad-grid">${keys}</div>
      <p><i>Four digits. Bram's calendar might remember them.</i></p>`,
    );
    wireButtons("[data-k]", (button) => {
      if (onKey(button.dataset.k)) render();
    });
  };
  render();
}

export function dialPanel(state, onTurn) {
  const render = () => {
    const wheels = state.dials
      .map(
        (face, i) => `
        <button data-i="${i}" title="Turn wheel ${i + 1}">
          ${DIAL_FACES[face]}
        </button>`,
      )
      .join("");
    openPanel(
      "☾ Star Dial",
      `
      <p>Three brass wheels. Click a wheel to turn it.
      The bookshelf rhyme knows the order.</p>
      <div class="dial-row">${wheels}</div>
      <p><i>Moon wakes… star between… sun sleeps…</i></p>`,
    );
    wireButtons("[data-i]", (button) => {
      if (onTurn(Number(button.dataset.i))) render();
    });
  };
  render();
}
