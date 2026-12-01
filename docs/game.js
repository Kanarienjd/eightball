const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const W = canvas.width;
const H = canvas.height;
const WORLD_W = 5000;
const GROUND = 470;
const CEILING = 22;
const SAVE_KEY = "eight-ball-prototype-v2";
const CAMPAIGN_KEY = "eight-ball-campaign-progress-v1";
const CONTROL_LAYOUT_KEY = "eight-ball-control-layout-v4";
const MUSIC_ENABLED_KEY = "eight-ball-music-enabled";
const PLAYER_SHOT_SPEED = 780;
const PLAYER_SHOT_RANGE = 900;
const ENEMY_SHOT_SPEED = 340;
const ENEMY_SHOT_RANGE = 1500;
const MOBILE_WORLD_Y = -92;
const OPENING_ZOOM = 0.8;
const OPENING_DURATION = 900;
const HINT_RETRY_DELAY = 3200;
const DASH_ENEMY_RULES = {
  detectionRange: 900,
  triggerRange: 330,
  walkSpeed: 230,
  dashSpeed: 430,
  windup: 360,
  dashDuration: 900,
  cooldown: 1550,
  meleeCooldown: 760,
  meleeDamage: 12,
};
const SHOOTER_BURST_RULES = {
  triggerRange: 560,
  windup: 300,
  shots: 5,
  shotGap: 170,
  cooldown: 1850,
};
const BOSS_ENTRANCE = { x: 4850, y: 374, w: 88, h: GROUND - 374 };
const BOSS_ENTRY_MS = 640;
const GATE_SLIDE_MS = 430;
const BOSS_NOTE_TRAVEL = 1400;
const BOSS_HIT_WINDOW = 170;
const BOSS_BEAT_MS = 400;
const BOSS_STEP_MS = BOSS_BEAT_MS / 4;
const BOSS_COUNT_IN_BEATS = 3;
const BOSS_PHRASE_BEATS = 8;
const BOSS_TARGET_BEATS = 5;
const DIRECTOR_X = W - 200;
const DIRECTOR_FLOOR = 380;
const BOSS_HERO_X = 185;
const TAIL_ATTACK_DURATION = 190;

const ui = {
  start: document.getElementById("startScreen"),
  story: document.getElementById("storyScreen"),
  hud: document.getElementById("hud"),
  hint: document.getElementById("gameHint"),
  hintTitle: document.getElementById("gameHintTitle"),
  hintKeys: document.getElementById("gameHintKeys"),
  hpBar: document.getElementById("healthBar"),
  hpText: document.getElementById("healthText"),
  ammo: document.getElementById("ammoText"),
  checkpoint: document.getElementById("checkpointText"),
  pause: document.getElementById("pauseDialog"),
  musicEnabled: document.getElementById("musicEnabled"),
  defeat: document.getElementById("defeatDialog"),
  victory: document.getElementById("victoryDialog"),
};

const mobileLandscapeQuery = window.matchMedia?.("(hover: none) and (pointer: coarse) and (orientation: landscape)");
const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");

const keys = new Set();
const pressed = new Set();
const activeTouchCodes = new Set();
let controlsEditing = false;
let wasRunningBeforeControlEdit = false;
let draggedControl = null;
const defaultControlLayout = {
  left: { x: 12, y: 84, size: 82 },
  right: { x: 24, y: 84, size: 82 },
  attack: { x: 75, y: 79, size: 82 },
  jump: { x: 84, y: 68, size: 82 },
  crouch: { x: 92, y: 60, size: 50 },
  hat: { x: 92, y: 73, size: 50 },
  slam: { x: 90, y: 86, size: 50 },
  spit: { x: 83, y: 86, size: 50 },
};
const platforms = [
  { x: 0, y: GROUND, w: 1740, h: 70 },
  { x: 2570, y: GROUND, w: WORLD_W - 2570, h: 70 },
  { x: 760, y: 382, w: 210, h: 18 },
  { x: 1250, y: 285, w: 190, h: 18 },
  { x: 1740, y: 405, w: 110, h: 18 },
  { x: 1950, y: 405, w: 110, h: 18 },
  { x: 2160, y: 405, w: 110, h: 18 },
  { x: 2370, y: 405, w: 110, h: 18 },
  { x: 2730, y: 180, w: 180, h: 18 },
  { x: 3650, y: 430, w: 185, h: 18 },
];

const obstacles = [
  { x: 3580, y: 55, w: 42, h: GROUND - 55 },
];

const lowCeilings = [
  { x: 4420, y: CEILING, w: 330, h: 390 },
];

const enemyPlan = [
  { centerX: 727, spawnBottom: GROUND, kind: "rookie", hp: 2, passive: true, dropsHealth: true, behavior: "guard", arenaMin: 560, arenaMax: 900 },
  { centerX: 1057, spawnBottom: GROUND, kind: "sprinter", hp: 2, behavior: "dash", arenaMin: 0, arenaMax: 1740 },
  { centerX: 1345, spawnBottom: 285, kind: "rookie", hp: 2, passive: true, dropsHealth: true, behavior: "guard", arenaMin: 1250, arenaMax: 1440 },
  { centerX: 2822, spawnBottom: 180, kind: "high", hp: 2, ranged: true, behavior: "crouchShooter", activationX: 1680, deactivationX: 2920, arenaMin: 2730, arenaMax: 2910 },
  { centerX: 2987, spawnBottom: GROUND, kind: "shield", hp: 5, armored: true, behavior: "heavy", gatekeeper: true, activationX: 2700, deactivationX: 3300, arenaMin: 2780, arenaMax: 3240 },
  { centerX: 3722, spawnBottom: 430, kind: "high", hp: 2, ranged: true, dropsHealth: true, behavior: "turret", gatekeeper: true, arenaMin: 3650, arenaMax: 3835 },
  { centerX: 4127, spawnBottom: GROUND, kind: "sprinter", hp: 3, behavior: "dash", arenaMin: 2570, arenaMax: 4420 },
];

const instructions = [
  { action: "tail", from: 0, to: 890, title: "Удар хвостом", keys: ["J"] },
  { action: "doubleJump", from: 890, to: 1780, title: "Двойной прыжок", keys: ["↑", "↑"] },
  { action: "spit", from: 2080, to: 2740, title: "Выстрел", keys: ["L"] },
  { action: "slam", from: 2710, to: 3290, title: "Удар сверху", keys: ["↑", "·", "↓", "+", "J"], touchKeys: ["↑", "·", "↓J"], target: "heavy" },
  { action: "hat", from: 3290, to: 3622, title: "Бросок", keys: ["K"], target: "turret" },
  { action: "crawl", from: 4180, to: 4750, title: "Ползти", keys: ["↓", "+", "→"] },
];
const bossHint = { title: "В такт", keys: ["J"] };

const state = {
  running: false,
  lastTime: 0,
  cameraX: 0,
  openingAt: null,
  hintPractice: new Map(),
  hintShown: null,
  hintSince: 0,
  hintKeycaps: null,
  message: "",
  messageUntil: 0,
  particles: [],
  attacks: [],
  projectiles: [],
  enemyProjectiles: [],
  enemyAreas: [],
  pickups: [],
  enemies: [],
  hat: null,
  doorOpen: false,
  doorSlide: null,
  bossEntry: null,
  respawnUntil: 0,
  mode: "level",
  boss: null,
  runCheckpoint: { checkpoint: "start", x: 120 },
  save: readSave(),
  campaign: readCampaignProgress(),
};

let audioContext = null;
const SCORE_STEP = 15 / 140;
const SCORE_LOOKAHEAD = 0.13;
const SCORE_GAIN = 0.49;
const PAUSE_SCORE_GAIN = 0.13;
const RIFF_ROOT = 40;
// Sixteenth-note offsets above the low E, with null for a rest.
const LEVEL_RIFFS = [
  [0, 0, null, 0, 3, null, 0, 0, 6, null, 5, 0, null, 0, 3, null],
  [0, null, 0, 0, 1, 1, null, 0, 5, null, 3, 3, 0, null, 7, null],
  [0, 0, null, 0, 3, 0, 0, null, -2, 0, 5, null, 3, 0, 0, null],
  [1, 1, null, 1, 3, null, 0, 0, 10, 10, null, 7, 6, 5, 3, null],
  [0, 0, 0, null, 6, null, 0, 0, 7, 0, null, 5, 3, null, 0, 0],
  [0, null, 0, 0, 3, null, 5, 0, 1, 1, 0, null, 8, 7, 6, null],
  [0, 0, null, 0, -2, 0, 3, null, 5, 0, null, 0, 6, 6, 5, null],
  [1, null, 1, 1, 3, null, 0, 0, 10, null, 7, 7, 6, 5, 3, null],
];
const LEVEL_FORMS = [
  ["intro", "intro", "tease", "intro"],
  ["riff", "riff", "answer", "riff", "answer", "break", "riff", "answer"],
  ["break", "break", "solo", "solo", "solo", "solo", "reprise", "reprise", "answer", "riff"],
  ["reprise", "answer", "riff", "break", "solo", "solo", "solo", "solo", "reprise", "answer", "riff", "reprise"],
];
const RIFF_DRUMS = {
  intro: [[0, 8], [4, 12], [2, 6, 10, 14]],
  riff: [[0, 3, 6, 8, 11, 14], [4, 12], [2, 6, 10, 14, 15]],
  answer: [[0, 3, 7, 8, 10], [4, 12], [0, 2, 6, 8, 10, 14]],
  break: [[0, 11], [8], [6, 14]],
  solo: [[0, 6, 8, 11], [4, 12], [2, 6, 10, 14]],
  reprise: [[0, 3, 6, 8, 10, 11, 14], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14, 15]],
};
const COUNTER_RIFFS = [
  [[2, 7], [6, 10], [9, 12], [13, 7]],
  [[2, 12], [5, 15], [8, 10], [14, 5]],
  [[2, 5], [6, 7], [10, 10], [13, 12]],
  [[2, 10], [6, 7], [9, 3], [14, 1]],
];
// Each solo note specifies its step, MIDI pitch, length, and optional bend.
const SOLO_LINES = [
  [[1, 76, 2], [4, 79, 2], [6, 81, 1], [7, 83, 4, 1], [12, 86, 2], [14, 83, 2]],
  [[0, 84, 5, 0.6], [6, 83, 2], [8, 79, 2], [10, 76, 2], [13, 79, 2], [15, 81, 1]],
  [[0, 81, 2], [2, 78, 2], [5, 74, 2], [7, 78, 1], [8, 81, 3], [12, 86, 2], [14, 88, 2]],
  [[0, 87, 3], [4, 83, 2], [6, 78, 2], [9, 81, 1], [10, 78, 1], [11, 75, 1], [12, 76, 4, 0.5]],
  [[0, 88, 4, 0.7], [5, 86, 1], [6, 83, 1], [7, 81, 1], [8, 79, 3], [12, 83, 2], [14, 86, 2]],
  [[0, 84, 3], [4, 88, 3], [8, 91, 4, 0.8], [13, 88, 1], [14, 84, 2]],
  [[1, 86, 2], [4, 81, 2], [6, 78, 2], [8, 81, 1], [9, 86, 1], [10, 90, 2], [13, 88, 3]],
  [[0, 87, 2], [3, 83, 3], [7, 78, 1], [8, 81, 1], [9, 83, 1], [10, 87, 1], [12, 88, 4, 0.8]],
];
const SOLO_ROOTS = [40, 36, 38, 47];
// Each phrase pairs a bass root and chord third with its hit-gated lead line.
const BOSS_HARMONY = [
  [40, 3, [76, 79, 83, 86, 88]],
  [36, 4, [79, 81, 76, 84, 83]],
  [38, 4, [78, 81, 86, 88, 90]],
  [47, 4, [78, 81, 83, 87, 88]],
];
const soundtrack = {
  bus: null,
  guitar: null,
  counterGuitar: null,
  leadGuitar: null,
  hatFilter: null,
  driveCurve: null,
  gainTarget: 0,
  mode: null,
  noiseBuffer: null,
  enabled: true,
  landedHit: false,
  furthestX: 0,
  step: 0,
  pauseStep: 0,
  stage: 0,
  formBar: -1,
  nextStepAt: 0,
  lastBossBackingStep: -1,
  lastBossLead: -1,
};

function ensureAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioContext = new AudioContextClass();
  }
  if (audioContext?.state === "suspended" || audioContext?.state === "interrupted") {
    audioContext.resume().catch(() => {});
  }
}

function tone(frequency, duration, options = {}) {
  if (!audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = options.at ?? audioContext.currentTime + (options.delay || 0);
  oscillator.type = options.type || "square";
  oscillator.frequency.setValueAtTime(frequency, start);
  if (options.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(options.endFrequency, start + duration);
  }
  const volume = options.volume ?? 0.035;
  if (options.output) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + (options.attack ?? 0.006));
    if (!options.endFrequency) {
      gain.gain.exponentialRampToValueAtTime(volume * 0.62, start + duration * 0.55);
    }
  } else {
    gain.gain.setValueAtTime(volume, start);
  }
  if (options.bend) {
    oscillator.frequency.setValueAtTime(frequency, start + duration * 0.3);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 2 ** (options.bend / 12), start + duration * 0.8);
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(options.output || audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function noise(duration, volume = 0.035) {
  if (!audioContext) return;
  const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  source.buffer = buffer;
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  source.connect(gain);
  gain.connect(audioContext.destination);
  source.start();
}

function playSound(name) {
  ensureAudio();
  if (name === "jump") tone(210, 0.11, { endFrequency: 440, volume: 0.04 });
  if (name === "doubleJump") {
    tone(300, 0.1, { endFrequency: 650, volume: 0.04 });
    tone(520, 0.08, { delay: 0.07, volume: 0.025 });
  }
  if (name === "tail") {
    tone(153, 0.12, { endFrequency: 57, type: "triangle", volume: 0.047 });
    noise(0.062, 0.022);
  }
  if (name === "spit") tone(680, 0.12, { endFrequency: 240, volume: 0.035 });
  if (name === "hat") {
    tone(320, 0.18, { endFrequency: 760, volume: 0.025 });
    tone(760, 0.16, { delay: 0.12, endFrequency: 360, volume: 0.02 });
  }
  if (name === "slam") {
    tone(110, 0.2, { endFrequency: 42, type: "sawtooth", volume: 0.05 });
    noise(0.13, 0.045);
  }
  if (name === "enemyHit") tone(125, 0.07, { endFrequency: 80, volume: 0.025 });
  if (name === "enemyDown") {
    tone(220, 0.12, { endFrequency: 90, volume: 0.04 });
    noise(0.08, 0.025);
  }
  if (name === "hurt") {
    tone(95, 0.18, { endFrequency: 48, type: "sawtooth", volume: 0.05 });
    noise(0.08, 0.02);
  }
  if (name === "bossMiss") {
    tone(196, 0.13, { endFrequency: 65, type: "square", volume: 0.042 });
    tone(147, 0.19, { delay: 0.045, endFrequency: 53, type: "triangle", volume: 0.055 });
    noise(0.06, 0.026);
  }
  if (name === "gate") {
    tone(116, 0.29, { endFrequency: 43, type: "triangle", volume: 0.06 });
    noise(0.16, 0.023);
  }
  if (name === "pickup") {
    tone(520, 0.08, { volume: 0.035 });
    tone(780, 0.12, { delay: 0.07, volume: 0.035 });
  }
  if (name === "checkpoint") {
    tone(330, 0.1, { volume: 0.03 });
    tone(495, 0.1, { delay: 0.1, volume: 0.03 });
    tone(660, 0.16, { delay: 0.2, volume: 0.035 });
  }
  if (name === "enemyShot") tone(260, 0.13, { endFrequency: 120, type: "sawtooth", volume: 0.028 });
}

function stopSoundtrack() {
  if (!soundtrack.bus) return;
  const bus = soundtrack.bus;
  bus.gain.setTargetAtTime(0, audioContext.currentTime, 0.008);
  setTimeout(() => bus.disconnect(), 65);
  soundtrack.bus = null;
  soundtrack.guitar = null;
  soundtrack.counterGuitar = null;
  soundtrack.leadGuitar = null;
  soundtrack.hatFilter = null;
  soundtrack.lastBossBackingStep = -1;
  soundtrack.lastBossLead = -1;
}

function resetSoundtrack() {
  stopSoundtrack();
  soundtrack.landedHit = false;
  soundtrack.furthestX = 0;
  soundtrack.step = 0;
  soundtrack.pauseStep = 0;
  soundtrack.stage = 0;
  soundtrack.formBar = -1;
}

function midiFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function musicNote(midi, at, duration, volume, type = "triangle", output = soundtrack.bus) {
  tone(midiFrequency(midi), duration, { at, volume, type, output });
}

function guitarAmp(at, cutoff, volume, pan) {
  if (!soundtrack.driveCurve) {
    soundtrack.driveCurve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(8 * (i / 1024 - 1)));
  }
  const drive = audioContext.createWaveShaper();
  drive.curve = soundtrack.driveCurve;
  drive.oversample = "2x";
  const cabinet = audioContext.createBiquadFilter();
  cabinet.type = "lowpass";
  cabinet.frequency.setValueAtTime(cutoff, at);
  cabinet.Q.setValueAtTime(0.65, at);
  const guitarLevel = audioContext.createGain();
  guitarLevel.gain.setValueAtTime(volume, at);
  drive.connect(cabinet);
  cabinet.connect(guitarLevel);
  const panner = audioContext.createStereoPanner?.();
  if (panner) {
    panner.pan.setValueAtTime(pan, at);
    guitarLevel.connect(panner);
    panner.connect(soundtrack.bus);
  } else {
    guitarLevel.connect(soundtrack.bus);
  }
  return drive;
}

function connectRiffInstruments(at) {
  soundtrack.guitar = guitarAmp(at, 2080, 0.23, -0.28);
  soundtrack.counterGuitar = guitarAmp(at, 2650, 0.16, 0.36);
  soundtrack.leadGuitar = guitarAmp(at, 3300, 0.23, 0);

  const hatFilter = audioContext.createBiquadFilter();
  hatFilter.type = "highpass";
  hatFilter.frequency.setValueAtTime(6100, at);
  hatFilter.connect(soundtrack.bus);
  soundtrack.hatFilter = hatFilter;
}

function guitarChord(midi, at, duration, accent = false) {
  musicNote(midi, at, duration, accent ? 0.145 : 0.105, "sawtooth", soundtrack.guitar);
  musicNote(midi + 7.04, at, duration, accent ? 0.092 : 0.061, "sawtooth", soundtrack.guitar);
  if (accent) musicNote(midi + 12.06, at, duration * 0.84, 0.052, "square", soundtrack.guitar);
}

