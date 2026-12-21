// All sound is synthesised live: a music-box waltz underneath,
// plus ticks, clunks and chimes for the mechanisms. No audio files,
// so the room stays fully offline.

let audioCtx = null;
let masterGain = null;
let soundOn = true;
let waltzTimer = null;
let waltzStep = 0;

export function initAudio() {
  if (audioCtx) {
    audioCtx.resume();
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(audioCtx.destination);
    startWaltz();
  } catch {
    // A silent workshop is still a workshop.
  }
}

export function toggleSound() {
  soundOn = !soundOn;
  if (masterGain) masterGain.gain.value = soundOn ? 0.5 : 0;
  return soundOn;
}

function playTone(freq, options = {}) {
  if (!audioCtx || !soundOn) return;
  const {
    dur = 0.18,
    type = "sine",
    vol = 0.2,
    delay = 0,
    slide = 0,
  } = options;
  const startAt = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  if (slide) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(30, freq + slide),
      startAt + dur,
    );
  }
  gain.gain.setValueAtTime(vol, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.02);
}

function playNoise(options = {}) {
  if (!audioCtx || !soundOn) return;
  const { dur = 0.12, vol = 0.15, freq = 900, delay = 0 } = options;
  const length = Math.floor(audioCtx.sampleRate * dur);
  const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    samples[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const gain = audioCtx.createGain();
  gain.gain.value = vol;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  source.start(audioCtx.currentTime + delay);
}

// Bram's theme: a slow D-minor waltz, one note per beat, bass on 1.
const WALTZ_NOTES = [
  587, 0, 880, 698, 0, 880, 784, 0, 698, 659, 0, 587,
  523, 0, 784, 587, 0, 784, 440, 0, 659, 587, 0, 0,
];

function startWaltz() {
  if (waltzTimer) return;
  waltzTimer = setInterval(() => {
    if (!soundOn || !audioCtx) return;
    const note = WALTZ_NOTES[waltzStep % WALTZ_NOTES.length];
    waltzStep += 1;
    if (note) {
      playTone(note, { dur: 0.9, vol: 0.045 });
      playTone(note * 2, { dur: 0.4, vol: 0.012 });
    }
    if (waltzStep % 3 === 1) {
      playTone(147, { dur: 1.1, type: "triangle", vol: 0.05 });
    }
  }, 460);
}

export const sfx = {
  click() {
    playNoise({ dur: 0.05, vol: 0.12, freq: 2400 });
    playTone(1250, { dur: 0.06, type: "triangle", vol: 0.06 });
  },
  pickup() {
    playTone(880, { dur: 0.12, vol: 0.16 });
    playTone(1318, { dur: 0.22, vol: 0.16, delay: 0.09 });
  },
  unlock() {
    playNoise({ dur: 0.08, vol: 0.2, freq: 700 });
    playTone(392, { dur: 0.15, type: "square", vol: 0.05, delay: 0.05 });
    playTone(784, { dur: 0.3, vol: 0.18, delay: 0.14 });
    playTone(1175, { dur: 0.4, vol: 0.14, delay: 0.24 });
  },
  denied() {
    playTone(196, { dur: 0.22, type: "square", vol: 0.07 });
    playTone(185, { dur: 0.3, type: "square", vol: 0.07, delay: 0.16 });
  },
  beep() {
    playTone(1568, { dur: 0.09, vol: 0.14 });
  },
  dial() {
    playNoise({ dur: 0.06, vol: 0.18, freq: 1500 });
    playTone(523, { dur: 0.1, type: "triangle", vol: 0.1, delay: 0.03 });
  },
  creak() {
    playTone(140, { dur: 0.7, type: "sawtooth", vol: 0.05, slide: 90 });
  },
  chime() {
    [659, 784, 988, 1318].forEach((freq, i) =>
      playTone(freq, { dur: 1.2, vol: 0.16, delay: i * 0.28 }),
    );
  },
  bell() {
    playTone(98, { dur: 2.6, vol: 0.3 });
    playTone(147, { dur: 2.2, vol: 0.16 });
    playTone(196, { dur: 1.8, vol: 0.1 });
  },
  tick() {
    playNoise({ dur: 0.03, vol: 0.1, freq: 3200 });
  },
  fanfare() {
    [523, 659, 784, 1046, 784, 1046].forEach((freq, i) =>
      playTone(freq, {
        dur: 0.55,
        type: "triangle",
        vol: 0.18,
        delay: i * 0.17,
      }),
    );
  },
};