function musicKick(at, volume) {
  tone(156, 0.15, { at, endFrequency: 43, type: "triangle", volume, output: soundtrack.bus });
}

function musicNoise(at, duration, volume, output = soundtrack.bus) {
  if (!soundtrack.noiseBuffer) {
    const length = Math.ceil(audioContext.sampleRate * 0.18);
    soundtrack.noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = soundtrack.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();
  source.buffer = soundtrack.noiseBuffer;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  source.connect(gain);
  gain.connect(output);
  source.start(at, 0, duration);
}

function musicSnare(at, volume) {
  musicNoise(at, 0.10, volume);
  tone(218, 0.09, { at, endFrequency: 145, type: "triangle", volume: volume * 0.42, output: soundtrack.bus });
}

function levelMusicStage() {
  const x = soundtrack.furthestX;
  if (x >= 3500) return 3;
  if (x >= 1740) return 2;
  return Number(soundtrack.landedHit || x >= 1030);
}

function advanceLevelForm() {
  const { stage, formBar } = soundtrack;
  const form = LEVEL_FORMS[stage];
  const wanted = levelMusicStage();
  const finishingSolo = stage === 2 && formBar >= 0 && formBar < form.lastIndexOf("solo");
  if (wanted > stage && !finishingSolo) {
    // Even a fast player gets the first solo before the reprise.
    soundtrack.stage = stage < 2 ? Math.min(wanted, 2) : wanted;
    soundtrack.formBar = 0;
  } else {
    soundtrack.formBar = (formBar + 1) % form.length;
  }
}

function playMusicPad(root, at, duration) {
  for (const [interval, volume, type] of [[12, 0.063, "sine"], [19, 0.038, "triangle"], [24, 0.022, "sine"]]) {
    tone(midiFrequency(root + interval), duration, { at, volume, type, attack: 0.14, output: soundtrack.bus });
  }
}

function playSoloLine(line, tick, at) {
  const note = SOLO_LINES[line].find(([when]) => when === tick);
  if (!note) return;
  const [, midi, count, bend] = note;
  const duration = SCORE_STEP * count * 0.94;
  tone(midiFrequency(midi), duration, {
    at, volume: count > 2 ? 0.119 : 0.104, type: "sawtooth", bend, output: soundtrack.leadGuitar,
  });
  musicNote(midi - 12, at, duration * 0.77, 0.029, "triangle", soundtrack.leadGuitar);
  if (count >= 2) {
    musicNote(midi, at + SCORE_STEP * 3, duration * 0.72, 0.023, "triangle", soundtrack.counterGuitar);
  }
}

function playLevelMusicStep(at) {
  const step = soundtrack.step;
  const tick = step % 16;
  const bar = Math.floor(step / 16);
  if (tick === 0) advanceLevelForm();
  const { stage, formBar } = soundtrack;
  const form = LEVEL_FORMS[stage];
  const section = form[formBar];
  const [kick, snare, hats] = RIFF_DRUMS[section === "tease" ? "intro" : section];

  if (kick.includes(tick)) musicKick(at, section === "break" ? 0.071 : stage ? 0.11 : 0.08);
  if (snare.includes(tick)) musicSnare(at, stage ? 0.084 : 0.051);
  if (hats.includes(tick)) musicNoise(at, 0.032, tick % 4 === 2 ? 0.059 : 0.04, soundtrack.hatFilter);
  if (tick === 15 && form[(formBar + 1) % form.length] !== section) {
    musicNoise(at, 0.155, 0.033, soundtrack.hatFilter);
    if (section !== "break") musicSnare(at, 0.047);
  }

  if (section === "intro" || section === "tease") {
    if (tick === 0 || tick === 8) musicNote(RIFF_ROOT - 12, at, SCORE_STEP * 2.4, 0.078);
    if (section === "tease" && tick === 0) playMusicPad(RIFF_ROOT, at, SCORE_STEP * 12);
    if (section === "tease" && tick === 12) {
      musicNote(RIFF_ROOT + 19, at, SCORE_STEP * 3, 0.05, "triangle", soundtrack.counterGuitar);
    }
    return;
  }

  if (section === "break") {
    const root = formBar % 2 ? RIFF_ROOT - 2 : RIFF_ROOT;
    if (tick === 0) {
      playMusicPad(root, at, SCORE_STEP * 15);
      guitarChord(root, at, SCORE_STEP * 4.1);
    }
    if (tick === 0 || tick === 11) musicNote(root - 12, at, SCORE_STEP * 2.8, 0.097);
    if (tick === 14) musicNote(root + 19, at, SCORE_STEP * 1.7, 0.051, "triangle", soundtrack.counterGuitar);
    return;
  }

  if (section === "solo") {
    const line = formBar - form.indexOf("solo");
    const root = SOLO_ROOTS[line];
    if (tick === 0) playMusicPad(root, at, SCORE_STEP * 13);
    if (tick === 0 || tick === 8) guitarChord(root, at, SCORE_STEP * 2.4);
    if (tick % 2 === 0) musicNote(root - 12 + (tick === 6 || tick === 14 ? 7 : 0), at, SCORE_STEP * 1.7, 0.071);
    playSoloLine(line + (stage === 3 ? 4 : 0), tick, at);
    return;
  }

  const interval = LEVEL_RIFFS[bar % LEVEL_RIFFS.length][tick];
  const isReprise = section === "reprise";
  if (interval !== null) {
    const accent = tick === 0 || tick === 8 || (isReprise && (tick === 4 || tick === 12));
    guitarChord(RIFF_ROOT + interval, at, SCORE_STEP * (accent ? 1.45 : 0.76), accent);
  }
  if (tick % 2 === 0 || tick === 15) {
    const root = RIFF_ROOT - 12 + (interval ?? (tick === 6 || tick === 14 ? 7 : 0));
    musicNote(root, at, SCORE_STEP * 1.15, tick % 4 === 0 ? 0.093 : 0.069);
  }
  if (section === "answer" || isReprise) {
    const counter = COUNTER_RIFFS[formBar % COUNTER_RIFFS.length].find(([when]) => when === tick);
    if (counter) {
      const note = RIFF_ROOT + 12 + counter[1];
      musicNote(note, at, SCORE_STEP * 1.9, 0.083, "sawtooth", soundtrack.counterGuitar);
      if (isReprise) musicNote(note + 7, at, SCORE_STEP * 1.35, 0.036, "triangle", soundtrack.counterGuitar);
    }
    if (isReprise && tick === 0) playMusicPad(RIFF_ROOT + (formBar % 2 ? -2 : 0), at, SCORE_STEP * 12);
  }
}

function playBossBackingStep(index, at) {
  const phraseStep = index - BOSS_COUNT_IN_BEATS * 4;
  const phraseLength = BOSS_PHRASE_BEATS * 4;
  const phrase = Math.max(0, Math.floor(phraseStep / phraseLength));
  const offset = phraseStep < 0 ? index : phraseStep % phraseLength;
  const tick = offset % 16;
  const [root, third] = BOSS_HARMONY[phrase % BOSS_HARMONY.length];
  const cue = phraseStep >= 0 && offset % 4 === 0 && offset / 4 < BOSS_TARGET_BEATS;

  if ([0, 7, 8, 11].includes(tick)) musicKick(at, tick === 0 ? 0.113 : 0.083);
  if (tick === 4 || tick === 12) musicSnare(at, 0.073);
  if (tick % 2 === 0 || tick === 15) musicNoise(at, 0.037, 0.044, soundtrack.hatFilter);
  if (tick % 2 === 0) musicNote(root - 12 + (tick === 6 || tick === 14 ? 7 : 0), at, 0.17, 0.084);
  if ([0, 3, 8, 10, 14].includes(tick)) guitarChord(root, at, tick === 0 ? 0.24 : 0.079, tick === 0);
  if (tick === 0) {
    playMusicPad(root, at, 1.48);
    tone(midiFrequency(root + 12 + third), 1.48, {
      at, type: "sine", volume: 0.034, attack: 0.14, output: soundtrack.bus,
    });
  }
  if (cue) musicNote(root + 12, at, 0.065, 0.051, "triangle");
}

function playBossMusic(now, audioNow) {
  const boss = state.boss;
  const elapsed = now - boss.startedAt;
  const firstStep = Math.max(0, soundtrack.lastBossBackingStep + 1, Math.ceil((elapsed - 35) / BOSS_STEP_MS));
  const lastStep = Math.floor((elapsed + SCORE_LOOKAHEAD * 1000) / BOSS_STEP_MS);
  for (let index = firstStep; index <= lastStep; index += 1) {
    const delay = (index * BOSS_STEP_MS - elapsed) / 1000;
    playBossBackingStep(index, audioNow + Math.max(0.005, delay));
    soundtrack.lastBossBackingStep = index;
  }

  for (const note of boss.notes) {
    if (!note.hit || note.beatIndex <= soundtrack.lastBossLead) continue;
    const delay = (note.leadAt - now) / 1000;
    if (delay > SCORE_LOOKAHEAD) break;
    if (delay < -0.035) continue;
    soundtrack.lastBossLead = note.beatIndex;
    const at = audioNow + Math.max(0.005, delay);
    const phrase = Math.floor(note.beatIndex / BOSS_PHRASE_BEATS);
    const step = note.beatIndex % BOSS_PHRASE_BEATS;
    const line = BOSS_HARMONY[phrase % BOSS_HARMONY.length][2];
    const midi = line[step];
    tone(midiFrequency(midi), 0.19, {
      at, type: "sawtooth", volume: 0.118, bend: note.perfect ? 0.7 : 0, output: soundtrack.leadGuitar,
    });
    musicNote(midi - 12, at, 0.16, 0.063, "triangle", soundtrack.counterGuitar);
    if (note.perfect) {
      musicNote(line[Math.min(step + 1, line.length - 1)], at + BOSS_STEP_MS / 1000,
        0.14, 0.065, "sawtooth", soundtrack.leadGuitar);
    }
  }
}

function playPauseMusicStep(at) {
  const tick = soundtrack.pauseStep++ % 16;
  if (tick === 0 || tick === 8) musicKick(at, 0.084);
  if (tick === 4 || tick === 12) musicSnare(at, 0.054);
  if (tick === 0 || tick === 3 || tick === 8 || tick === 11) {
    guitarChord(RIFF_ROOT + (tick === 11 ? 3 : 0), at, 0.14, tick === 0);
  }
}

function updateSoundtrack(now) {
  if (state.running && state.mode === "level") {
    soundtrack.furthestX = Math.max(soundtrack.furthestX, player.x);
  }
  const paused = !state.running && (ui.pause.open || (controlsEditing && wasRunningBeforeControlEdit));
  const bossEnding = state.mode === "boss" && state.boss?.defeated && now < state.boss.musicEndsAt;
  if (!soundtrack.enabled || (!state.running && !paused && !bossEnding) || document.hidden || audioContext?.state !== "running") {
    stopSoundtrack();
    return;
  }
  const audioNow = audioContext.currentTime;
  const mode = state.mode === "boss" && paused ? "boss-pause" : state.mode;
  const gain = paused ? PAUSE_SCORE_GAIN : SCORE_GAIN;
  if (!soundtrack.bus || soundtrack.mode !== mode) {
    stopSoundtrack();
    soundtrack.bus = audioContext.createGain();
    soundtrack.bus.gain.setValueAtTime(gain, audioNow);
    soundtrack.bus.connect(audioContext.destination);
    soundtrack.gainTarget = gain;
    soundtrack.mode = mode;
    soundtrack.nextStepAt = audioNow + 0.035;
    connectRiffInstruments(audioNow);
    if (mode === "boss-pause") soundtrack.pauseStep = 0;
    if (mode === "boss") {
      for (const note of state.boss.notes) {
        if (note.hit && note.leadAt < now) soundtrack.lastBossLead = note.beatIndex;
      }
    }
  } else if (soundtrack.gainTarget !== gain) {
    soundtrack.gainTarget = gain;
    soundtrack.bus.gain.setTargetAtTime(gain, audioNow, 0.05);
  }
  if (mode === "boss") {
    playBossMusic(now, audioNow);
    return;
  }
  if (soundtrack.nextStepAt < audioNow - 0.035) soundtrack.nextStepAt = audioNow + 0.025;
  while (soundtrack.nextStepAt <= audioNow + SCORE_LOOKAHEAD) {
    if (mode === "boss-pause") {
      playPauseMusicStep(soundtrack.nextStepAt);
    } else {
      playLevelMusicStep(soundtrack.nextStepAt);
      soundtrack.step += 1;
    }
    soundtrack.nextStepAt += SCORE_STEP;
  }
}

function initializeMusicSetting() {
  try {
    soundtrack.enabled = localStorage.getItem(MUSIC_ENABLED_KEY) !== "off";
  } catch {
    // Audio still works when storage is disabled.
  }
  ui.musicEnabled.checked = soundtrack.enabled;
  ui.musicEnabled.addEventListener("change", () => {
    soundtrack.enabled = ui.musicEnabled.checked;
    if (!soundtrack.enabled) stopSoundtrack();
    try {
      localStorage.setItem(MUSIC_ENABLED_KEY, soundtrack.enabled ? "on" : "off");
    } catch {
      // The preference remains active for this session.
    }
  });
}

function readSave() {
  try {
    return {
      checkpoint: "start",
      x: 120,
      ...JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"),
    };
  } catch {
    return { checkpoint: "start", x: 120 };
  }
}

function writeSave(save) {
  state.save = save;
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

function clearSave() {
  state.save = { checkpoint: "start", x: 120 };
  localStorage.removeItem(SAVE_KEY);
}

function readCampaignProgress() {
  try {
    return {
      started: false,
      prologueCompleted: false,
      ...JSON.parse(localStorage.getItem(CAMPAIGN_KEY) || "{}"),
    };
  } catch {
    return { started: false, prologueCompleted: false };
  }
}

function writeCampaignProgress(progress) {
  state.campaign = progress;
  localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(progress));
}

function completePrologue() {
  writeCampaignProgress({
    ...state.campaign,
    prologueCompleted: true,
  });
}

function showStartScreen() {
  state.running = false;
  state.openingAt = null;
  resetWorld(false);
  ui.hud.hidden = true;
  ui.story.classList.add("is-hidden");
  ui.start.classList.remove("is-launching");
  ui.start.classList.remove("is-hidden");
}

function startNewGame() {
  if (state.openingAt !== null) return;
  writeCampaignProgress({
    started: true,
    prologueCompleted: false,
  });
  startPrologue(!ui.start.classList.contains("is-hidden") && !reducedMotionQuery?.matches);
}

function startCampaignPrologue() {
  writeCampaignProgress({
    ...state.campaign,
    started: true,
  });
  startPrologue();
}

function startPrologue(animate = false) {
  ensureAudio();
  ui.story.classList.add("is-hidden");
  resetWorld(false);
  if (animate) {
    state.running = false;
    state.openingAt = performance.now();
    ui.start.classList.add("is-launching");
  } else {
    finishPrologueStart(performance.now());
  }
}

function finishPrologueStart(now) {
  state.openingAt = null;
  ui.start.classList.add("is-hidden");
  ui.start.classList.remove("is-launching");
  ui.hud.hidden = false;
  state.running = true;
  state.lastTime = now;
}

function controlId(button) {
  if (button.dataset.action === "slam") return "slam";
  if (button.dataset.code === "ArrowLeft") return "left";
  if (button.dataset.code === "ArrowRight") return "right";
  if (button.dataset.code === "ArrowUp") return "jump";
  if (button.dataset.code === "ArrowDown") return "crouch";
  if (button.dataset.code === "KeyJ") return "attack";
  if (button.dataset.code === "KeyL") return "spit";
  if (button.dataset.code === "KeyK") return "hat";
  return "";
}

function readControlLayout() {
  try {
    return {
      ...defaultControlLayout,
      ...JSON.parse(localStorage.getItem(CONTROL_LAYOUT_KEY) || "{}"),
    };
  } catch {
    return { ...defaultControlLayout };
  }
}

function writeControlLayout(layout) {
  localStorage.setItem(CONTROL_LAYOUT_KEY, JSON.stringify(layout));
}

function applyControlLayout(layout = readControlLayout()) {
  document.querySelectorAll(".touch-button").forEach((button) => {
    const id = controlId(button);
    const position = layout[id];
    if (!position) return;
    button.style.setProperty("--control-x", String(position.x));
    button.style.setProperty("--control-y", String(position.y));
    button.style.setProperty("--control-size", String(position.size));
  });
}

function controlLayoutFromDom() {
  const layout = {};
  document.querySelectorAll(".touch-button").forEach((button) => {
    const id = controlId(button);
    if (!id) return;
    layout[id] = {
      x: Number(button.style.getPropertyValue("--control-x")) || defaultControlLayout[id].x,
      y: Number(button.style.getPropertyValue("--control-y")) || defaultControlLayout[id].y,
      size: defaultControlLayout[id].size,
    };
  });
  return layout;
}

function setControlPosition(button, clientX, clientY) {
  const size = Number(button.style.getPropertyValue("--control-size")) || 54;
  const minX = (size / 2 / window.innerWidth) * 100;
  const maxX = 100 - minX;
  const minY = (size / 2 / window.innerHeight) * 100;
  const maxY = 100 - minY;
  const x = clamp((clientX / window.innerWidth) * 100, minX, maxX);
  const y = clamp((clientY / window.innerHeight) * 100, minY, maxY);
  button.style.setProperty("--control-x", x.toFixed(2));
  button.style.setProperty("--control-y", y.toFixed(2));
}

function startControlEdit() {
  if (controlsEditing) return;
  wasRunningBeforeControlEdit = state.running;
  state.running = false;
  clearInputState();
  state.lastTime = performance.now();
  syncBossTimeline(state.lastTime);
  controlsEditing = true;
  updateSoundtrack(state.lastTime);
  document.body.classList.add("is-control-editing");
  document.getElementById("controlEditor").hidden = false;
  applyControlLayout();
}

function finishControlEdit() {
  controlsEditing = false;
  draggedControl = null;
  document.body.classList.remove("is-control-editing");
  document.getElementById("controlEditor").hidden = true;
  writeControlLayout(controlLayoutFromDom());
  clearInputState();
  stabilizeActors();
  state.running = wasRunningBeforeControlEdit;
  state.lastTime = performance.now();
  syncBossTimeline(state.lastTime);
  updateSoundtrack(state.lastTime);
  state.respawnUntil = performance.now() + 120;
}

function resetControlLayout() {
  localStorage.removeItem(CONTROL_LAYOUT_KEY);
  applyControlLayout(defaultControlLayout);
}

function resetEnemyCombatState(enemy, now) {
  enemy.nextAttack = now;
  enemy.pendingShotAt = 0;
  enemy.pendingMeleeAt = 0;
  enemy.pendingAreaAt = 0;
  enemy.burstShotsLeft = 0;
  enemy.burstNextShotAt = 0;
  enemy.dashUntil = 0;
  enemy.dashDirection = enemy.facing;
  enemy.warningUntil = 0;
  enemy.attackUntil = 0;
}

function supportedPlatformAt(x, width, preferredY = Infinity) {
  const centerX = x + width / 2;
  const candidates = platforms.filter(
    (platform) => centerX >= platform.x && centerX <= platform.x + platform.w
  );
  if (Number.isFinite(preferredY)) {
    const exact = candidates.find((platform) => Math.abs(platform.y - preferredY) <= 4);
    if (exact) return exact;
  }
  return candidates
    .filter((platform) => platform.y >= preferredY - 4)
    .sort((a, b) => a.y - b.y)[0] || candidates.sort((a, b) => a.y - b.y)[0];
}

function supportPlatform(body, tolerance = 4) {
  const bottom = body.y + body.h;
  return platforms.find(
    (platform) =>
      body.x + body.w > platform.x &&
      body.x < platform.x + platform.w &&
      bottom >= platform.y - tolerance &&
      bottom <= platform.y + tolerance
  );
}

function placeOnPlatform(body, preferredY = GROUND) {
  const platform = supportedPlatformAt(body.x, body.w, preferredY);
  body.y = (platform?.y || GROUND) - body.h;
  body.vy = 0;
  body.grounded = true;
}

function stabilizeActors() {
  placeOnPlatform(player, GROUND);
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    placeOnPlatform(enemy, enemy.spawnBottom);
  }
}

function createEnemy(plan) {
  const { w, h } = ENEMY_SPRITES[plan.kind];
  const enemy = {
    ...plan,
    x: plan.centerX - w / 2,
    w,
    h,
    maxHp: plan.hp,
    vx: 0,
    vy: 0,
    facing: plan.behavior === "dash" ? -1 : 1,
    dashDirection: -1,
    grounded: true,
    alive: true,
    nextAttack: 0,
    pendingShotAt: 0,
    pendingMeleeAt: 0,
    pendingAreaAt: 0,
    burstShotsLeft: 0,
    burstNextShotAt: 0,
    dashUntil: 0,
    warningUntil: 0,
    attackUntil: 0,
    hitUntil: 0,
    hatHitUntil: 0,
    stompUntil: 0,
  };
  placeOnPlatform(enemy, enemy.spawnBottom);
  return enemy;
}

function clearInputState() {
  keys.clear();
  pressed.clear();
  activeTouchCodes.clear();
  document.querySelectorAll(".touch-button.is-pressed").forEach((button) => {
    button.classList.remove("is-pressed");
  });
}

function resetWorld(useCheckpoint = true) {
  clearInputState();
  resetSoundtrack();
  const now = performance.now();
  state.hintPractice.clear();
  state.hintShown = null;
  state.hintSince = 0;
  state.message = "";
  state.messageUntil = 0;
  ui.hint.hidden = true;
  const save = useCheckpoint
    ? state.runCheckpoint
    : { checkpoint: "start", x: 120 };
  if (!useCheckpoint) {
    state.runCheckpoint = save;
    clearSave();
  }
  state.save = save;
  player.h = player.standingH;
  player.x = save.checkpoint === "boss" ? save.x : 120;
  player.vx = 0;
  player.hp = 100;
  player.ammo = 3;
  player.facing = 1;
  player.slam = false;
  player.crouching = false;
  player.jumpsUsed = 0;
  player.dropThroughUntil = 0;
  player.lastDownAt = -1000;
  player.invulnerableUntil = 0;
  player.lockedUntil = 0;
  player.spitUntil = 0;
  player.throwUntil = 0;
  placeOnPlatform(player, GROUND);
  state.respawnUntil = now + 120;
  state.save = save;
  state.cameraX = Math.max(0, player.x - W * 0.35);
  state.enemies = enemyPlan.map(createEnemy);
  state.attacks = [];
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.enemyAreas = [];
  state.pickups = [];
  state.particles = [];
  state.hat = null;
  state.doorOpen = false;
  state.doorSlide = null;
  state.bossEntry = null;
  state.mode = "level";
  state.boss = null;
  state.lastTime = now;
  updateHud();
  if (useCheckpoint && save.checkpoint === "boss") {
    startBossBattle(now);
  }
}

function updateHud() {
  ui.hpBar.style.width = `${player.hp}%`;
  ui.hpText.textContent = String(player.hp);
  ui.ammo.textContent = `Плевки: ${player.ammo}`;
  ui.checkpoint.textContent =
    state.save.checkpoint === "boss" ? "Пролог: чекпоинт перед боссом" : "Пролог: окраина города";
}

function pressInput(code, repeat = false) {
  if (!keys.has(code)) pressed.add(code);
  keys.add(code);

  if (code === "Escape" && !repeat) {
    if (ui.pause.open) resumeGame();
    else if (state.running && !ui.defeat.open) pauseGame();
    return;
  }
  if (state.bossEntry) return;

  if ((code === "KeyS" || code === "ArrowDown") && state.running) {
    if (repeat) return;
    const now = performance.now();
    if (now - player.lastDownAt <= 280 && player.grounded && player.y + player.h < GROUND - 2) {
      player.dropThroughUntil = now + 260;
      player.y += 8;
      player.grounded = false;
      player.vy = 120;
    }
    player.lastDownAt = now;
  }
  if (repeat) return;
  if (state.mode === "boss" && state.running) {
    if (code === "KeyJ") bossHit();
    return;
  }
  if (!state.running) return;
  if (code === "KeyJ") {
    if (!player.grounded && downHeld()) startSlam();
    else tailAttack();
  }
  if (code === "KeyL") spitAttack();
  if (code === "KeyK") throwHat();
}

function releaseInput(code) {
  keys.delete(code);
}

function keyDown(event) {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)) {
    event.preventDefault();
  }
  pressInput(event.code, event.repeat);
}

function keyUp(event) {
  releaseInput(event.code);
}

function downHeld() {
  return keys.has("KeyS") || keys.has("ArrowDown");
}

function attackReady() {
  return performance.now() >= player.lockedUntil && player.hp > 0;
}

function tailAttack() {
  if (!attackReady()) return;
  playSound("tail");
  const now = performance.now();
  markHintPractice("tail", now);
  player.lockedUntil = now + TAIL_ATTACK_DURATION;
  state.attacks.push({
    kind: "tail",
    direction: player.facing,
    age: 0,
    duration: TAIL_ATTACK_DURATION,
    hit: new Set(),
  });
}

function beaverMouth(actor, direction) {
  return { x: actor.x + actor.w / 2 + direction * 18, y: actor.y + (actor.crouching ? 38 : 46) };
}

function tailStrike(actor, attack, blockAtDoor = true) {
  const { direction, age, duration } = attack;
  const x = actor.x + actor.w / 2 + direction * 18;
  const y = actor.y + (actor.crouching ? 38 : 46);
  let reach = 89 * clamp(Math.min(age / 65, (duration - age) / 55), 0, 1);
  if (blockAtDoor && !state.doorOpen) {
    for (const door of obstacles) {
      if (y + 16 <= door.y || y - 12 >= door.y + door.h) continue;
      const distance = direction > 0 ? door.x - x : x - (door.x + door.w);
      if (distance >= 0) reach = Math.min(reach, distance);
    }
  }
  return { x, y, direction, reach };
}

function spitAttack() {
  if (!attackReady() || player.ammo <= 0) return;
  playSound("spit");
  player.ammo -= 1;
  const now = performance.now();
  markHintPractice("spit", now);
  player.lockedUntil = now + 190;
  player.spitUntil = now + 145;
  const { x: originX, y: originY } = beaverMouth(player, player.facing);
  const target = findSpitTarget(originX, originY, player.facing);
  let velocityX = player.facing * PLAYER_SHOT_SPEED;
  let velocityY = 0;
  if (target) {
    const targetX = target.x + target.w / 2;
    const targetY = target.y + target.h / 2;
    const distance = Math.hypot(targetX - originX, targetY - originY) || 1;
    velocityX = ((targetX - originX) / distance) * PLAYER_SHOT_SPEED;
    velocityY = ((targetY - originY) / distance) * PLAYER_SHOT_SPEED;
  }
  state.projectiles.push({
    x: originX,
    y: originY,
    vx: velocityX,
    vy: velocityY,
    r: 10,
    distance: 0,
    maxDistance: PLAYER_SHOT_RANGE,
  });
  updateHud();
}

function findSpitTarget(originX, originY, direction) {
  let best = null;
  let bestScore = Infinity;
  for (const enemy of state.enemies) {
    if (!enemy.alive || enemy.passive) continue;
    const targetX = enemy.x + enemy.w / 2;
    const targetY = enemy.y + enemy.h / 2;
    const dx = targetX - originX;
    const dy = targetY - originY;
    if (Math.sign(dx) !== direction || Math.abs(dx) > 680 || Math.abs(dy) > 256) continue;
    if (!state.doorOpen && obstacles.some((obstacle) => lineIntersectsRect(originX, originY, targetX, targetY, obstacle))) continue;
    const score = Math.abs(dx) + Math.abs(dy) * 2.4;
    if (score < bestScore) {
      best = enemy;
      bestScore = score;
    }
  }
  return best;
}

function startSlam() {
  if (player.grounded || player.slam) return;
  player.slam = true;
  player.vx *= 0.3;
  player.vy = 790;
}

function mobileSlamAttack() {
  if (!state.running || state.mode !== "level" || state.bossEntry || player.grounded || player.slam) return;
  startSlam();
}

function finishSlam() {
  const now = performance.now();
  markHintPractice("slam", now);
  player.slam = false;
  player.lockedUntil = now + 260;
  playSound("slam");
  state.attacks.push({
    kind: "slam",
    x: player.x + player.w / 2,
    y: player.y + player.h,
    age: 0,
    duration: 230,
    hit: new Set(),
  });
  spawnDust(player.x + player.w / 2, GROUND - 4, 14, 1.7);
}

function throwHat() {
  if (!attackReady() || state.hat) return;
  playSound("hat");
  const now = performance.now();
  markHintPractice("hat", now);
  player.throwUntil = now + 180;
  const originX = player.x + player.w / 2 + player.facing * 28;
  const originY = hatRestY();
  state.hat = {
    x: originX,
    y: originY,
    vx: player.facing * 500,
    vy: -60,
    direction: player.facing,
    returning: false,
    age: 0,
  };
}

function hatRestY() {
  return player.y + (player.crouching ? 10 : 18);
}

function update(dt, now) {
  if (!state.running) return;
  if (state.mode === "boss") {
    updateBoss(dt, now);
    updateParticles(dt);
    return;
  }
  if (state.bossEntry) {
    updateBossEntry(dt, now);
    return;
  }
  updateGateSlide(dt, now);
  if (now < state.respawnUntil) {
    stabilizeActors();
  }
  updatePlayer(dt, now);
  updateEnemies(dt, now);
  updateAttacks(dt);
  updateProjectiles(dt, now);
  updatePickups(dt);
  updateHat(dt);
  updateEnemyAreas(dt, now);
  updateParticles(dt);
  updateCheckpoint();
  const centerX = player.x + player.w / 2;
  if (state.running && state.runCheckpoint.checkpoint === "boss" && player.grounded && centerX >= BOSS_ENTRANCE.x + 12) {
    beginBossEntry();
  }
  const targetX = clamp(player.x - W * 0.36, 0, WORLD_W - W);
  state.cameraX += (targetX - state.cameraX) * (1 - Math.exp(-dt * 7));
}

function markHintPractice(action, now) {
  state.hintPractice.set(action, now);
}

function activeLevelHint(now) {
  const atGate = player.x + player.w >= obstacles[0].x - 55 && player.x < obstacles[0].x;
  for (const hint of instructions) {
    const target = hint.target && state.enemies.find((enemy) => enemy.gatekeeper && enemy.behavior === hint.target);
    if (target && !target.alive) continue;
    const blockedByHeavy = hint.action === "slam" && atGate &&
      !state.enemies.some((enemy) => enemy.gatekeeper && enemy.behavior === "turret" && enemy.alive);
    if (!blockedByHeavy && (player.x < hint.from || player.x >= hint.to)) continue;
    const usedAt = state.hintPractice.get(hint.action);
    if (usedAt === undefined) return hint;
    if (target && now - usedAt >= HINT_RETRY_DELAY) return hint;
  }
  return null;
}

function updateContextHint(now) {
  if (!state.running || state.bossEntry) {
    ui.hint.hidden = true;
    state.hintShown = null;
    return;
  }
  const boss = state.mode === "boss" ? state.boss : null;
  const hint = boss
    ? (boss.lastHitAt === null || boss.missStreak >= 2 ? bossHint : null)
    : activeLevelHint(now);
  if (hint !== state.hintShown) {
    state.hintShown = hint;
    state.hintSince = now;
  }
  if (!hint || (boss?.reveal && now - boss.startedAt < 300)) {
    ui.hint.hidden = true;
    return;
  }
  const keycaps = mobileLandscapeQuery?.matches && hint.touchKeys ? hint.touchKeys : hint.keys;
  showContextHint(now - state.hintSince, hint.title, keycaps, boss ? bossHeroPose(boss, now).actor : player);
}

function showContextHint(elapsed, title, keycaps, actor) {
  if (ui.hintTitle.textContent !== title) ui.hintTitle.textContent = title;
  if (state.hintKeycaps !== keycaps) {
    state.hintKeycaps = keycaps;
    ui.hintKeys.replaceChildren(...keycaps.map((label) => {
      const key = document.createElement(["+", "·"].includes(label) ? "span" : "kbd");
      key.textContent = label;
      return key;
    }));
  }
  ui.hint.hidden = false;
  ui.hint.style.opacity = reducedMotionQuery?.matches
    ? 1
    : Math.min(1, (elapsed + 20) / 160);
  positionContextHint(actor);
}

function positionContextHint(actor) {
  const bounds = canvas.getBoundingClientRect();
  const hudBottom = ui.hud.getBoundingClientRect().bottom;
  const scaleX = bounds.width / W;
  const scaleY = bounds.height / H;
  const worldY = state.mode === "level" && mobileLandscapeQuery?.matches ? MOBILE_WORLD_Y : 0;
  const viewX = state.mode === "level" ? state.cameraX : 0;
  const heroX = bounds.left + (actor.x - viewX + actor.w * 0.22) * scaleX;
  const heroY = bounds.top + (actor.y + worldY) * scaleY;
  if (heroY < bounds.top - actor.h * scaleY || heroY > bounds.bottom) {
    ui.hint.hidden = true;
    return;
  }
  const width = ui.hint.offsetWidth;
  const height = ui.hint.offsetHeight;
  const minX = bounds.left + 8;
  const minY = Math.max(bounds.top + 8, hudBottom + 6);
  const left = Math.round(clamp(heroX - width, minX, Math.max(minX, bounds.right - width - 8)));
  const top = Math.round(clamp(heroY - height - 8, minY, Math.max(minY, bounds.bottom - height - 8)));
  ui.hint.style.transform = `translate3d(${left}px, ${top}px, 0)`;
}

function updatePlayer(dt, now) {
  const previousX = player.x;
  if (!player.slam) {
    const left = keys.has("KeyA") || keys.has("ArrowLeft");
    const right = keys.has("KeyD") || keys.has("ArrowRight");
    const direction = Number(right) - Number(left);
    setCrouching(player.grounded && downHeld());
    if (direction !== 0) {
      player.facing = direction;
      player.vx += direction * (player.crouching ? 650 : 1250) * dt;
      player.vx = clamp(player.vx, player.crouching ? -115 : -330, player.crouching ? 115 : 330);
    } else {
      player.vx = approach(player.vx, 0, 1450 * dt);
    }

    const jumpPressed = pressed.has("KeyW") || pressed.has("ArrowUp");
    const blockedByLowCeiling = player.crouching && !canStandHere(player.x, player.y);
    if (jumpPressed && player.jumpsUsed < 2 && !blockedByLowCeiling) {
      setCrouching(false);
      if (player.jumpsUsed === 1) markHintPractice("doubleJump", now);
      playSound(player.jumpsUsed === 0 ? "jump" : "doubleJump");
      player.vy = player.jumpsUsed === 0 ? -570 : -520;
      player.grounded = false;
      player.jumpsUsed += 1;
      spawnDust(player.x + player.w / 2, player.y + player.h, 6, 1);
    }
  }

  player.vy += 1450 * dt;
  player.vy = Math.min(player.vy, 820);
  moveBody(player, dt);
  const passage = lowCeilings[0];
  if (player.crouching && player.x > previousX && player.x + player.w > passage.x && player.x < passage.x + passage.w) {
    markHintPractice("crawl", now);
  }
  if (player.grounded) player.jumpsUsed = 0;

  if (player.slam && player.grounded) finishSlam();
  if (player.y > H + 100) damagePlayer(100, now);
}

function canStandHere(x, y) {
  const standingY = y + player.h - player.standingH;
  const standingBounds = {
    x,
    y: standingY,
    w: player.w,
    h: player.standingH,
  };
  return !lowCeilings.some((ceiling) => rectsOverlap(standingBounds, ceiling));
}

function setCrouching(shouldCrouch) {
  if (shouldCrouch === player.crouching) return;
  if (shouldCrouch) {
    player.y += player.standingH - player.crouchingH;
    player.h = player.crouchingH;
  } else {
    if (!canStandHere(player.x, player.y)) return;
    const standingY = player.y - (player.standingH - player.crouchingH);
    player.y = standingY;
    player.h = player.standingH;
  }
  player.crouching = shouldCrouch;
}

function moveBody(body, dt) {
  const previousX = body.x;
  body.x += body.vx * dt;
  body.x = clamp(body.x, 0, WORLD_W - body.w);
  if (body !== player && Number.isFinite(body.arenaMin) && Number.isFinite(body.arenaMax)) {
    body.x = clamp(body.x, body.arenaMin, body.arenaMax - body.w);
  }
  if (body === player && !player.crouching) {
    for (const ceiling of lowCeilings) {
      if (!rectsOverlap(body, ceiling)) continue;
      if (previousX + body.w <= ceiling.x) {
        body.x = ceiling.x - body.w;
      } else if (previousX >= ceiling.x + ceiling.w) {
        body.x = ceiling.x + ceiling.w;
      } else {
        body.x = previousX;
      }
      body.vx = 0;
    }
  }
  for (const obstacle of obstacles) {
    if (state.doorOpen) continue;
    if (!rectsOverlap(body, obstacle)) continue;
    if (previousX + body.w <= obstacle.x) {
      body.x = obstacle.x - body.w;
    } else if (previousX >= obstacle.x + obstacle.w) {
      body.x = obstacle.x + obstacle.w;
    } else if (body.x + body.w / 2 < obstacle.x + obstacle.w / 2) {
      body.x = obstacle.x - body.w;
    } else {
      body.x = obstacle.x + obstacle.w;
    }
    body.vx = 0;
  }

  const standingPlatform = body.grounded ? supportPlatform(body, 8) : null;
  if (body !== player && standingPlatform && body.vy >= 0) {
    body.y = standingPlatform.y - body.h;
    body.vy = 0;
    body.grounded = true;
    return;
  }

  const previousBottom = body.y + body.h;
  body.y += body.vy * dt;
  if (body === player && body.y < CEILING) {
    body.y = CEILING;
    body.vy = Math.max(0, body.vy);
  }
  body.grounded = false;

  if (body.vy >= 0) {
    for (const platform of platforms) {
      if (body === player && performance.now() < player.dropThroughUntil && platform.y < GROUND) continue;
      const bottom = body.y + body.h;
      const withinX = body.x + body.w > platform.x && body.x < platform.x + platform.w;
      if (withinX && previousBottom <= platform.y && bottom >= platform.y) {
        body.y = platform.y - body.h;
        body.vy = 0;
        body.grounded = true;
        break;
      }
    }
  }
}

function fireEnemyShot(enemy, now) {
  const originX = enemy.x + enemy.w / 2;
  const originY = enemy.y + 22;
  const targetX = player.x + player.w / 2;
  const targetY = enemy.behavior === "crouchShooter"
    ? 350
    : player.y + player.h / 2;
  const shotDistance = Math.hypot(targetX - originX, targetY - originY) || 1;
  state.enemyProjectiles.push({
    x: originX,
    y: originY,
    vx: ((targetX - originX) / shotDistance) * ENEMY_SHOT_SPEED,
    vy: ((targetY - originY) / shotDistance) * ENEMY_SHOT_SPEED,
    r: 7,
    distance: 0,
    maxDistance: ENEMY_SHOT_RANGE,
  });
  enemy.warningUntil = now + 90;
  enemy.attackUntil = now + 95;
  playSound("enemyShot");
}

function updateEnemyBurst(enemy, now) {
  if (enemy.burstShotsLeft <= 0 || now < enemy.burstNextShotAt) return;
  fireEnemyShot(enemy, now);
  enemy.burstShotsLeft -= 1;
  enemy.burstNextShotAt = now + SHOOTER_BURST_RULES.shotGap;
}

function updateSprinter(enemy, active, distance, sameLane, meleeRange, dt, now) {
  const { triggerRange, walkSpeed, windup, dashSpeed, dashDuration, cooldown, meleeCooldown, meleeDamage } = DASH_ENEMY_RULES;
  const gap = Math.abs(distance);
  if (active && sameLane && gap < triggerRange && now >= enemy.nextAttack) {
    enemy.facing = gap > 12 ? Math.sign(distance) : enemy.facing;
    enemy.dashDirection = enemy.facing;
    enemy.warningUntil = now + windup;
    enemy.dashUntil = enemy.warningUntil + dashDuration;
    enemy.nextAttack = enemy.dashUntil + cooldown;
  }
  if (now < enemy.warningUntil) {
    enemy.vx = 0;
  } else if (now < enemy.dashUntil) {
    enemy.vx = enemy.dashDirection * dashSpeed;
  } else if (active && gap > meleeRange) {
    enemy.facing = Math.sign(distance);
    enemy.vx = enemy.facing * walkSpeed;
  } else {
    enemy.vx = active ? 0 : approach(enemy.vx, 0, 700 * dt);
    if (active && sameLane && gap <= meleeRange && now >= enemy.nextAttack) {
      if (gap > 12) enemy.facing = Math.sign(distance);
      enemy.nextAttack = now + meleeCooldown;
      enemy.attackUntil = now + 180;
      damagePlayer(meleeDamage, now);
    }
  }
}

function updateEnemies(dt, now) {
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const distance = player.x + player.w / 2 - (enemy.x + enemy.w / 2);
    const meleeRange = (player.w + enemy.w) / 2 + 4;
    const verticalDistance = Math.abs(
      player.y + player.h / 2 - (enemy.y + enemy.h / 2)
    );
    const sameLane = verticalDistance < 48;
    const detectionRange = enemy.behavior === "dash" ? DASH_ENEMY_RULES.detectionRange : 580;
    const withinSection =
      enemy.behavior === "dash" ||
      ((!enemy.activationX || player.x >= enemy.activationX) &&
        (!enemy.deactivationX || player.x <= enemy.deactivationX));
    const active =
      !enemy.passive &&
      Math.abs(distance) < detectionRange &&
      withinSection;

    if (enemy.pendingShotAt && now >= enemy.pendingShotAt) {
      enemy.pendingShotAt = 0;
      fireEnemyShot(enemy, now);
    }
    updateEnemyBurst(enemy, now);
    if (enemy.pendingMeleeAt && now >= enemy.pendingMeleeAt) {
      enemy.pendingMeleeAt = 0;
      enemy.attackUntil = now + 180;
      const currentDistance = Math.abs(player.x - enemy.x);
      const currentVerticalDistance = Math.abs(
        player.y + player.h / 2 - (enemy.y + enemy.h / 2)
      );
      if (currentDistance <= 96 && currentVerticalDistance < 48) damagePlayer(22, now);
    }
    if (enemy.pendingAreaAt && now >= enemy.pendingAreaAt) {
      enemy.pendingAreaAt = 0;
      enemy.attackUntil = now + 200;
      state.enemyAreas.push({
        x: enemy.x + enemy.w / 2,
        y: GROUND - 4,
        radius: 12,
        maxRadius: 155,
        age: 0,
        duration: 360,
        hit: false,
      });
      playSound("slam");
    }

    if (active && enemy.ranged) {
      enemy.vx = approach(enemy.vx, 0, 900 * dt);
      if (
        Math.abs(distance) < SHOOTER_BURST_RULES.triggerRange &&
        now >= enemy.nextAttack &&
        enemy.burstShotsLeft <= 0
      ) {
        enemy.warningUntil = now + SHOOTER_BURST_RULES.windup;
        enemy.burstShotsLeft = SHOOTER_BURST_RULES.shots;
        enemy.burstNextShotAt = now + SHOOTER_BURST_RULES.windup;
        enemy.nextAttack =
          enemy.burstNextShotAt +
          SHOOTER_BURST_RULES.shotGap * SHOOTER_BURST_RULES.shots +
          SHOOTER_BURST_RULES.cooldown;
      }
    } else if (active && enemy.behavior === "heavy") {
      if (sameLane && Math.abs(distance) > 125) {
        enemy.vx = Math.sign(distance) * 55;
      } else {
        enemy.vx = 0;
        if (sameLane && Math.abs(distance) <= 150 && now >= enemy.nextAttack && !enemy.pendingAreaAt) {
          enemy.warningUntil = now + 760;
          enemy.pendingAreaAt = now + 760;
          enemy.nextAttack = now + 2600;
        }
      }
    } else if (enemy.behavior === "dash") {
      updateSprinter(enemy, active, distance, sameLane, meleeRange, dt, now);
    } else if (active) {
      enemy.vx = Math.abs(distance) > meleeRange ? Math.sign(distance) * 88 : 0;
      if (sameLane && Math.abs(distance) <= meleeRange && now >= enemy.nextAttack) {
        enemy.nextAttack = now + 1120;
        enemy.attackUntil = now + 180;
        damagePlayer(12, now);
      }
    } else {
      enemy.vx = approach(enemy.vx, 0, 700 * dt);
    }

    enemy.vy += 1450 * dt;
    moveBody(enemy, dt);

    if (rectsOverlap(player, enemy) && now >= player.invulnerableUntil) {
      if (player.vy > 150 && player.y + player.h < enemy.y + 24) {
        const pushDirection =
          player.x + player.w / 2 < enemy.x + enemy.w / 2 ? -1 : 1;
        player.y = enemy.y - player.h - 2;
        player.vy = -360;
        player.vx = pushDirection * 170;
        if (now >= enemy.stompUntil) {
          enemy.stompUntil = now + 480;
          damageEnemy(enemy, 1, "jump", -pushDirection, now);
        }
      } else {
        damagePlayer(10, now);
      }
    }
  }
}

function updateAttacks(dt) {
  const now = performance.now();
  for (const attack of state.attacks) {
    attack.age += dt * 1000;
    if (attack.kind === "tail") {
      const { x, y, reach } = tailStrike(player, attack);
      if (reach <= 0) continue;
      const box = {
        x: attack.direction > 0 ? x : x - reach,
        y: y - 12,
        w: reach,
        h: 28,
      };
      hitEnemies(box, attack, 1, "tail", attack.direction, now);
    } else {
      const radius = 105 * Math.min(1, attack.age / 90);
      const box = { x: attack.x - radius, y: attack.y - 46, w: radius * 2, h: 92 };
      hitEnemies(box, attack, 2, "slam", 0, now);
    }
  }
  state.attacks = state.attacks.filter((attack) => attack.age < attack.duration);
}

function hitEnemies(box, attack, damage, kind, direction, now) {
  for (const enemy of state.enemies) {
    if (!enemy.alive || attack.hit.has(enemy) || !rectsOverlap(box, enemy)) continue;
    if (enemyProtectedByClosedDoor(enemy, kind)) continue;
    attack.hit.add(enemy);
    damageEnemy(enemy, damage, kind, direction || Math.sign(enemy.x - player.x), now);
  }
}

function enemyProtectedByClosedDoor(enemy, attackKind) {
  if (state.doorOpen || attackKind === "hat") return false;
  const playerCenterX = player.x + player.w / 2;
  const playerCenterY = player.y + player.h / 2;
  const enemyCenterX = enemy.x + enemy.w / 2;
  const enemyCenterY = enemy.y + enemy.h / 2;
  return obstacles.some((obstacle) => {
    const oppositeSides =
      (playerCenterX <= obstacle.x && enemyCenterX >= obstacle.x + obstacle.w) ||
      (enemyCenterX <= obstacle.x && playerCenterX >= obstacle.x + obstacle.w);
    return oppositeSides ||
      lineIntersectsRect(playerCenterX, playerCenterY, enemyCenterX, enemyCenterY, obstacle);
  });
}

function updateProjectiles(dt, now) {
  for (const projectile of state.projectiles) {
    const dx = projectile.vx * dt;
    const dy = projectile.vy * dt;
    projectile.x += dx;
    projectile.y += dy;
    projectile.distance += Math.hypot(dx, dy);
    if (!state.doorOpen && obstacles.some((obstacle) => circleRectOverlap(projectile, obstacle))) {
      projectile.distance = projectile.maxDistance;
      spawnDust(projectile.x, projectile.y, 5, 0.6);
      continue;
    }
    for (const enemy of state.enemies) {
      if (!enemy.alive || projectile.distance >= projectile.maxDistance) continue;
      if (circleRectOverlap(projectile, enemy)) {
        damageEnemy(enemy, 1, "spit", Math.sign(projectile.vx), now);
        projectile.distance = projectile.maxDistance;
      }
    }
  }

  for (const projectile of state.enemyProjectiles) {
    const dx = projectile.vx * dt;
    const dy = projectile.vy * dt;
    projectile.x += dx;
    projectile.y += dy;
    projectile.distance += Math.hypot(dx, dy);
    if (!state.doorOpen && obstacles.some((obstacle) => circleRectOverlap(projectile, obstacle))) {
      projectile.distance = projectile.maxDistance;
      continue;
    }
    if (projectile.distance < projectile.maxDistance && circleRectOverlap(projectile, player)) {
      damagePlayer(14, now);
      projectile.distance = projectile.maxDistance;
    }
  }

  state.projectiles = state.projectiles.filter(
    (shot) =>
      shot.distance < shot.maxDistance &&
      shot.x > 0 &&
      shot.x < WORLD_W &&
      shot.y > 0 &&
      shot.y < H
  );
  state.enemyProjectiles = state.enemyProjectiles.filter(
    (shot) =>
      shot.distance < shot.maxDistance &&
      shot.x > 0 &&
      shot.x < WORLD_W &&
      shot.y > 0 &&
      shot.y < H
  );
}

function updateEnemyAreas(dt, now) {
  for (const area of state.enemyAreas) {
    area.age += dt * 1000;
    area.radius = area.maxRadius * Math.min(1, area.age / 150);
    if (
      !area.hit &&
      area.age >= 120 &&
      Math.abs(player.x + player.w / 2 - area.x) <= area.radius &&
      player.y + player.h >= GROUND - 80
    ) {
      area.hit = true;
      damagePlayer(24, now);
    }
  }
  state.enemyAreas = state.enemyAreas.filter((area) => area.age < area.duration);
}

function updatePickups(dt) {
  for (const pickup of state.pickups) {
    pickup.vy += 850 * dt;
    const previousBottom = pickup.y + pickup.h;
    pickup.y += pickup.vy * dt;
    for (const platform of platforms) {
      const bottom = pickup.y + pickup.h;
      if (
        pickup.x + pickup.w > platform.x &&
        pickup.x < platform.x + platform.w &&
        previousBottom <= platform.y &&
        bottom >= platform.y
      ) {
        pickup.y = platform.y - pickup.h;
        pickup.vy = 0;
        break;
      }
    }
    pickup.age += dt * 1000;
    if (!pickup.collected && player.hp < 100 && rectsOverlap(player, pickup)) {
      pickup.collected = true;
      player.hp = Math.min(100, player.hp + 25);
      playSound("pickup");
      updateHud();
      spawnDust(pickup.x + pickup.w / 2, pickup.y + pickup.h / 2, 8, 0.8);
    }
  }
  state.pickups = state.pickups.filter((pickup) => !pickup.collected && pickup.age < 12000);
}

function updateHat(dt) {
  if (!state.hat) return;
  const hat = state.hat;
  hat.age += dt * 1000;
  if (hat.age > 380) hat.returning = true;

  if (hat.returning) {
    const targetX = player.x + player.w / 2;
    const targetY = hatRestY();
    const length = Math.hypot(targetX - hat.x, targetY - hat.y) || 1;
    hat.vx = ((targetX - hat.x) / length) * 630;
    hat.vy = ((targetY - hat.y) / length) * 630;
  }

  hat.x += hat.vx * dt;
  hat.y += hat.vy * dt;
  const now = performance.now();
  for (const enemy of state.enemies) {
    if (!enemy.alive || now < enemy.hatHitUntil) continue;
    if (rectsOverlap({ x: hat.x - 25, y: hat.y - 10, w: 50, h: 20 }, enemy)) {
      enemy.hatHitUntil = now + 350;
      damageEnemy(enemy, 1, "hat", Math.sign(hat.vx), now);
    }
  }

  if (hat.returning && Math.hypot(hat.x - (player.x + player.w / 2), hat.y - hatRestY()) < 36) {
    state.hat = null;
  }
}

function damageEnemy(enemy, amount, attackKind, direction, now) {
  if (enemy.behavior === "heavy" && attackKind !== "slam") {
    enemy.hitUntil = now + 130;
    enemy.vx = direction * 35;
    playSound("enemyHit");
    return;
  }
  if (enemy.armored && attackKind !== "slam" && attackKind !== "hat") {
    enemy.hitUntil = now + 110;
    enemy.vx = direction * 60;
    return;
  }
  enemy.passive = false;
  soundtrack.landedHit = true;
  enemy.hp -= amount;
  if (enemy.gatekeeper && (attackKind === "slam" || attackKind === "hat")) {
    markHintPractice(attackKind, now);
  }
  playSound("enemyHit");
  enemy.hitUntil = now + 100;
  enemy.vx = direction * 210;
  enemy.vy = -125;
  if (enemy.hp <= 0) {
    enemy.alive = false;
    playSound("enemyDown");
    if (enemy.gatekeeper) tryOpenDoor();
    spawnDust(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 12, 1.4);
    if (enemy.dropsHealth) {
      state.pickups.push({
        kind: "health",
        x: enemy.x + enemy.w / 2 - 11,
        y: enemy.y,
        w: 22,
        h: 22,
        vy: -220,
        age: 0,
        collected: false,
      });
    }
    if (Math.random() < 0.55) player.ammo = Math.min(3, player.ammo + 1);
    updateHud();
  }
}

function tryOpenDoor() {
  if (state.doorSlide !== null) return;
  if (state.enemies.some((enemy) => enemy.gatekeeper && enemy.alive)) return;
  state.doorSlide = 0;
  playSound("gate");
}

function updateGateSlide(dt, now) {
  if (state.doorSlide === null || state.doorOpen) return;
  state.doorSlide = Math.min(1, state.doorSlide + dt * 1000 / GATE_SLIDE_MS);
  if (state.doorSlide < 1) return;
  state.doorOpen = true;
  for (const enemy of state.enemies) {
    if (!enemy.alive || enemy.behavior !== "dash") continue;
    resetEnemyCombatState(enemy, now);
    enemy.passive = false;
  }
  spawnDust(obstacles[0].x + obstacles[0].w / 2, GROUND - 20, 18, 1.5);
}

function damagePlayer(amount, now) {
  if (now < player.invulnerableUntil || player.hp <= 0) return;
  player.hp = Math.max(0, player.hp - amount);
  playSound("hurt");
  player.invulnerableUntil = now + 720;
  player.vx = -player.facing * 220;
  player.vy = -230;
  updateHud();
  if (player.hp <= 0) {
    state.running = false;
    ui.defeat.showModal();
  }
}

function updateCheckpoint() {
  if (state.runCheckpoint.checkpoint === "boss" || player.x < 4800) return;
  state.runCheckpoint = { checkpoint: "boss", x: 4800 };
  writeSave({ checkpoint: "boss", x: 4800 });
  player.hp = Math.max(player.hp, 70);
  player.ammo = 3;
  playSound("checkpoint");
  updateHud();
}

function beginBossEntry() {
  const targetX = BOSS_ENTRANCE.x + (BOSS_ENTRANCE.w - player.w) / 2;
  state.bossEntry = { elapsed: 0, fromX: player.x, targetX, hatOn: !state.hat };
  state.message = "";
  player.vx = 0;
  player.vy = 0;
  player.slam = false;
  setCrouching(false);
  player.facing = Math.sign(targetX - player.x) || 1;
  clearInputState();
  playSound("gate");
}

function updateBossEntry(dt, now) {
  const entry = state.bossEntry;
  entry.elapsed += dt * 1000;
  const distance = clamp(entry.elapsed / (BOSS_ENTRY_MS * 0.53), 0, 1);
  player.x = entry.fromX + (entry.targetX - entry.fromX) * distance;
  if (entry.elapsed >= BOSS_ENTRY_MS) startBossBattle(now, true);
}

function createBossState(now) {
  return {
    hp: 120,
    maxHp: 120,
    startedAt: now,
    pausedAt: null,
    nextBeatAt: now + BOSS_COUNT_IN_BEATS * BOSS_BEAT_MS,
    beatIndex: 0,
    notes: [],
    combo: 0,
    lastGrade: "",
    gradeUntil: 0,
    hitFlashUntil: 0,
    lastHitAt: null,
    lastHitDamage: 0,
    lastMissAt: null,
    missStreak: 0,
    reveal: false,
    defeated: false,
  };
}

function startBossBattle(now = performance.now(), reveal = false) {
  stopSoundtrack();
  state.mode = "boss";
  state.boss = createBossState(now);
  state.boss.reveal = reveal;
  state.bossEntry = null;
  state.attacks = [];
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.enemyAreas = [];
  state.pickups = [];
  state.particles = [];
  state.hat = null;
  state.cameraX = 0;
  clearInputState();
  player.facing = 1;
  player.vx = 0;
  player.vy = 0;
  player.slam = false;
  setCrouching(false);
  player.hp = Math.max(player.hp, 70);
  state.message = "";
  state.messageUntil = 0;
  state.running = true;
  state.lastTime = now;
  updateHud();
}

function syncBossTimeline(now) {
  const boss = state.boss;
  if (!boss || boss.defeated) return;
  if (!state.running || document.hidden) {
    boss.pausedAt ??= now;
    return;
  }
  if (boss.pausedAt === null) return;

  const delay = now - boss.pausedAt;
  boss.pausedAt = null;
  boss.startedAt += delay;
  boss.nextBeatAt += delay;
  for (const note of boss.notes) {
    note.hitAt += delay;
    if (note.hit) note.leadAt += delay;
  }
  for (const field of ["gradeUntil", "hitFlashUntil"]) {
    if (boss[field]) boss[field] += delay;
  }
  if (boss.lastHitAt !== null) boss.lastHitAt += delay;
  if (boss.lastMissAt !== null) boss.lastMissAt += delay;
  if (state.message) state.messageUntil += delay;
}

function updateBoss(dt, now) {
  const boss = state.boss;
  if (!boss || boss.defeated) return;
  while (now + BOSS_NOTE_TRAVEL >= boss.nextBeatAt) {
    const patternStep = boss.beatIndex % BOSS_PHRASE_BEATS;
    if (patternStep < BOSS_TARGET_BEATS) {
      boss.notes.push({
        hitAt: boss.nextBeatAt,
        beatIndex: boss.beatIndex,
        hit: false,
        missed: false,
      });
    }
    boss.nextBeatAt += BOSS_BEAT_MS;
    boss.beatIndex += 1;
  }

  for (const note of boss.notes) {
    if (!note.hit && !note.missed && now - note.hitAt > BOSS_HIT_WINDOW) {
      note.missed = true;
      missBossBeat(8, "МИМО", now);
      if (!state.running) break;
    }
  }
  boss.notes = boss.notes.filter((note) => now - note.hitAt < 420);
}

function bossHit(now = performance.now()) {
  const boss = state.boss;
  if (!boss || boss.defeated || !state.running || document.hidden) return;
  syncBossTimeline(now);
  let best = null;
  let bestDelta = Infinity;
  for (const note of boss.notes) {
    if (note.hit || note.missed) continue;
    const delta = Math.abs(note.hitAt - now);
    if (delta < bestDelta) {
      best = note;
      bestDelta = delta;
    }
  }
  if (!best || bestDelta > BOSS_HIT_WINDOW) {
    missBossBeat(3, "НЕ В ТАКТ", now);
    return;
  }
  best.hit = true;
  boss.combo += 1;
  boss.missStreak = 0;
  const perfect = bestDelta <= 70;
  best.perfect = perfect;
  best.leadAt = best.hitAt + Math.max(0, Math.ceil((now - best.hitAt) / BOSS_STEP_MS)) * BOSS_STEP_MS;
  const damage = perfect ? 6 + Math.min(5, Math.floor(boss.combo / 4)) : 4;
  boss.hp = Math.max(0, boss.hp - damage);
  boss.lastHitAt = now;
  boss.lastHitDamage = damage;
  boss.hitFlashUntil = now + 120;
  boss.lastGrade = perfect ? "ТОЧНО" : "В ТАКТ";
  boss.gradeUntil = now + 520;
  spawnDirectorHit(damage);
  playSound("tail");
  updateSoundtrack(now);
  if (boss.hp <= 0) winBoss(now, best.leadAt);
}

function missBossBeat(amount, grade, now) {
  const boss = state.boss;
  boss.combo = 0;
  boss.missStreak += 1;
  boss.lastMissAt = now;
  boss.lastGrade = grade;
  boss.gradeUntil = now + 520;
  player.hp = Math.max(0, player.hp - amount);
  playSound("bossMiss");
  const { x, y, w } = bossHeroBounds();
  for (let i = 0; i < 7; i += 1) {
    state.particles.push({
      x: x + w - 20, y: y + 32, vx: random(-165, 115), vy: random(-150, -30),
      life: 220, maxLife: 220, size: i % 2 ? 4 : 8, color: i % 2 ? "#f5b88b" : "#df695c",
    });
  }
  updateHud();
  if (player.hp <= 0) {
    state.running = false;
    ui.defeat.showModal();
  }
}

function winBoss(now, leadAt = now) {
  const boss = state.boss;
  boss.defeated = true;
  boss.musicEndsAt = leadAt + 280;
  boss.lastGrade = "БОСС ПОВЕРЖЁН";
  boss.gradeUntil = now + 2400;
  completePrologue();
  state.message = "ПРОЛОГ ПРОЙДЕН";
  state.messageUntil = now + 2400;
  state.running = false;
  playSound("checkpoint");
  ui.victory.showModal();
}

function spawnDust(x, y, count, power) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x,
      y,
      vx: random(-75, 75) * power,
      vy: random(-90, -20) * power,
      life: random(230, 420),
      maxLife: 420,
      size: random(3, 7),
      color: i % 3 === 0 ? "#f0d06c" : "#c9bf9e",
    });
  }
}

function spawnDirectorHit(damage) {
  const colors = ["#8f293f", "#bd3749", "#ee5e58"];
  for (let i = 0; i < 6 + damage; i += 1) {
    const life = random(185, 415);
    state.particles.push({
      x: DIRECTOR_X - 58 + random(-5, 9),
      y: DIRECTOR_FLOOR - 100 + random(-10, 7),
      vx: random(-165, 92),
      vy: random(-122, 18),
      life,
      maxLife: life,
      size: i % 4 === 0 ? 6 : 3,
      color: colors[i % colors.length],
    });
  }
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 220 * dt;
    particle.life -= dt * 1000;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function draw(now) {
  ctx.clearRect(0, 0, W, H);
  const onTitle = !ui.start.classList.contains("is-hidden");
  if (!onTitle && state.mode === "boss") {
    drawBoss(now);
    return;
  }
  const worldY = mobileLandscapeQuery?.matches ? MOBILE_WORLD_Y : 0;
  const progress = onTitle
    ? (state.openingAt === null ? 0 : clamp((now - state.openingAt) / OPENING_DURATION, 0, 1))
    : 1;
  const zoomProgress = progress * progress * (3 - 2 * progress);
  const zoom = OPENING_ZOOM + (1 - OPENING_ZOOM) * zoomProgress;
  const viewY = 42 + (worldY - 42) * zoomProgress;
  if (viewY > 0) sceneryRect(ctx, "#302d4d", 0, 0, W, viewY + 1);

  ctx.save();
  ctx.translate(0, viewY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.cameraX, 0);
  drawBackground(state.cameraX, W / zoom);
  drawPlatforms(state.cameraX, W / zoom);
  drawObstacles();
  drawLowCeilings();
  drawParticles();
  drawPickups();
  drawProjectiles();
  drawEnemyAreas();
  if (zoomProgress > 0) {
    ctx.globalAlpha = zoomProgress;
    drawEnemies(now);
    ctx.globalAlpha = 1;
  }
  if (state.bossEntry) drawEnteringPlayer();
  else drawPlayer(now);
  drawAttacks();
  drawHat(now);
  ctx.restore();

  if (state.bossEntry) drawSceneFade((state.bossEntry.elapsed / BOSS_ENTRY_MS - 0.58) / 0.42);
  if (!onTitle && state.message && now < state.messageUntil) {
    ctx.fillStyle = "rgba(10,10,12,.9)";
    ctx.fillRect(W / 2 - 260, 92, 520, 44);
    ctx.strokeStyle = "#d9ad42";
    ctx.strokeRect(W / 2 - 260, 92, 520, 44);
    ctx.fillStyle = "#fff1b7";
    ctx.font = "bold 17px monospace";
    ctx.textAlign = "center";
    ctx.fillText(state.message, W / 2, 120);
  }
}

function drawSceneFade(amount) {
  sceneryRect(ctx, `rgba(13,15,23,${clamp(amount, 0, 1)})`, 0, 0, W, H);
}

function drawEnteringPlayer() {
  const { elapsed, hatOn } = state.bossEntry;
  const progress = elapsed / BOSS_ENTRY_MS;
  ctx.save();
  if (progress >= 0.53) {
    const door = BOSS_ENTRANCE;
    ctx.beginPath();
    ctx.rect(door.x + 8, door.y + 8, door.w - 16, door.h - 8);
    ctx.clip();
    ctx.globalAlpha = 1 - clamp((progress - 0.53) / 0.36, 0, 1);
  }
  drawBeaver(player, progress < 0.53 ? (Math.floor(elapsed / 90) % 2 ? "stepA" : "stepB") : "idle", false, hatOn);
  ctx.restore();
}

function drawBoss(now) {
  const boss = state.boss || createBossState(now);
  now = boss.pausedAt ?? now;
  drawTowerArena();

  drawDirector(boss, now);
  drawParticles();

  drawPlayerAvatar(boss, now);

  ctx.fillStyle = "rgba(10,10,12,.85)";
  ctx.fillRect(90, 64, W - 180, 36);
  ctx.strokeStyle = "#625b49";
  ctx.strokeRect(90, 64, W - 180, 36);
  ctx.fillStyle = "#d74742";
  ctx.fillRect(94, 68, (W - 188) * (boss.hp / boss.maxHp), 28);
  ctx.fillStyle = "#f4ecd5";
  ctx.font = "bold 17px monospace";
  ctx.textAlign = "center";
  ctx.fillText("БОСС: КОРПОРАТИВНЫЙ ГИГАНТ", W / 2, 89);

  const lineX = 250;
  const laneY = 450;
  const missed = !boss.defeated && boss.lastMissAt !== null && boss.lastMissAt >= (boss.lastHitAt ?? -Infinity);
  const reacting = missed && now - boss.lastMissAt < 260;
  const pulse = danceBeat(boss, now).pulse;
  ctx.strokeStyle = reacting ? "#ff7865" : "#f0d06c";
  ctx.lineWidth = reacting ? 7 : 3 + pulse * 3;
  ctx.beginPath();
  ctx.moveTo(lineX, laneY - 42);
  ctx.lineTo(lineX, laneY + 42);
  ctx.stroke();

  ctx.strokeStyle = "#625b49";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lineX, laneY);
  ctx.lineTo(W - 95, laneY);
  ctx.stroke();

  for (const note of boss.notes) {
    if (note.hit) continue;
    const x = lineX + (note.hitAt - now) * 0.34;
    if (note.missed) {
      if (now - note.hitAt < BOSS_HIT_WINDOW + 135) {
        ctx.strokeStyle = "#ff7865";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lineX - 13, laneY - 13);
        ctx.lineTo(lineX + 13, laneY + 13);
        ctx.moveTo(lineX + 13, laneY - 13);
        ctx.lineTo(lineX - 13, laneY + 13);
        ctx.stroke();
      }
      continue;
    }
    if (x < lineX - 60 || x > W + 40) continue;
    ctx.fillStyle = "#d74742";
    ctx.beginPath();
    ctx.arc(x, laneY, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f0d06c";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  if (boss.gradeUntil > now) {
    ctx.fillStyle = missed ? "#ff7865" : "#f0d06c";
    ctx.font = "bold 30px monospace";
    ctx.fillText(boss.lastGrade, W / 2, 140);
  }
  ctx.fillStyle = "#f4ecd5";
  ctx.font = "bold 16px monospace";
  ctx.fillText(`КОМБО: ${boss.combo}`, W / 2, 502);

  if (state.message && now < state.messageUntil) {
    ctx.fillStyle = "rgba(10,10,12,.9)";
    ctx.fillRect(W / 2 - 260, 108, 520, 44);
    ctx.strokeStyle = "#d9ad42";
    ctx.strokeRect(W / 2 - 260, 108, 520, 44);
    ctx.fillStyle = "#fff1b7";
    ctx.font = "bold 17px monospace";
    ctx.fillText(state.message, W / 2, 136);
  }
  if (boss.reveal && now - boss.startedAt < 300) drawSceneFade(1 - (now - boss.startedAt) / 300);
}

function bossHeroBounds() {
  const { w, h } = BEAVER_STANDING;
  return { x: BOSS_HERO_X - w / 2, y: DIRECTOR_FLOOR - h, w, h, facing: 1 };
}

function danceBeat(boss, now) {
  const beat = Math.max(0, (now - boss.startedAt) / BOSS_BEAT_MS);
  const index = Math.floor(beat);
  const phase = beat - index;
  return { index, phase, side: index % 2 ? -1 : 1, pulse: Math.sin(phase * Math.PI) };
}

function bossHeroPose(boss, now) {
  const actor = bossHeroBounds();
  const beat = danceBeat(boss, now);
  const hitAge = now - (boss.lastHitAt ?? -Infinity);
  const missAge = now - (boss.lastMissAt ?? -Infinity);
  const motion = reducedMotionQuery?.matches ? 0.3 : 1;
  if (missAge < hitAge && missAge < 350) {
    const impact = 1 - missAge / 350;
    actor.x -= Math.round(32 * impact * motion / 4) * 4;
    const h = BEAVER_CROUCHING.h;
    actor.y = DIRECTOR_FLOOR - h - Math.round(Math.sin(impact * Math.PI) * 8 * motion);
    actor.h = h;
    actor.crouching = true;
    return { actor, pose: missAge < 140 ? "stepB" : "stepA", hurt: missAge < 135 };
  }
  const flourish = Math.min(3, boss.combo);
  actor.x += Math.round(beat.side * (8 + 4 * flourish) * beat.pulse * motion / 4) * 4;
  actor.y -= Math.round((4 + 4 * flourish) * beat.pulse * motion / 4) * 4;
  const tail = hitAge < TAIL_ATTACK_DURATION && hitAge < missAge ? hitAge : null;
  const pose = flourish >= 2 && beat.index % 4 === 3 && beat.phase < 0.62 ? "air" : beat.side > 0 ? "stepA" : "stepB";
  return { actor, pose, tail };
}

function drawPlayerAvatar(boss, now) {
  const { actor, pose, tail, hurt } = bossHeroPose(boss, now);
  sceneryRect(ctx, "#272a38", actor.x + 6, DIRECTOR_FLOOR - 1, actor.w - 12, 4);
  if (tail !== null && tail !== undefined) {
    drawBeaverTailAttack(actor, { direction: 1, age: tail, duration: TAIL_ATTACK_DURATION }, true, false);
  } else drawBeaver(actor, pose, false, true, hurt ? BEAVER_PALETTE.o : undefined);
}

const SCENERY_PIXEL = 4;
const SCENERY_HEIGHT = Math.ceil((H + Math.abs(MOBILE_WORLD_Y)) / SCENERY_PIXEL);
let duskLayers;
let towerSky;

function sceneryRect(paint, ink, x, y, w, h) {
  paint.fillStyle = ink;
  paint.fillRect(x, y, w, h);
}

function sceneryLayer(parallax, render) {
  const tile = document.createElement("canvas");
  const width = Math.max(W / OPENING_ZOOM, W + (WORLD_W - W) * parallax);
  tile.width = Math.ceil(width / SCENERY_PIXEL) + 1;
  tile.height = SCENERY_HEIGHT;
  render(tile.getContext("2d"), tile.width);
  return { tile, parallax };
}

function sceneryRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paintDuskSky(paint, width, sun = { x: 173, y: 77, radius: 15 }) {
  const bands = [
    [0, "#302d4d"], [14, "#403553"], [25, "#59415b"], [37, "#765065"],
    [48, "#9a5d69"], [58, "#be706d"], [68, "#de886e"], [77, "#eaa079"],
    [88, "#f1b387"], [106, "#d59881"], [123, "#a77778"], [139, "#7b6575"],
  ];
  bands.forEach(([y, ink], i) => {
    const bottom = bands[i + 1]?.[0] ?? SCENERY_HEIGHT;
    sceneryRect(paint, ink, 0, y, width, bottom - y);
    if (!i) return;
    paint.fillStyle = bands[i - 1][1];
    for (let x = (i % 2) * 2; x < width; x += 4) {
      paint.fillRect(x, y, 1, 1);
      if (x % 8 < 4) paint.fillRect(x + 2, y + 1, 1, 1);
    }
  });

  for (let dy = 1 - sun.radius; dy < sun.radius; dy += 1) {
    const dx = Math.floor(Math.sqrt(sun.radius ** 2 - dy ** 2));
    sceneryRect(paint, dy < 6 ? "#ffdb9d" : "#f6ba83", sun.x - dx, sun.y + dy, dx * 2 + 1, 1);
  }
  for (const [x, y, w, ink] of [
    [12, 42, 63, "#855b6a"], [104, 31, 83, "#694a60"], [174, 53, 56, "#b37375"],
    [30, 66, 105, "#d88780"], [151, 77, 42, "#e99c7e"], [203, 70, 38, "#efaa85"],
  ]) {
    sceneryRect(paint, ink, x + 7, y, w - 12, 1);
    sceneryRect(paint, ink, x, y + 1, w, 2);
    sceneryRect(paint, ink, x + 19, y + 3, w - 26, 1);
  }
  for (const [x, y] of [[22, 16], [78, 19], [126, 11], [162, 20], [211, 13]]) {
    sceneryRect(paint, "#bd8b8b", x, y, 1, 1);
  }
}

function paintSkyline(paint, width, near) {
  const next = sceneryRandom(near ? 942 : 55);
  const base = near ? 116 : 108;
  const wall = near ? "#565663" : "#906d79";
  const lightWall = near ? "#68616d" : "#a98288";
  const shade = near ? "#484b5d" : "#816473";
  for (let x = -6; x < width;) {
    const w = 7 + Math.floor(next() * 20);
    const h = (near ? 15 : 11) + Math.floor(next() * (near ? 29 : 27));
    const top = base - h;
    const litSide = Math.max(2, Math.floor(w * 0.27));
    sceneryRect(paint, wall, x, top, w, h);
    sceneryRect(paint, lightWall, x, top, litSide, h);
    sceneryRect(paint, shade, x + w - 2, top + 1, 2, h - 1);
    sceneryRect(paint, lightWall, x, top, w, 1);
    if (w >= 14) {
      sceneryRect(paint, wall, x + 3, top - 4, w - 7, 4);
      if (next() > 0.55) sceneryRect(paint, shade, x + 7, top - 9, 1, 5);
    }
    for (let y = top + 5; y < base - 4; y += 5) {
      for (let wx = x + 3; wx < x + w - 2; wx += 4) {
        const window = next();
        if (window < 0.43) continue;
        const ink = window > 0.82 ? (near ? "#c79074" : "#d99b82") : shade;
        sceneryRect(paint, ink, wx, y, near ? 2 : 1, 2);
      }
    }
    x += w + 3 + Math.floor(next() * 7);
  }
}

function paintParkTree(paint, x, base, scale, far) {
  const palette = far
    ? ["#5b635e", "#6a7266", "#7b7f6d", "#55555c", "#747266"]
    : ["#3c514c", "#4b6153", "#5f745d", "#3d3b43", "#67534f"];
  const block = (color, dx, dy, w, h) => sceneryRect(paint, color,
    x + Math.round(dx * scale), base + Math.round(dy * scale),
    Math.ceil(w * scale), Math.ceil(h * scale));
  block(palette[3], -2, -40, 4, 40);
  block(palette[4], -2, -33, 1, 31);
  block(palette[3], -6, -33, 5, 3);
  block(palette[3], -10, -37, 5, 4);
  block(palette[3], 2, -28, 4, 3);
  block(palette[3], 5, -31, 4, 4);
  for (const [dx, dy, w, h] of [[-13, -48, 23, 12], [0, -49, 19, 9], [-22, -43, 16, 10], [-4, -43, 20, 12]]) {
    block(palette[0], dx + 2, dy, w - 5, h);
    block(palette[0], dx, dy + 3, w, h - 5);
    block(palette[1], dx + 1, dy + 2, w - 6, Math.floor(h * 0.5));
    block(palette[2], dx + 4, dy + 1, w - 10, 2);
    block(palette[1], dx + 7, dy + h - 3, 5, 1);
  }
  block(palette[3], -5, -2, 10, 2);
}

function paintPark(paint, far) {
  const trees = far
    ? [[2, .8], [32, .9], [54, .62], [70, .83], [105, .9], [133, .63], [156, .72], [177, 1.05],
      [206, .68], [232, .8], [262, .72], [286, .89], [313, .58], [347, .7], [375, .53], [412, .62]]
    : [[8, 1.67], [46, 1.01], [108, 1.49], [157, 1.16], [218, 1.5], [263, .97], [329, 1.23], [392, .73]];
  for (const [x, scale] of trees) paintParkTree(paint, x, far ? 114 : 118, scale, far);
  for (let x = 0; x < (far ? 418 : 412); x += 11) {
    const y = 116 - (x % 5);
    sceneryRect(paint, far ? "#60695d" : "#485951", x, y, 12, 118 - y);
    sceneryRect(paint, far ? "#6d7362" : "#576754", x + 3, y - 2, 5, 2);
  }
}

function drawDuskLayers(viewX, showPark, paint = ctx, sky) {
  if (!duskLayers) {
    duskLayers = [
      sceneryLayer(0, (layer, width) => paintDuskSky(layer, width, { x: 218, y: 38, radius: 17 })),
      sceneryLayer(0.20, (paint, width) => paintSkyline(paint, width, false)),
      sceneryLayer(0.34, (paint, width) => paintSkyline(paint, width, true)),
      sceneryLayer(0.49, (paint) => paintPark(paint, true)),
      sceneryLayer(0.72, (paint) => paintPark(paint, false)),
    ];
  }
  const count = showPark ? duskLayers.length : 3;
  for (let i = 0; i < count; i += 1) {
    const { tile, parallax } = (i === 0 && sky) || duskLayers[i];
    const scroll = viewX * parallax;
    paint.drawImage(tile, viewX - scroll, 0, tile.width * SCENERY_PIXEL, tile.height * SCENERY_PIXEL);
  }
}

function drawStartWordmark() {
  const wordmark = document.getElementById("startWordmark");
  const glyphs = {
    "К": ["##..##", "##.##.", "####..", "###...", "####..", "##.##.", "##..##"],
    "И": ["##..##", "##..##", "##.###", "######", "###.##", "##..##", "##..##"],
    "Б": ["######", "##....", "##....", "#####.", "##..##", "##..##", "#####."],
    "Е": ["######", "##....", "##....", "#####.", "##....", "##....", "######"],
    "Р": ["#####.", "##..##", "##..##", "#####.", "##....", "##....", "##...."],
    "О": [".####.", "##..##", "##..##", "##..##", "##..##", "##..##", ".####."],
    "2": [".####.", "##..##", "....##", "..###.", ".##...", "##....", "######"],
    "-": ["....", "....", "....", "####", "....", "....", "...."],
    " ": ["...", "...", "...", "...", "...", "...", "..."],
  };
  const pixels = [];
  let x = 2;
  for (const letter of "КИБЕР-БОБЁР 2") {
    const rows = glyphs[letter === "Ё" ? "Е" : letter];
    const ink = letter === "2" ? "#ffc982" : "#f9e3b4";
    if (letter === "Ё") pixels.push([x + 1, 1, ink, true], [x + 4, 1, ink, true]);
    rows.forEach((row, i) => {
      for (let dx = 0; dx < row.length; dx += 1) {
        if (row[dx] === "#") pixels.push([x + dx, i + 4, ink, !i || rows[i - 1][dx] !== "#"]);
      }
    });
    x += rows[0].length + 1;
  }
  wordmark.width = x + 1;
  const paint = wordmark.getContext("2d");
  for (const [px, py] of pixels) sceneryRect(paint, "#16182a", px, py + 1, 2, 3);
  for (const [px, py] of pixels) sceneryRect(paint, "#31283a", px - 1, py - 1, 3, 3);
  for (const [px, py, ink, highlight] of pixels) {
    sceneryRect(paint, highlight ? "#fff2cc" : ink, px, py, 1, 1);
  }
}

function drawCityApproach(viewX, viewWidth) {
  const pitStart = platforms[0].x + platforms[0].w;
  const pitEnd = platforms[1].x;
  sceneryRect(ctx, "#a57278", pitStart, GROUND + 24, pitEnd - pitStart, 152);
  sceneryRect(ctx, "#936b77", pitStart, GROUND + 44, pitEnd - pitStart, 132);
  for (let x = pitStart + 12; x < pitEnd - 48; x += 52) {
    const y = GROUND + 44 + (x % 4) * 8 + Math.floor(x % 7) * 8;
    sceneryRect(ctx, "#c78a79", x, y, 36, 4);
    sceneryRect(ctx, "#b7827a", x + 12, y + 8, 32, 4);
  }
  if (viewX + viewWidth < pitEnd) return;

  sceneryRect(ctx, "#60636c", pitEnd, 391, WORLD_W - pitEnd, GROUND - 391);
  sceneryRect(ctx, "#85817d", pitEnd, 388, WORLD_W - pitEnd, 5);
  for (let x = pitEnd; x < WORLD_W; x += 88) {
    if (x + 88 < viewX || x > viewX + viewWidth) continue;
    sceneryRect(ctx, "#545967", x, 415, 44, 4);
    sceneryRect(ctx, "#72737b", x + 40, 440, 44, 4);
    sceneryRect(ctx, "#545967", x + 40, 419, 4, 21);
  }
  for (const x of [2618, 3198, 3886, 4262]) {
    sceneryRect(ctx, "#46505b", x, 319, 5, GROUND - 319);
    sceneryRect(ctx, "#3c4654", x - 8, 316, 44, 6);
    sceneryRect(ctx, "#e7ae75", x + 19, 322, 17, 4);
    sceneryRect(ctx, "#a17c70", x + 22, 326, 11, 4);
  }
}

function drawTowerExterior() {
  const foundation = lowCeilings[0];
  const entrance = foundation.x;
  const passageTop = foundation.y + foundation.h;

  // The full facade is scenery; only the foundation and existing door are solid.
  sceneryRect(ctx, "#5c5264", entrance + 104, 84, 450, GROUND - 84);
  sceneryRect(ctx, "#45495b", entrance + 144, 44, 350, GROUND - 44);
  sceneryRect(ctx, "#414555", entrance + 208, 16, 225, 28);
  sceneryRect(ctx, "#6a6471", entrance + 144, 44, 350, 8);
  sceneryRect(ctx, "#403e50", entrance + 272, 0, 5, 22);
  for (let x = entrance + 168; x < WORLD_W; x += 56) {
    for (let y = 72; y < 360; y += 52) {
      const lit = (x + y) % 5 !== 0;
      sceneryRect(ctx, "#333847", x, y, 33, 34);
      sceneryRect(ctx, lit ? "#b78275" : "#51556a", x + 5, y + 5, 23, 23);
      sceneryRect(ctx, lit ? "#e1a77a" : "#6b6d84", x + 5, y + 5, 23, 4);
      sceneryRect(ctx, "#424255", x + 16, y + 5, 3, 23);
    }
  }

  sceneryRect(ctx, "#252932", entrance, passageTop, foundation.w, GROUND - passageTop);
  sceneryRect(ctx, "#4e515c", entrance, passageTop + 43, foundation.w, 7);
  sceneryRect(ctx, "#333742", entrance + foundation.w, 360, WORLD_W - entrance - foundation.w, GROUND - 360);
  sceneryRect(ctx, "#766675", entrance + foundation.w, 360, WORLD_W - entrance - foundation.w, 7);
  drawBossEntrance();
}

function drawBossEntrance() {
  const { x, y, w, h } = BOSS_ENTRANCE;
  const slide = clamp((state.bossEntry?.elapsed ?? 0) / 180, 0, 1);
  const inside = w - 16;
  const height = h - 8;
  sceneryRect(ctx, "#131722", x + 8, y + 8, inside, height);
  sceneryRect(ctx, "#343a4a", x + 12, y + 12, 4, height - 12);
  sceneryRect(ctx, "#595060", x + 8, GROUND - 5, inside, 5);
  const panel = Math.round(inside / 2 * (1 - slide));
  if (panel > 0) {
    sceneryRect(ctx, "#3f4757", x + 8, y + 8, panel, height);
    sceneryRect(ctx, "#333b4a", x + w - 8 - panel, y + 8, panel, height);
    if (panel >= 8) {
      sceneryRect(ctx, "#79808d", x + 8 + panel - 4, y + 11, 4, height - 11);
      sceneryRect(ctx, "#79717b", x + w - 8 - panel, y + 11, 4, height - 11);
    }
  }
  sceneryRect(ctx, "#ba885d", x, y, w, 8);
  sceneryRect(ctx, "#ba885d", x, y, 8, h);
  sceneryRect(ctx, "#946b56", x + w - 8, y, 8, h);
  sceneryRect(ctx, "#efbb80", x + (w - 32) / 2, y + 2, 32, 4);
}

function drawBackground(viewX, viewWidth) {
  drawDuskLayers(viewX, true);
  drawCityApproach(viewX, viewWidth);
  if (viewX + viewWidth >= lowCeilings[0].x) drawTowerExterior();
}

function drawPlatforms(left, viewWidth) {
  const right = left + viewWidth;
  for (const { x, y, w, h } of platforms) {
    if (x + w <= left || x >= right) continue;
    const ground = y === GROUND;
    const park = x < platforms[0].w;
    const edge = ground ? (park ? "#a5b382" : "#a8a4a0") : "#f4c38b";
    const body = ground ? (park ? "#343d3a" : "#343744") : "#353748";
    const depth = ground ? H + Math.abs(MOBILE_WORLD_Y) - y : h;
    sceneryRect(ctx, body, x, y, w, depth);
    sceneryRect(ctx, edge, x, y, w, 4);
    sceneryRect(ctx, ground && park ? "#6c7d60" : "#6c6570", x, y + 4, w, 4);
    const cell = ground ? 52 : 24;
    for (let px = x + Math.max(0, Math.floor((left - x) / cell)) * cell; px < Math.min(x + w, right); px += cell) {
      const segment = Math.min(cell, x + w - px);
      if (ground) {
        sceneryRect(ctx, park ? "#44534a" : "#484a56", px, y + 20, segment, 4);
        sceneryRect(ctx, park ? "#2b3735" : "#292f3c", px, y + 42, segment, 4);
        if (segment > 12) sceneryRect(ctx, park ? "#566451" : "#5c5865", px + 8, y + 8, 4, 6);
      } else if (segment >= 8) {
        sceneryRect(ctx, "#77747b", px + 4, y + 9, 4, 4);
      }
    }
  }
}

function drawObstacles() {
  for (const { x, y, w, h } of obstacles) {
    sceneryRect(ctx, "#292d3a", x - 5, GROUND, w + 10, 5);
    if (state.doorOpen) continue;
    const progress = state.doorSlide ?? 0;
    const drop = Math.round(h * progress * (2 - progress));
    const top = y + drop;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    sceneryRect(ctx, "#333b4b", x, top, w, h);
    sceneryRect(ctx, "#d39a67", x, top, w, 7);
    sceneryRect(ctx, "#87919c", x, top + 7, 4, h - 7);
    sceneryRect(ctx, "#252b38", x + w - 5, top + 7, 5, h - 7);
    for (let row = top + 16; row + 4 < y + h; row += 20) {
      sceneryRect(ctx, "#626b7a", x + 6, row, w - 12, 4);
    }
    if (h - drop > 18) {
      sceneryRect(ctx, "#d39a67", x + 5, top + h - 12, w - 10, 8);
      for (let bolt = x + 8; bolt + 4 < x + w - 5; bolt += 10) {
        sceneryRect(ctx, "#514853", bolt, top + h - 12, 4, 8);
      }
    }
    ctx.restore();
  }
}

function drawLowCeilings() {
  for (const { x, y, w, h } of lowCeilings) {
    const lip = y + h;
    sceneryRect(ctx, "#3b3e4e", x, y, w, h - 42);
    sceneryRect(ctx, "#74717d", x, y, 6, h - 42);
    sceneryRect(ctx, "#303341", x + w - 8, y, 8, h - 42);
    for (let row = y + 16; row < lip - 52; row += 28) {
      sceneryRect(ctx, "#484a59", x + 6, row, w - 14, 4);
      for (let brick = x + 16 + (row % 3) * 28; brick < x + w - 18; brick += 76) {
        sceneryRect(ctx, "#494b5a", brick, row - 12, 4, 12);
      }
    }
    for (let panel = x + 30; panel + 46 < x + w - 8; panel += 76) {
      sceneryRect(ctx, "#333644", panel, y + 38, 46, h - 112);
      sceneryRect(ctx, "#5d5c6e", panel, y + 38, 4, h - 112);
      sceneryRect(ctx, "#4e505f", panel + 42, y + 38, 4, h - 112);
      for (let slot = y + 55; slot < lip - 94; slot += 46) {
        sceneryRect(ctx, "#282d3a", panel + 13, slot, 20, 32);
        sceneryRect(ctx, "#555d6c", panel + 16, slot + 4, 14, 4);
        if (slot > lip - 146) sceneryRect(ctx, "#a17e6d", panel + 16, slot + 4, 10, 4);
      }
    }

    sceneryRect(ctx, "#555d6a", x, lip - 42, w, 22);
    sceneryRect(ctx, "#3b4656", x, lip - 20, w, 16);
    sceneryRect(ctx, "#a48d7b", x, lip - 42, w, 5);
    sceneryRect(ctx, "#181e29", x, lip - 4, w, 4);
    sceneryRect(ctx, "#c59a70", x, lip - 42, 9, 38);
    for (let rib = x + 30; rib + 10 < x + w; rib += 52) {
      sceneryRect(ctx, "#81848e", rib, lip - 41, 5, 37);
      sceneryRect(ctx, "#272f3d", rib + 5, lip - 41, 4, 37);
      sceneryRect(ctx, "#d9aa77", rib - 10, lip - 16, 4, 4);
      sceneryRect(ctx, "#be916e", rib - 10, lip + 4, 4, 4);
    }
    sceneryRect(ctx, "#e1b580", x + 12, lip - 11, 12, 4);
    sceneryRect(ctx, "#8c695e", x + 12, lip + 5, 12, 4);
  }
}

function drawTowerArena() {
  const viewX = WORLD_W - W;
  towerSky ??= sceneryLayer(0, paintDuskSky);
  ctx.save();
  ctx.translate(-viewX, 0);
  drawDuskLayers(viewX, false, ctx, towerSky);
  ctx.restore();

  sceneryRect(ctx, "#252532", 0, 0, W, 160);
  sceneryRect(ctx, "#535160", 0, 156, W, 14);
  sceneryRect(ctx, "#96827c", 0, 167, W, 5);
  for (let pillar = 0; pillar < W; pillar += 240) {
    sceneryRect(ctx, "#424252", pillar, 170, 28, 210);
    sceneryRect(ctx, "#77717e", pillar + 4, 170, 5, 210);
    sceneryRect(ctx, "#a08074", pillar + 9, 338, 19, 5);
    sceneryRect(ctx, "#444656", pillar + 28, 269, 212, 5);
    sceneryRect(ctx, "#80808b", pillar + 28, 269, 212, 2);
  }
  sceneryRect(ctx, "#3e4050", 0, 365, W, 15);
  sceneryRect(ctx, "#92818a", 0, 365, W, 4);
  sceneryRect(ctx, "#1a1e2a", 0, 380, W, H - 380);
  sceneryRect(ctx, "#b49a86", 0, 380, W, 5);
}

// Sprite rows face right. Each character occupies one pixel; dots are transparent.
function pixelSprite(palette, poses, pixel = 4) {
  let left = Infinity;
  let top = Infinity;
  let right = 0;
  let bottom = 0;
  for (const rows of Object.values(poses)) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        if (row[x] === ".") continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    });
  }

  const frames = {};
  for (const [name, rows] of Object.entries(poses)) {
    frames[name] = [];
    for (let y = top; y < bottom; y += 1) {
      const row = rows[y] || "";
      for (let x = left; x < Math.min(right, row.length);) {
        const ink = row[x];
        let end = x + 1;
        while (end < row.length && row[end] === ink) end += 1;
        if (ink !== ".") {
          frames[name].push([
            ink === "#" ? "#181319" : palette[ink],
            (x - left) * pixel, (y - top) * pixel, (end - x) * pixel,
          ]);
        }
        x = end;
      }
    }
  }
  return { w: (right - left) * pixel, h: (bottom - top) * pixel, pixel, frames };
}

function withPixelRows(rows, start, replacement) {
  return rows.map((row, index) => replacement[index - start] ?? row);
}

function drawPixelSprite(sprite, pose, x, y, flip, flashColor, paint = ctx) {
  const left = Math.round(x);
  const top = Math.round(y);
  for (const [color, dx, dy, width] of sprite.frames[pose]) {
    paint.fillStyle = color === flashColor ? "#fff5df" : color;
    paint.fillRect(left + (flip ? sprite.w - dx - width : dx), top + dy, width, sprite.pixel);
  }
}

const DIRECTOR_PALETTE = {
  h: "#272837", a: "#434655", l: "#b1ca78", m: "#7fa558", g: "#4c7351", e: "#ede7bf", n: "#f6e5ad",
  d: "#252d40", s: "#374663", j: "#4d6283", v: "#71879e", c: "#aaa99c", w: "#eee2ca", k: "#d0a365",
  t: "#b84655", r: "#76364d", q: "#191c2b", b: "#65526a", R: "#983449",
};
const DIRECTOR_ROWS = [
    "...........###########............",
    "..........#hhahhhhhhhh#...........",
    "..........#hahhhhhhhhh#...........",
    ".........#hh#lmmgghhh#............",
    ".........#h#llmmggmhh#............",
    ".........##l###mg#mh#.............",
    "........#llm#emggg#hh#............",
    "........#lmmmmggggg#h#............",
    ".......#lmmmgggggggh#.............",
    "........#m##mmmgmgg##.............",
    ".........##ne#mmggg##.............",
    ".........#mgggggggg#..............",
    "..........##mmmmggg##.............",
    "........####ggmmg#####............",
    ".....####jjj#ggm#jjj####..........",
    "...###jjjvj#cwww#jvjjj###.........",
    "..##sjjjjjsj#cwrtw#jsjjjjjs##.....",
    ".##jjjssjjjsj#wttw#jsjjjjsjj##....",
    "##jjjsdjjjjssj#tr#jssjjjjsjjj##...",
    "#vjjjsdjjsjsjv#tr#vjsjsjjsdjjj#...",
    "#jjjsddjssjsjv#tr#vjsjssjsdjjj#...",
    "#jjjd#jjssjsv#tr#vsjsjjjs#sjjj#...",
    "#jjd#djjsjsvs#tr#svjsjjjd#dsjj#...",
    "#jsd#djjssjvs#rt#svjssjjd#dssj#...",
    "#wcd#djjjjsvs###svjjssjd#dcww#....",
    "#llg#dsjssjsvssvjsjjsjd#ggll#.....",
    "#lmmg#dssjjsvsdjssjjsd#gmmlg#.....",
    "#lmgd##dssjjsjdsjssjd##ggmgg#.....",
    ".####..#dsssd#k#dsssd#..####......",
    "......#djjjsd###djjjsd#...........",
    "......#djjssd#.#djjjsd#...........",
    "......#djjssd#.#djsssd#...........",
    ".....#djjsdd#...#djjjsd#..........",
    ".....#djssdd#...#djsssd#..........",
    ".....#djsddd#...#dssddd#..........",
    "...###dddddd#...#dddddd##.........",
    "..#aaaaahddd#...#ddhaaaaa##.......",
    "..###########...###########.......",
];

function damagedDirectorRows(marks) {
  const damaged = DIRECTOR_ROWS.map((row) => row.split(""));
  for (const [x, y, ink] of marks) {
    for (let i = 0; i < ink.length; i += 1) {
      if (damaged[y][x + i] !== ".") damaged[y][x + i] = ink[i];
    }
  }
  return damaged.map((row) => row.join(""));
}

const DIRECTOR_SCARS = [[13, 7, "bb"], [15, 8, "b"], [5, 19, "qqj"], [4, 20, "qR"],
  [18, 19, "Rd"], [18, 20, "q"], [24, 23, "qj"], [2, 26, "b"]];
const directorWardrobe = {
  fresh: DIRECTOR_ROWS,
  scuffed: damagedDirectorRows(DIRECTOR_SCARS),
  ragged: damagedDirectorRows([...DIRECTOR_SCARS, [10, 5, "Rb"], [9, 6, "bm"], [12, 9, "Rb"],
    [10, 10, "Rn"], [22, 17, "qdj"], [22, 18, "qRd"], [21, 19, "Rqq"], [24, 20, "dRR"],
    [15, 21, "qr"], [15, 22, "qq"], [8, 24, "gRd"], [7, 25, "gmq"], [8, 26, "gRq"],
    [19, 30, "Rd"], [18, 31, "q"]]),
};

function directorDanceRows(rows, side) {
  return rows.map((row, y) => {
    const padded = "..." + row + "...";
    if (side === 0 || y < 29) return padded;
    const stride = Math.min(2, Math.floor((y - 28) / 3));
    const split = 18;
    const left = padded.slice(0, split);
    const right = padded.slice(split);
    if (stride === 0) return padded;
    const pad = ".".repeat(stride);
    return side > 0
      ? pad + left.slice(0, -stride) + right.slice(stride) + pad
      : left.slice(stride) + pad + pad + right.slice(0, -stride);
  });
}

const directorFrames = {};
for (const [look, rows] of Object.entries(directorWardrobe)) {
  directorFrames[look] = directorDanceRows(rows, 0);
  directorFrames[look + "StepA"] = directorDanceRows(rows, 1);
  directorFrames[look + "StepB"] = directorDanceRows(rows, -1);
}
const DIRECTOR = pixelSprite(DIRECTOR_PALETTE, directorFrames, 5);

function directorAppearance(boss) {
  const health = boss.hp / boss.maxHp;
  return health <= 0.33 ? "ragged" : health <= 0.68 ? "scuffed" : "fresh";
}

function drawDirector(boss, now) {
  const beat = danceBeat(boss, now);
  const hitAge = now - (boss.lastHitAt ?? -Infinity);
  const missAge = now - (boss.lastMissAt ?? -Infinity);
  const motion = reducedMotionQuery?.matches ? 0.3 : 1;
  const recoiling = hitAge < missAge && hitAge < 285;
  const striking = missAge < hitAge && missAge < 270;
  const sway = -beat.side * beat.pulse * 17;
  const recoil = recoiling ? (1 - hitAge / 285) * (18 + boss.lastHitDamage + Math.sin(hitAge / 18) * 12) : 0;
  const lunge = striking ? -Math.sin(Math.PI * missAge / 270) * 42 : 0;
  const dx = Math.round((sway + recoil + lunge) * motion / 5) * 5;
  const hop = Math.round((beat.pulse * 9 + recoil * 0.3) * motion / 5) * 5;
  const pose = striking ? "StepB" : recoiling ? "StepA" : beat.side > 0 ? "StepB" : "StepA";
  sceneryRect(ctx, "#272a38", DIRECTOR_X - 58 + dx, DIRECTOR_FLOOR - 1, 120, 4);
  drawPixelSprite(DIRECTOR, directorAppearance(boss) + pose, DIRECTOR_X - DIRECTOR.w / 2 + dx,
    DIRECTOR_FLOOR - DIRECTOR.h - hop, false,
    now < boss.hitFlashUntil - 70 ? DIRECTOR_PALETTE.l : undefined);
}

const BEAVER_PALETTE = {
  o: "#be6839", h: "#eb9a58", d: "#8b442e", s: "#582c2c",
  t: "#fff0ce", n: "#452830", k: "#34303b", b: "#ad754b", l: "#e5c68a",
};
const BEAVER_STANDING_ROWS = [
  "......######......",
  ".....#kkkkkk#.....",
  ".....#kklkkk#.....",
  "...###bbbbkk###...",
  "..#llkbbbbkkkkl##.",
  "...############...",
  ".....#ddohhhoo#...",
  "....#doohoohhoo#..",
  "....#dooooo#ohho#.",
  "....#doooohhoo##n#",
  "....#ddooohhhh###.",
  "...#dooohhohhtt#..",
  "..#ddooohhhod##...",
  ".#s#ddoohhoos#....",
  "#sds#ddooooso#....",
  "#dsds#ddddds##....",
  ".######doo#ooh#...",
  "......#########...",
];
const BEAVER_CROUCH_ROWS = [
  ".......#####......",
  "......#klkkk#.....",
  "...###bbkkk####...",
  "...#lbbbbkkkkkl#..",
  "....############..",
  "......#dohhhhoo#..",
  "...###dooooo#oho#.",
  "..#sdddoohhoo##n#.",
  ".#sdsoooohhhho###.",
  "#sdss#dddoohhtt#..",
  "################..",
];
const BEAVER_HATLESS_ROWS = [
  "..................",
  "..................",
  ".......##.........",
  "......#od#..##....",
  "......#hd###ho#...",
  ".....#ohhoo###....",
];
const BEAVER_LOW_HATLESS_ROWS = [
  "..................",
  "..................",
  ".......##...##....",
  "......#od###ho#...",
  ".....#ddohhho##...",
];

function beaverSprite(poses, hatless, mouth, mouthRow) {
  const frames = {};
  for (const [name, rows] of Object.entries(poses)) {
    frames[name] = rows;
    frames[name + "Bare"] = withPixelRows(rows, 0, hatless);
    frames[name + "Open"] = withPixelRows(rows, mouthRow, mouth);
    frames[name + "OpenBare"] = withPixelRows(frames[name + "Open"], 0, hatless);
  }
  return pixelSprite(BEAVER_PALETTE, frames);
}

const BEAVER_STANDING_SPIN = withPixelRows(BEAVER_STANDING_ROWS, 6, [
  ".....#hhodddo#....",
  "....#hhooooood#...",
  "....#hooooodood#..",
  "....#hooooddodd#..",
  "....#hdooddod##...",
  "...#hhoooddod#....",
  "..#hohoooddod#....",
  "..#oo#oooddood#...",
  "..#oo#ddoddoos#...",
  "...#sdddoood##....",
  "..#####od#ooh#....",
  "....##########....",
]);
const BEAVER_CROUCH_SPIN = withPixelRows(BEAVER_CROUCH_ROWS, 5, [
  ".....#hhooodd#....",
  "....#hooooddod#...",
  "...#hoooodoodd#...",
  "...#hoodooddod#...",
  "..#oo#sdddoos#....",
  "...############...",
]);

const BEAVER_STANDING = beaverSprite({
  idle: BEAVER_STANDING_ROWS,
  stepA: withPixelRows(BEAVER_STANDING_ROWS, 13, [".#s#ddoohhoos#....","#sds#ddooooso#....","#dsds#dddddd##....",".#######so#ooh#...","......#####..####."]),
  stepB: withPixelRows(BEAVER_STANDING_ROWS, 13, ["..#s#ddohhoos#....",".#sd#ddooooso#....","##sds#ddddds#.....","#ds#####ooh###....",".##..##########..."]),
  air: withPixelRows(BEAVER_STANDING_ROWS, 13, [".#s#ddoohhoos#....","#sds#ddooohso#....","#dsds#ddo#hh##....",".######do####.....","......#####......."]),
  throw: withPixelRows(BEAVER_STANDING_ROWS, 12, [
    "..#ddooohh#ohh#...",
    ".#s#ddoohh#hh##...",
    "#sds#ddoooh##.....",
  ]),
  windup: withPixelRows(BEAVER_STANDING_ROWS, 13, [
    "....#ddoohhoos#...",
    "...#ddooohhos#....",
    "...#sdddooos##....",
    "..#####doo#oh#....",
    "......########....",
  ]),
  spin: BEAVER_STANDING_SPIN,
  spinRecover: withPixelRows(BEAVER_STANDING_SPIN, 13, [
    "...#hhoooddos#....",
  "...#dddooood##....",
  "..#sdddoddoo#.....",
  "..####d#ooh##.....",
  "...#########......",
  ]),
}, BEAVER_HATLESS_ROWS, ["....#doooohhoo##n#","....#ddooohhhh###.","...#dooohhott#####"], 9);

const BEAVER_CROUCHING = beaverSprite({
  idle: BEAVER_CROUCH_ROWS,
  stepA: withPixelRows(BEAVER_CROUCH_ROWS, 9, [
    "#sdss#dddoohhtt#..",
    ".#####..#########.",
  ]),
  stepB: withPixelRows(BEAVER_CROUCH_ROWS, 9, [
    "#sdss#dddohhhtt#..",
    "###########..###..",
  ]),
  windup: withPixelRows(BEAVER_CROUCH_ROWS, 6, [
    "....##doohhho##...",
    "...#ddoohhoo##n#..",
    "...#ddoooohhho##..",
    "...#s#dddohhtt#...",
    "....############..",
  ]),
  spin: BEAVER_CROUCH_SPIN,
  spinRecover: withPixelRows(BEAVER_CROUCH_SPIN, 9, [
    "..#oo#dddodos#....",
  "..############....",
  ]),
}, BEAVER_LOW_HATLESS_ROWS, ["..#sdddoohhoo##n#.",".#sdsoooohhhho###.","#sdss#dddoot######"], 7);

const FEDORA = pixelSprite(BEAVER_PALETTE, { idle: BEAVER_STANDING_ROWS.slice(0, 6) }, 3);

const player = {
  x: 120,
  y: GROUND - BEAVER_STANDING.h,
  w: BEAVER_STANDING.w,
  h: BEAVER_STANDING.h,
  standingH: BEAVER_STANDING.h,
  crouchingH: BEAVER_CROUCHING.h,
  vx: 0,
  vy: 0,
  facing: 1,
  grounded: false,
  hp: 100,
  ammo: 3,
  invulnerableUntil: 0,
  lockedUntil: 0,
  spitUntil: 0,
  throwUntil: 0,
  slam: false,
  crouching: false,
  jumpsUsed: 0,
  lastDownAt: -1000,
  dropThroughUntil: 0,
};

function drawBeaver(actor, pose, open, hatOn, flashColor) {
  const sprite = actor.crouching ? BEAVER_CROUCHING : BEAVER_STANDING;
  const frame = pose + (open ? "Open" : "") + (hatOn ? "" : "Bare");
  drawPixelSprite(sprite, frame, actor.x, actor.y, actor.facing < 0, flashColor);
}

function drawPlayer(now) {
  if (now < player.invulnerableUntil && Math.floor(now / 70) % 2 === 0) return;
  const tail = state.attacks.find((attack) => attack.kind === "tail");
  if (tail) {
    drawBeaverTailAttack(player, tail, !state.hat);
    return;
  }
  const slamImpact = state.attacks.some((attack) => attack.kind === "slam" && attack.age < 110);
  let pose = "idle";
  if (!player.crouching && now < player.throwUntil) pose = "throw";
  else if (!player.crouching && (!player.grounded || slamImpact)) pose = "air";
  else if (Math.abs(player.vx) > 25) pose = Math.floor(now / (player.crouching ? 140 : 95)) % 2 ? "stepA" : "stepB";
  drawBeaver(player, pose, now < player.spitUntil, !state.hat);
}

const ENEMY_ART = {
  shield: {
    accent: "g",
    palette: { g: "#ffda55", y: "#d68c28", d: "#803d2a", h: "#ffd495", s: "#ed9b64", m: "#a8a29b" },
    rows: [
      "..................",
      ".....######.......",
      "....##dddd##......",
      "...##dggggg##.....",
      "...#ddshhhss#.....",
      "...#ddsh#hs#......",
      "..##dd#ssh##......",
      ".##yyyd####.####..",
      ".#yygghshs###gm#..",
      "##yyggsshs##mmy##.",
      "#dyyygyd#ss#mm#g#.",
      "#dyydgyyd###mmm##.",
      ".#dddgyyy#####g#..",
      ".##dyyygyyd#####..",
      "..##d###d###.#d#..",
      "...#ss#.##s#.#d#..",
      "...####..#######..",
    ],
  },
  sprinter: {
    accent: "r",
    palette: { r: "#e44948", d: "#792a39", b: "#5e7699", i: "#c5e4f0", s: "#ed9a73", h: "#f5ce89" },
    rows: [
      "..................",
      "...........##.....",
      "..........#i#.....",
      "........##ii#.....",
      ".......#bbiib##...",
      ".......#biiiii##..",
      ".......###s#s##...",
      ".....###b#sshh#...",
      "...###r#b##hhh#...",
      ".###rr#bii###h#...",
      ".#drrr#bibbr###...",
      "..##d#rddbbrs##...",
      "....##rrr##s##....",
      ".....###rr###.....",
      "......#dd#r#......",
      "......#rr#r##.....",
      "......#######.....",
    ],
  },
  high: {
    accent: "c",
    palette: { c: "#64b7e0", b: "#226ba7", d: "#20405f", s: "#8ca392", h: "#e5e7b9", y: "#ffc74c" },
    rows: [
      "..................",
      "..................",
      "..................",
      "......###.........",
      ".....#dd#.........",
      "....#dd#ss#####...",
      "....#d#shhs#hhh###",
      "....##ssshhhhhhs#.",
      "....#ssshh#######.",
      "...##cchhhh#......",
      "...#ddccb##.......",
      "..##sbccyy#.......",
      ".#dssdbbyy#.......",
      "##dssdbby#........",
      "#ds#sdd###........",
      "##s#dd##..........",
      ".#####............",
    ],
  },
  rookie: {
    accent: "i",
    palette: { i: "#f4ead4", s: "#db997a", m: "#a5a9ad", d: "#535c70" },
    rows: [
      "..................",
      ".........#........",
      "........#i#.......",
      ".......#mi#.......",
      "......#dmi##......",
      ".....#dmiii##.....",
      ".....####ii###....",
      ".....#dm#s#s#.....",
      ".....#dm#sss#.....",
      "....##mmm#######..",
      "...#dmdmm#iiiim#..",
      "...#dmdm#miimmi#..",
      "...#dmdm#mmiimi#..",
      "....#dmm#mmiim#...",
      ".....###d#iim#....",
      "......#d###m#.....",
      "......#######.....",
    ],
  },
};

const SPRINTER_RUN_ROWS = [
  [
    "...###rrr###......",
    "..##rr###dr##.....",
    ".##rd##..##rr#....",
    ".####.....#####...",
  ],
  [
    "......##rr###.....",
    "......#rr#dr##....",
    "....###r##.#rr##..",
    "....####...#####..",
  ],
];
const PIKE_OPEN_JAW_ROWS = [
  "....##ssshh#######",
  "....#ssshh#hhhhh##",
];

const ENEMY_POSES = {
  shield: {
    stepA: withPixelRows(ENEMY_ART.shield.rows, 14, ["..##d###d###.#d#..","..##s#..#ss#.#d#..","..#####.########.."]),
    stepB: withPixelRows(ENEMY_ART.shield.rows, 14, ["...#d###d###.#d#..","...#ss#..##s##d#..","...########.####.."]),
    windup: withPixelRows(ENEMY_ART.shield.rows, 0, [
      ".............####.",
      ".....######..#mg#.",
      "....##dddd##.#mg##",
      "...##dggggg###mmg#",
      "...#ddshhhss###d##",
      "...#ddsh#hs#.#d#..",
      "..##dd#ssh##.#d#..",
      ".##yyyd#####hhd#..",
      ".#yygghshs#ss###..",
      "##yyggsshs#.#d#...",
      "#dyyygyd#ss##d#...",
      "#dyydgyyd###d#....",
      ".#dddgyyy#..##....",
      ".##dyyygyyd##.....",
      "..##d###d###......",
      "...#ss#.##s#......",
      "...####..####.....",
    ]),
    attack: withPixelRows(ENEMY_ART.shield.rows, 7, [".##yyyd#####......",".#yygghshss##.....","##yyggsshs###.....","#dyyygyd#ss###....","#dyydgyyd##dd###..",".#dddgyyy#..#dd###",".##dyyygyyd###mmg#","..##d###d###.#mg##","...#ss#.##s###mg#.","...####..########."]),
  },
  sprinter: {
    stepA: withPixelRows(ENEMY_ART.sprinter.rows, 13, SPRINTER_RUN_ROWS[0]),
    stepB: withPixelRows(ENEMY_ART.sprinter.rows, 13, SPRINTER_RUN_ROWS[1]),
    windup: withPixelRows(ENEMY_ART.sprinter.rows, 0, ["..................","...........##.....","..........#i#.....","........##ii#.....",".......#bbiib##...",".....###biiiii##..","...###r###s#s##...","..##rr#b##sshh#...",".#drrr#bii#hhh#..."]),
    dashA: withPixelRows(withPixelRows(ENEMY_ART.sprinter.rows, 0, ["..................",".............#....","............#i#...","...........#ii#...",".........##biib##.","......####biiiii##","...###r#b###s#s###","..##rr#bii##sshh##",".#drr#bibbr##hhh#."]), 13, SPRINTER_RUN_ROWS[0]),
    dashB: withPixelRows(withPixelRows(ENEMY_ART.sprinter.rows, 0, ["..................",".............#....","............#i#...","...........#ii#...",".........##biib##.","......####biiiii##","...###r#b###s#s###","..##rr#bii##sshh##",".#drr#bibbr##hhh#."]), 13, SPRINTER_RUN_ROWS[1]),
  },
  high: {
    fin: withPixelRows(ENEMY_ART.high.rows, 12, [".#dssdbbyy#.......","#ddssdbby#........","#ds#sdd###........",".#s#dd##..........","..####............"]),
    windup: withPixelRows(ENEMY_ART.high.rows, 7, PIKE_OPEN_JAW_ROWS),
    attack: withPixelRows(ENEMY_ART.high.rows, 6, ["....#d#shhs#hh###.","....##ssshh#####..","....#sssh##dddd###","...##cchh#hhhhh##."]),
  },
  rookie: {
    stepA: withPixelRows(ENEMY_ART.rookie.rows, 14, [".....###d#iim#....",".....#dd###m#.....",".....####.####...."]),
    stepB: withPixelRows(ENEMY_ART.rookie.rows, 14, [".....###d#iim#....",".......#####m#....",".....#####.####..."]),
    attack: withPixelRows(ENEMY_ART.rookie.rows, 8, [".....#dm#sss###...","....##mmm###i####.","...#dmdmmm#iiiim#.","...#dmdmmm#miimmi#","...#dmdm###mmiimi#","....#dmmd##mmiim#.",".....###dd#miim#..","......#d###mm#....","......########...."]),
  },
};

const ENEMY_SPRITES = Object.fromEntries(Object.entries(ENEMY_ART).map(([kind, { palette, rows }]) => [
  kind, pixelSprite(palette, { idle: rows, ...ENEMY_POSES[kind] }),
]));

function enemyPose(enemy, now) {
  const moving = enemy.grounded && Math.abs(enemy.vx) > 20;
  const attacking = now < enemy.attackUntil;
  const warning = now < enemy.warningUntil;
  const step = Math.floor(now / 120) % 2 ? "stepA" : "stepB";

  switch (enemy.kind) {
    case "shield": return attacking ? "attack" : warning ? "windup" : moving ? step : "idle";
    case "sprinter":
      if (warning) return "windup";
      if (moving && now < enemy.dashUntil) return Math.floor(now / 70) % 2 ? "dashA" : "dashB";
      return attacking ? "dashA" : moving ? step : "idle";
    case "high": return attacking ? "attack" : warning ? "windup" : Math.floor(now / 190) % 2 ? "fin" : "idle";
    case "rookie": return attacking ? "attack" : moving ? step : "idle";
  }
  return "idle";
}

function drawEnemies(now) {
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const sprite = ENEMY_SPRITES[enemy.kind];
    const art = ENEMY_ART[enemy.kind];
    const color = art.palette[art.accent];
    const warning = now < enemy.warningUntil;
    const flash = now < enemy.hitUntil;
    const flip = enemy.kind === "sprinter" ? enemy.facing < 0 : !enemy.passive && (Math.abs(enemy.vx) > 20 && enemy.grounded && !flash
      ? enemy.vx < 0
      : player.x + player.w / 2 < enemy.x + enemy.w / 2);
    drawPixelSprite(sprite, enemyPose(enemy, now), enemy.x, enemy.y, flip, flash ? color : undefined);
    if (warning) {
      ctx.strokeStyle = "#f4ecd5";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, Math.max(enemy.w, enemy.h) / 2 + 6 + Math.sin(now / 35) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(10,10,12,.8)";
    ctx.fillRect(enemy.x, enemy.y - 9, enemy.w, 4);
    ctx.fillStyle = flash ? "#ffffff" : color;
    ctx.fillRect(enemy.x, enemy.y - 9, enemy.w * (enemy.hp / enemy.maxHp), 4);
  }
}

function drawBeaverTailAttack(actor, attack, hatOn, blockAtDoor = true) {
  const { x, y, reach, direction } = tailStrike(actor, attack, blockAtDoor);
  const sprite = actor.crouching ? BEAVER_CROUCHING : BEAVER_STANDING;
  const pixel = sprite.pixel;
  const bodyX = Math.round(actor.x);
  const bodyY = Math.round(actor.y);
  const rootX = bodyX + actor.w / 2 + direction * pixel * 4;
  const rootY = bodyY + Math.floor((y - actor.y) / pixel) * pixel;
  const columns = reach > 0 ? Math.max(0, Math.floor((reach + direction * (x - rootX)) / pixel)) : 0;
  const swing = attack.age < 55 ? -pixel : attack.age > 115 ? pixel : 0;
  const paddle = [2, 2, 3, 3, 4, 5, 6, 7, 7, 7, 7, 6, 5, 4, 3, 2];
  for (let column = 0; column < columns; column += 1) {
    const profile = Math.min(paddle.length - 1, Math.floor(column * paddle.length / columns));
    const height = Math.min(paddle[profile], Math.floor((columns + 2) / 2));
    const tip = column === columns - 1;
    const cells = tip ? Math.min(2, height) : height;
    const left = direction > 0 ? rootX + column * pixel : rootX - (column + 1) * pixel;
    const center = rootY + (column > 1 ? swing : 0);
    const top = Math.min(bodyY + sprite.h - cells * pixel, center - Math.floor(cells / 2) * pixel);
    sceneryRect(ctx, "#181319", left, top, pixel, cells * pixel);
    if (cells > 2) {
      sceneryRect(ctx, BEAVER_PALETTE.s, left, top + pixel, pixel, (cells - 2) * pixel);
      if (cells >= 5) sceneryRect(ctx, BEAVER_PALETTE.d, left, top + pixel, pixel, 2 * pixel);
    }
  }
  const turned = attack.age >= 15 && attack.age < 182;
  const pose = !turned ? "windup" : attack.age < 115 ? "spin" : "spinRecover";
  drawBeaver({ ...actor, facing: turned ? -direction : direction }, pose, false, hatOn);
}

function drawAttacks() {
  for (const attack of state.attacks) {
    if (attack.kind !== "slam") continue;
    const radius = 105 * Math.min(1, attack.age / 90);
    ctx.strokeStyle = `rgba(240,208,108,${1 - attack.age / attack.duration})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(attack.x, attack.y, radius, 18, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPickups() {
  for (const pickup of state.pickups) {
    const pulse = 1 + Math.sin(pickup.age / 120) * 0.08;
    const cx = pickup.x + pickup.w / 2;
    const cy = pickup.y + pickup.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#d74742";
    ctx.fillRect(-9, -4, 18, 10);
    ctx.fillRect(-5, -8, 10, 18);
    ctx.fillStyle = "#ffe1c2";
    ctx.fillRect(-2, -6, 4, 14);
    ctx.fillRect(-7, -1, 14, 4);
    ctx.restore();
  }
}

const projectileSprites = new Map();

function projectileSprite(radius, hostile) {
  const key = `${radius}:${hostile}`;
  if (projectileSprites.has(key)) return projectileSprites.get(key);

  const center = Math.ceil(radius * 2.8);
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = center * 2;
  const paint = sprite.getContext("2d");
  const glow = hostile ? "255,104,75" : "104,255,164";
  const halo = paint.createRadialGradient(center, center, radius * 0.6, center, center, center);
  halo.addColorStop(0, `rgba(${glow},.88)`);
  halo.addColorStop(0.42, `rgba(${glow},.36)`);
  halo.addColorStop(1, `rgba(${glow},0)`);
  sceneryRect(paint, halo, 0, 0, sprite.width, sprite.height);

  function disk(ink, size, offset = 0) {
    paint.fillStyle = ink;
    paint.beginPath();
    paint.arc(center + offset, center + offset, size, 0, Math.PI * 2);
    paint.fill();
  }
  disk(hostile ? "#6a303e" : "#274e51", radius);
  disk(hostile ? "#ff8e69" : "#b9f581", radius - 1.5);
  disk(hostile ? "#fff2cc" : "#f2ffdc", radius * 0.43, -1.5);
  projectileSprites.set(key, sprite);
  return sprite;
}

function drawProjectiles() {
  for (const [shots, hostile] of [[state.projectiles, false], [state.enemyProjectiles, true]]) {
    for (const shot of shots) {
      const sprite = projectileSprite(shot.r, hostile);
      ctx.drawImage(sprite, shot.x - sprite.width / 2, shot.y - sprite.height / 2);
    }
  }
}

function drawEnemyAreas() {
  for (const area of state.enemyAreas) {
    const alpha = Math.max(0, 1 - area.age / area.duration);
    ctx.fillStyle = `rgba(218,63,48,${alpha * 0.2})`;
    ctx.strokeStyle = `rgba(255,219,126,${alpha})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(area.x, area.y, area.radius, 22, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHat(now) {
  if (!state.hat) return;
  const hat = state.hat;
  ctx.save();
  ctx.translate(hat.x, hat.y);
  ctx.rotate((now / 70) * hat.direction);
  drawPixelSprite(FEDORA, "idle", -FEDORA.w / 2, -FEDORA.h / 2, hat.direction < 0);
  ctx.restore();
}

function drawParticles() {
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function circleRectOverlap(circle, rect) {
  const x = clamp(circle.x, rect.x, rect.x + rect.w);
  const y = clamp(circle.y, rect.y, rect.y + rect.h);
  return (circle.x - x) ** 2 + (circle.y - y) ** 2 <= circle.r ** 2;
}

function lineIntersectsRect(x1, y1, x2, y2, rect) {
  let tMin = 0;
  let tMax = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks = [
    [-dx, x1 - rect.x],
    [dx, rect.x + rect.w - x1],
    [-dy, y1 - rect.y],
    [dy, rect.y + rect.h - y1],
  ];
  for (const [p, q] of checks) {
    if (p === 0 && q < 0) return false;
    if (p === 0) continue;
    const ratio = q / p;
    if (p < 0) tMin = Math.max(tMin, ratio);
    else tMax = Math.min(tMax, ratio);
    if (tMin > tMax) return false;
  }
  return true;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function approach(value, target, amount) {
  if (value < target) return Math.min(target, value + amount);
  return Math.max(target, value - amount);
}

function random(min, max) {
  return min + Math.random() * (max - min);
}

function frame(time) {
  const dt = clamp((time - state.lastTime) / 1000, 0, 0.033);
  state.lastTime = time;
  syncBossTimeline(time);
  if (!document.hidden) {
    if (state.openingAt !== null && time - state.openingAt >= OPENING_DURATION) {
      finishPrologueStart(time);
    } else {
      update(dt, time);
    }
    if (!state.running && state.mode === "boss" && state.boss?.defeated) updateParticles(dt);
  }
  updateSoundtrack(time);
  updateContextHint(time);
  draw(time);
  pressed.clear();
  requestAnimationFrame(frame);
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  else await document.exitFullscreen?.();
}

function pauseGame() {
  if (!state.running || ui.defeat.open || ui.victory.open) return;
  state.running = false;
  const now = performance.now();
  syncBossTimeline(now);
  clearInputState();
  ui.pause.showModal();
  updateSoundtrack(now);
}

function resumeGame() {
  if (ui.pause.open) ui.pause.close();
  ensureAudio();
  state.running = true;
  state.lastTime = performance.now();
  syncBossTimeline(state.lastTime);
  updateSoundtrack(state.lastTime);
}

document.getElementById("newGameButton").addEventListener("click", startNewGame);
document.getElementById("storyContinueButton").addEventListener("click", startNewGame);
document.getElementById("storyBackButton").addEventListener("click", showStartScreen);
document.getElementById("gameFullscreenButton").addEventListener("click", toggleFullscreen);
document.getElementById("pauseButton").addEventListener("click", pauseGame);
document.getElementById("controlsSettingsButton").addEventListener("click", startControlEdit);
document.getElementById("controlsDoneButton").addEventListener("click", finishControlEdit);
document.getElementById("controlsResetButton").addEventListener("click", resetControlLayout);
document.getElementById("resumeButton").addEventListener("click", resumeGame);
document.getElementById("pauseRestartButton").addEventListener("click", () => {
  ui.pause.close();
  resetWorld(false);
  state.running = true;
  state.lastTime = performance.now();
});
document.getElementById("retryButton").addEventListener("click", () => {
  ui.defeat.close();
  resetWorld(true);
  state.running = true;
  state.lastTime = performance.now();
});
document.getElementById("restartButton").addEventListener("click", () => {
  ui.defeat.close();
  resetWorld(false);
  state.running = true;
  state.lastTime = performance.now();
});
document.getElementById("victoryRestartButton").addEventListener("click", () => {
  ui.victory.close();
  startCampaignPrologue();
});
function finishVictory() {
  ui.victory.close();
  showStartScreen();
}
document.getElementById("victoryMenuButton").addEventListener("click", finishVictory);

function bindTouchActivation(id, handler) {
  const element = document.getElementById(id);
  element.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch") return;
    event.preventDefault();
    handler();
  }, { passive: false });
}

bindTouchActivation("newGameButton", startNewGame);
bindTouchActivation("storyContinueButton", startNewGame);
bindTouchActivation("storyBackButton", showStartScreen);
bindTouchActivation("gameFullscreenButton", toggleFullscreen);
bindTouchActivation("pauseButton", pauseGame);
bindTouchActivation("controlsSettingsButton", startControlEdit);
bindTouchActivation("controlsDoneButton", finishControlEdit);
bindTouchActivation("controlsResetButton", resetControlLayout);
bindTouchActivation("resumeButton", resumeGame);
bindTouchActivation("pauseRestartButton", () => {
  if (ui.pause.open) ui.pause.close();
  resetWorld(false);
  state.running = true;
  state.lastTime = performance.now();
});
bindTouchActivation("retryButton", () => {
  if (ui.defeat.open) ui.defeat.close();
  resetWorld(true);
  state.running = true;
  state.lastTime = performance.now();
});
bindTouchActivation("restartButton", () => {
  if (ui.defeat.open) ui.defeat.close();
  resetWorld(false);
  state.running = true;
  state.lastTime = performance.now();
});
bindTouchActivation("victoryRestartButton", () => {
  if (ui.victory.open) ui.victory.close();
  startCampaignPrologue();
});
bindTouchActivation("victoryMenuButton", finishVictory);

document.querySelectorAll(".touch-button").forEach((button) => {
  const code = button.dataset.code;
  const action = button.dataset.action;
  const release = () => {
    if (code) {
      activeTouchCodes.delete(code);
      releaseInput(code);
    }
    button.classList.remove("is-pressed");
  };

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (controlsEditing) {
      draggedControl = button;
      button.setPointerCapture?.(event.pointerId);
      setControlPosition(button, event.clientX, event.clientY);
      button.classList.add("is-pressed");
      return;
    }
    ensureAudio();
    button.setPointerCapture?.(event.pointerId);
    if (action === "slam") mobileSlamAttack();
    if (code) {
      activeTouchCodes.add(code);
      pressInput(code);
    }
    button.classList.add("is-pressed");
  });
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("contextmenu", (event) => event.preventDefault());
});

window.addEventListener("pointermove", (event) => {
  if (!controlsEditing || !draggedControl) return;
  event.preventDefault();
  setControlPosition(draggedControl, event.clientX, event.clientY);
}, { passive: false });

window.addEventListener("pointerup", () => {
  if (!draggedControl) return;
  draggedControl.classList.remove("is-pressed");
  draggedControl = null;
});

document.querySelectorAll("button, canvas, #game-root, .hud").forEach((element) => {
  element.setAttribute("draggable", "false");
  element.setAttribute("unselectable", "on");
  element.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") event.preventDefault();
  }, { passive: false });
  element.addEventListener("touchstart", (event) => {
    event.preventDefault();
  }, { passive: false });
});

["contextmenu", "selectstart", "dragstart"].forEach((eventName) => {
  window.addEventListener(eventName, (event) => event.preventDefault(), { passive: false });
});

for (const eventName of ["touchstart", "touchmove"]) {
  document.addEventListener(eventName, (event) => {
    if (!ui.story.contains(event.target) && !event.target.closest?.(".music-setting")) {
      event.preventDefault();
    }
  }, { passive: false });
}

window.addEventListener("blur", clearInputState);
window.addEventListener("keydown", keyDown);
window.addEventListener("keyup", keyUp);
document.addEventListener("visibilitychange", () => {
  state.lastTime = performance.now();
  syncBossTimeline(state.lastTime);
  if (document.hidden) {
    clearInputState();
    stopSoundtrack();
  }
});

applyControlLayout();
initializeMusicSetting();
resetWorld(false);
drawStartWordmark();
draw(performance.now());
requestAnimationFrame(frame);
