const canvas = document.getElementById("game");
const W = canvas.width;
const H = canvas.height;
const sceneCanvas = document.createElement("canvas");
sceneCanvas.width = W;
sceneCanvas.height = H;
const ctx = sceneCanvas.getContext("2d", { alpha: false });
const display = canvas.getContext("2d", { alpha: false });
ctx.imageSmoothingEnabled = false;

let displayRatio = 0;
function fitDisplay() {
  const { width, height } = canvas.getBoundingClientRect();
  displayRatio = window.devicePixelRatio || 1;
  const pixelsWide = Math.max(1, Math.round(width * displayRatio));
  const pixelsHigh = Math.max(1, Math.round(height * displayRatio));
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
  display.imageSmoothingEnabled = false;
}
window.addEventListener("resize", fitDisplay);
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
const ARRIVAL_MS = 780;
const OFFICE_CRAWL_MS = 3080;
const GATE_SLIDE_MS = 430;
const BOSS_NOTE_TRAVEL = 1400;
const BOSS_HIT_WINDOW = 170;
const BOSS_BEAT_MS = 400;
const BOSS_COUNT_IN_BEATS = 6;
const BOSS_PHRASE_STEPS = 32;
const BOSS_INTRO_STEPS = BOSS_COUNT_IN_BEATS * 4;
const BOSS_HOLD_GRACE = 85;
const BOSS_HP = 340;
const KNOCKOUT_BEATS = {
  player: { collapse: 135, land: 390, result: 1470, travel: [0, 8, 15] },
  boss: { collapse: 225, land: 580, result: 2360, travel: [0, 11, 28] },
};
const DIRECTOR_X = W - 200;
const DIRECTOR_FLOOR = 380;
const BOSS_HERO_X = 185;
const TAIL_ATTACK_DURATION = 190;
const BASE_EXIT = { x: W - 151, y: DIRECTOR_FLOOR - 143, w: 112, h: 143 };
const BASE_STAGE = {
  name: "База в вулкане", width: W, spawnX: 90,
  platforms: [{ x: 0, y: DIRECTOR_FLOOR, w: W, h: H - DIRECTOR_FLOOR }],
  obstacles: [], lowCeilings: [], enemyPlan: [],
};
const STAGE_CARDS = [
  ["Пролог", "start"], ["Башня", "tower"], ["Директор", "boss"],
  ["Вентиляция", "vent"], ["Крыша · Заслон 1", "roof", 0], ["Крыша · Заслон 2", "roof", 1],
  ["Крыша · Заслон 3", "roof", 2], ["Секретный проход", "secret"], ["Техно-ниндзя", "pilot"],
  ["Погоня", "flight"], ["Жерло вулкана", "descent"], ["Трёхглавый пёс", "hound"], ["База", "base"],
];

const ui = {
  start: document.getElementById("startScreen"),
  story: document.getElementById("storyScreen"),
  hud: document.getElementById("hud"),
  levelLabel: document.getElementById("levelLabel"),
  hint: document.getElementById("gameHint"),
  hintTitle: document.getElementById("gameHintTitle"),
  hintKeys: document.getElementById("gameHintKeys"),
  hpBar: document.getElementById("healthBar"),
  hpText: document.getElementById("healthText"),
  ammo: document.getElementById("ammoText"),
  ammoMeter: document.getElementById("ammoMeter"),
  roofCard: document.getElementById("roofCard"),
  roofCardNumber: document.getElementById("roofCardNumber"),
  pause: document.getElementById("pauseDialog"),
  bossBriefing: document.getElementById("bossBriefing"),
  stagePicker: document.getElementById("stagePicker"),
  musicEnabled: document.getElementById("musicEnabled"),
  defeat: document.getElementById("defeatDialog"),
  victory: document.getElementById("victoryDialog"),
};

const mobileLandscapeQuery = window.matchMedia?.("(hover: none) and (pointer: coarse) and (orientation: landscape)");
const portraitQuery = window.matchMedia?.("(hover: none) and (pointer: coarse) and (orientation: portrait)");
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
  { centerX: 1057, spawnBottom: GROUND, kind: "sprinter", hp: 1, behavior: "dash", arenaMin: 0, arenaMax: 1740 },
  { centerX: 1345, spawnBottom: 285, kind: "rookie", hp: 2, passive: true, dropsHealth: true, behavior: "guard", arenaMin: 1250, arenaMax: 1440 },
  { centerX: 2822, spawnBottom: 180, kind: "high", hp: 2, ranged: true, behavior: "crouchShooter", activationX: 1680, deactivationX: 2920, arenaMin: 2730, arenaMax: 2910 },
  { centerX: 2987, spawnBottom: GROUND, kind: "shield", hp: 5, armored: true, behavior: "heavy", gatekeeper: true, activationX: 2700, deactivationX: 3300, arenaMin: 2780, arenaMax: 3240 },
  { centerX: 3722, spawnBottom: 430, kind: "high", hp: 2, ranged: true, dropsHealth: true, behavior: "turret", gatekeeper: true, arenaMin: 3650, arenaMax: 3835 },
  { centerX: 4127, spawnBottom: GROUND, kind: "sprinter", hp: 1, behavior: "dash", arenaMin: 2570, arenaMax: 4420 },
];
const PROLOGUE_STAGE = { name: "Пролог", width: WORLD_W, spawnX: 120, platforms, obstacles, lowCeilings, enemyPlan };
const TOWER_TOP = -744;
const TOWER_EXIT = { x: 830, y: TOWER_TOP - 98, w: 86, h: 98 };
const TOWER_ENTRY = { x: 18, y: 374, w: 90, h: 96 };
const TOWER_LEDGE_DATA = [
  [134, 338, 224], [350, 185, 202], [545, 67, 174, 45],
  [303, -94, 185], [96, -207, 204], [316, -361, 174, 42],
  [511, -485, 216], [304, -641, 205], [537, TOWER_TOP, 423],
];
const TOWER_STAGE = {
  name: "Подъём по башне", width: W, spawnX: 88, ceiling: TOWER_TOP - 290,
  platforms: [{ x: 0, y: GROUND, w: W, h: 70 }, ...TOWER_LEDGE_DATA.map(([x, y, w, travel]) => ({ x, y, w, h: 18, baseX: x, travel }))],
  obstacles: [], lowCeilings: [],
  enemyPlan: TOWER_LEDGE_DATA.map(([x, y, w], i) => ({
    centerX: x + w * (i % 2 ? 0.64 : 0.42), spawnBottom: y,
    kind: "rookie", hp: 2, behavior: "patrol", facing: i % 2 ? -1 : 1,
    arenaMin: x + 5, arenaMax: Math.min(x + w - 5, y === TOWER_TOP ? TOWER_EXIT.x - 19 : W),
    dropsHealth: i === 2 || i === 5 || i === 7,
  })),
};
const PILOT_ARENA_X = 5000;
const PILOT_TRIGGER_X = PILOT_ARENA_X + 140;
const PILOT_HERO_X = 235;
const PILOT_CENTER_X = 685;
const PILOT_REAR_VIEW_X = PILOT_ARENA_X + 210;
const PILOT_REAR_HERO_X = 711;
const PILOT_APPROACH_MS = 1170;
const ROOF_EXIT = PILOT_ARENA_X + 977;
const ROOF_WIDTH = ROOF_EXIT + 353;
const ROOF_HATCH = { x: 26, y: 397, w: 98, h: 73 };
const SECRET_ROOF_HATCH = { x: 5816, y: 395, w: 86, h: 75 };
const SECRET_DROP = { x: 3100, y: 570, w: 350 };
const SECRET_ENTRY = { x: 29, y: 374, w: 88, h: 96 };
const SECRET_EXIT = { x: 1480, y: 368, w: 92, h: 102 };
const SECRET_CONSOLE = 295;
const SECRET_PATTERN = [1, 3, 2, 0, 1];
const SECRET_PADS = [
  { x: 474, color: "#7bcac3", pitch: 62 },
  { x: 642, color: "#f0bf75", pitch: 65 },
  { x: 810, color: "#a1ace2", pitch: 69 },
  { x: 978, color: "#e68e9e", pitch: 72 },
].map((pad, note) => ({ ...pad, note, y: 373, w: 86, h: 14 }));
const SECRET_STAGE = {
  name: "Под крышей", width: 1660, spawnX: 120,
  platforms: [{ x: 0, y: GROUND, w: 1660, h: 70 }, ...SECRET_PADS],
  obstacles: [], lowCeilings: [], enemyPlan: [],
};
const DIRECTOR_GRATE = { x: 904, y: 288, w: 54, h: 92 };
const DIRECTOR_ENTRY = { x: 82, y: 284, w: 88, h: 96 };
const VENT_TOP = 395;
const VENT_WIDTH = 2050;
const VENT_ENTRY = { x: 22, y: VENT_TOP, w: 75, h: GROUND - VENT_TOP };
const VENT_HATCH = { x: 1918, y: VENT_TOP, w: 106, h: GROUND - VENT_TOP };
const VENT_PANEL = 1856;
const VENT_WAVES = [
  { at: 253, doors: [129, 610], rightFirst: true },
  { at: 749, doors: [518, 1138], rightFirst: false },
  { at: 1275, doors: [1016, 1665], rightFirst: true },
];
const VENT_STAGE = {
  name: "Вентиляция", width: VENT_WIDTH, spawnX: 108, ceiling: VENT_TOP,
  platforms: [{ x: 0, y: GROUND, w: VENT_WIDTH, h: 70 }],
  obstacles: [], lowCeilings: [], enemyPlan: [],
};
const ROOF_JUMP_DECKS = [
  { x: 1960, y: 402, w: 280, h: 118, noDrop: true },
  { x: 2490, y: GROUND, w: 250, h: 96, noDrop: true },
  { x: 2980, y: 392, w: 470, h: 113, noDrop: true },
];
const ROOF_CONTROL_Y = ROOF_JUMP_DECKS[2].y;
const ROOF_STAGE = {
  name: "Побег с крыши", width: ROOF_WIDTH, spawnX: 96,
  platforms: [
    { x: 0, y: GROUND, w: 1720, h: 70, noDrop: true },
    ...ROOF_JUMP_DECKS,
    { x: 3450, y: GROUND, w: ROOF_WIDTH - 3450, h: 70, noDrop: true },
  ],
  obstacles: [], lowCeilings: [],
  enemyPlan: ROOF_JUMP_DECKS.map(({ x, y, w }, i) => ({
    centerX: x + w * (i === 2 ? 0.45 : 0.58), spawnBottom: y, arenaMin: x + 7, arenaMax: x + w - 7,
    roofRoom: 1, kind: i === 1 ? "shield" : "high", hp: i === 1 ? 5 : 2,
    behavior: i === 1 ? "heavy" : "turret", ranged: i !== 1, armored: i === 1,
    activationX: i === 0 ? 1540 : i === 2 ? 2570 : 2240, dropsHealth: i === 1,
  })),
};
const ROOF_ENCOUNTERS = [
  { enter: 265, exit: 1300, doors: [186, 600, 1085], waves: [[2, 0], [0, 500], [1, 2040], [2, 3130], [1, 4350], [0, 5020], [2, 6270]] },
  { enter: 1510, exit: 3370, doors: [], waves: [], control: 3270 },
  { enter: 3610, exit: 4930, doors: [3540, 4020, 4790],
    waves: [[2, 0], [0, 460], [1, 1390], [2, 1780], [0, 2260], [2, 2660], [1, 3440],
      [2, 4140], [0, 4710], [1, 5440], [2, 6260], [0, 6510], [2, 7380, true], [1, 8030]] },
];
const ROOF_DOORS = ROOF_ENCOUNTERS.flatMap(({ doors }) => doors);
const ROOF_SHUTTER_WIDTH = 40;
const ROOF_DOOR_WARNING = 540;
const ROOF_BOARD_MS = 2820;
const ROOF_DEPARTURE_MS = ROOF_BOARD_MS + 2210;
const ROOF_SWITCH_HOLD = 1250;
const ROOF_CARDS = [
  { color: "#f08c83", label: "Красная карта" },
  { color: "#ebc575", label: "Жёлтая карта" },
  { color: "#87cfe2", label: "Синяя карта" },
];

const instructions = [
  { action: "tail", from: 0, to: 890, title: "Удар хвостом", keys: ["J"], button: "touchTail" },
  { action: "doubleJump", from: 890, to: 1780, title: "Двойной прыжок", keys: ["↑", "↑"], button: "touchJump" },
  { action: "shot", from: 2080, to: 2740, title: "Выстрел", keys: ["L"], button: "touchShot" },
  { action: "slam", from: 2710, to: 3290, title: "Удар сверху", keys: ["↑", "·", "↓", "+", "J"], touchKeys: ["↑", "·", "↓J"], target: "heavy", button: "touchSlam" },
  { action: "hat", from: 3290, to: 3622, title: "Бросок", keys: ["K"], target: "turret", button: "touchHat" },
  { action: "crawl", from: 4180, to: 4750, title: "Ползти", keys: ["↓", "+", "→"], button: "touchCrawl" },
];
const bossHint = { title: "В такт", keys: ["J"], button: "touchTail" };
const bossHoldHint = { title: "Удерживай", keys: bossHint.keys, button: bossHint.button };
const roofCardHint = { title: "Приложи карту", keys: ["↓"], touchKeys: ["Ползти"] };
const roofSwitchHint = { ...roofCardHint, title: "Удерживай у считывателя" };
const roofMissingCardHint = { title: "Подбери карту", keys: [] };
const ventSwitchHint = { ...roofCardHint, title: "Люк на крышу" };
const secretListenHint = { ...roofCardHint, title: "Послушай мелодию" };

function setTouchLabel(id, title) {
  const button = document.getElementById(id);
  const label = button.querySelector(".control-label");
  if (label.textContent === title) return;
  label.textContent = title;
  button.setAttribute("aria-label", title);
}

function syncTouchLabels(inBossFight) {
  for (const hint of instructions) {
    const title = inBossFight && hint.button === bossHint.button ? bossHint.title : hint.title;
    setTouchLabel(hint.button, title);
  }
}

const state = {
  running: false,
  lastTime: 0,
  cameraX: 0,
  cameraY: 0,
  towerElapsed: 0,
  walkDistance: 0,
  walking: false,
  openingAt: null,
  knockout: null,
  hintPractice: new Map(),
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
  arrival: null,
  officeCrawl: null,
  mode: "level",
  stage: PROLOGUE_STAGE,
  roof: null,
  vent: null,
  secret: null,
  expedition: null,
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
// Each playable target specifies [step, pitch, optional hold steps].
const BOSS_HARMONY = [
  [40, 3, [[0, 76], [4, 79], [8, 83], [12, 79], [16, 76]]],
  [36, 4, [[0, 76], [4, 79], [8, 84, 8], [20, 79], [24, 76]]],
  [38, 4, [[0, 78], [4, 81], [8, 86], [12, 81]]],
  [47, 4, [[0, 83], [4, 81], [8, 78], [12, 87, 8], [24, 83]]],
];
const PILOT_HARMONY = [
  [50, 0, [[0, 74], [4, 75], [8, 79], [12, 81], [20, 79], [24, 75]]],
  [55, 0, [[0, 79], [4, 81], [8, 82, 8], [20, 81], [28, 79]]],
  [57, 0, [[0, 81], [4, 82], [8, 86], [12, 82], [16, 81], [24, 79]]],
  [50, 0, [[0, 75], [4, 79], [8, 81], [12, 79], [16, 74, 8], [28, 74]]],
];
const CHASE_HARMONY = [[43, 3], [39, 4], [46, 4], [41, 4]];
const CHASE_STEP = 0.085;

function makeBossScore(harmony, beatMs, minWindow, phraseSteps = BOSS_PHRASE_STEPS) {
  const stepMs = beatMs / 4;
  const steps = harmony.length * phraseSteps;
  const chart = harmony.flatMap(([, , line], phrase) =>
    line.map(([step, midi, hold = 0]) => ({ step: step + phrase * phraseSteps, midi, hold })));
  for (const [i, note] of chart.entries()) {
    const prev = chart[i - 1]?.step ?? chart.at(-1).step - steps;
    const next = chart[i + 1]?.step ?? steps;
    note.window = Math.min(BOSS_HIT_WINDOW, Math.max(minWindow, Math.floor(Math.min(note.step - prev, next - note.step) * stepMs * 0.47)));
  }
  return { harmony, chart, beatMs, stepMs, steps, phraseSteps, accents: new Set(chart.map(({ step }) => step)) };
}

const DIRECTOR_SCORE = makeBossScore(BOSS_HARMONY, BOSS_BEAT_MS, 112);
const PILOT_SCORE = makeBossScore(PILOT_HARMONY, 440, 128);
const HOUND_SCORE = makeHoundScore();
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
  bossAudioOrigin: null,
  bossVoices: new Map(),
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
  if (name === "revolver") {
    noise(0.078, 0.068);
    tone(178, 0.11, { endFrequency: 59, type: "triangle", volume: 0.061 });
  }
  if (name === "fall" || name === "bossFall") {
    const heavy = name === "bossFall";
    tone(82, heavy ? 0.26 : 0.17, { endFrequency: heavy ? 34 : 42, type: "triangle", volume: heavy ? 0.14 : 0.07 });
    noise(heavy ? 0.19 : 0.12, heavy ? 0.055 : 0.028);
  }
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
  if (name === "blade") {
    noise(0.13, 0.024);
    tone(920, 0.18, { endFrequency: 1220, type: "sine", volume: 0.03 });
  }
}

function stopSoundtrack(fade = 0.008) {
  if (!soundtrack.bus) return;
  const bus = soundtrack.bus;
  bus.gain.setTargetAtTime(0, audioContext.currentTime, fade);
  setTimeout(() => bus.disconnect(), Math.max(65, fade * 4000));
  soundtrack.bus = null;
  soundtrack.guitar = null;
  soundtrack.counterGuitar = null;
  soundtrack.leadGuitar = null;
  soundtrack.hatFilter = null;
  soundtrack.lastBossBackingStep = -1;
  soundtrack.bossAudioOrigin = null;
  soundtrack.bossVoices.clear();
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
  if (state.stage === TOWER_STAGE) {
    soundtrack.formBar = stage === 4 ? (formBar + 1) % 8 : 0;
    soundtrack.stage = 4;
    return;
  }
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

function playTowerMusicStep(tick, at, bar) {
  const root = SOLO_ROOTS[bar % SOLO_ROOTS.length];
  if ([0, 3, 6, 8, 11, 14].includes(tick)) musicKick(at, tick % 8 === 0 ? 0.125 : 0.092);
  if (tick === 4 || tick === 12 || tick === 15 && bar % 2 === 1) musicSnare(at, tick === 15 ? 0.039 : 0.087);
  if (tick % 2 === 0 || tick === 15) musicNoise(at, 0.032, tick % 4 === 2 ? 0.055 : 0.032, soundtrack.hatFilter);
  if (tick % 2 === 0) musicNote(root - 12 + (tick === 6 || tick === 14 ? 7 : 0), at, SCORE_STEP * 1.65, 0.09);
  const interval = LEVEL_RIFFS[bar][tick];
  if (interval !== null) guitarChord(root + interval, at, SCORE_STEP * (tick % 8 === 0 ? 1.65 : 0.82), tick % 8 === 0);
  if (tick === 0) playMusicPad(root, at, SCORE_STEP * 14);
  if (tick === 7 || tick === 15) musicNote(RIFF_ROOT + (tick === 7 ? 19 : 18), at, SCORE_STEP * 1.8, 0.045, "triangle", soundtrack.counterGuitar);
  if (bar >= 4) playSoloLine(bar, tick, at);
}

function playLevelMusicStep(at) {
  const step = soundtrack.step;
  const tick = step % 16;
  const bar = Math.floor(step / 16);
  if (tick === 0) advanceLevelForm();
  const { stage, formBar } = soundtrack;
  if (stage === 4) {
    playTowerMusicStep(tick, at, formBar);
    return;
  }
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

function playRoofBeat(tick, at, root, third, accent, full) {
  const step = CHASE_STEP;
  if ([0, 3, 6, 8, 10, 14].includes(tick) || accent && tick % 4 === 2) musicKick(at, tick === 0 ? 0.125 : 0.096);
  if (tick === 4 || tick === 12 || tick === 15 && full) musicSnare(at, tick === 15 ? 0.044 : 0.081);
  if (tick % 2 === 0 || tick === 7 || tick === 15) musicNoise(at, 0.035, tick % 4 === 2 ? 0.047 : 0.029, soundtrack.hatFilter);
  if (tick % 2 === 0 || tick === 15) {
    const riff = [0, 0, 7, 0, 12, 7, 0, -2];
    musicNote(root - 12 + riff[tick >> 1], at, step * 1.75, tick % 4 === 0 ? 0.1 : 0.071);
  }
  if (tick === 0 || tick === 6 || tick === 8 || tick === 13) {
    guitarChord(root + (tick === 13 ? 7 : 0), at, step * (tick === 0 ? 1.9 : 0.84), tick === 0);
  }
  if (tick === 0) {
    for (const interval of [0, third, 7]) musicNote(root + 12 + interval, at, step * 13.8, 0.031, "sine");
  }
}

function playRoofMusicStep(at) {
  const step = soundtrack.step;
  const phrase = Math.floor(step / BOSS_PHRASE_STEPS);
  const [root, third] = CHASE_HARMONY[phrase % CHASE_HARMONY.length];
  const tick = step % 16;
  playRoofBeat(tick, at, root, third, false, true);
  if (tick === 2 || tick === 7 || tick === 11 || tick === 14) {
    const lead = [7, 12, third + 12, 7][[2, 7, 11, 14].indexOf(tick)];
    musicNote(root + 12 + lead, at, 0.123, 0.073, "triangle", soundtrack.counterGuitar);
  }
}

function playPilotBacking(tick, at, root, accent) {
  if (tick % 4 === 0) {
    musicKick(at, tick === 0 ? 0.113 : accent ? 0.092 : 0.071);
    musicNote(root - 12, at, tick === 0 ? 0.36 : 0.24, 0.067);
  }
  if (tick === 0 || tick === 8) {
    musicNote(root, at, 0.74, 0.047, "sine");
    musicNote(root + 7, at, 0.73, 0.029, "triangle");
  }
  if (tick === 4 || tick === 12) {
    musicNoise(at, 0.115, 0.038, soundtrack.hatFilter);
    tone(196, 0.06, { at, volume: 0.034, type: "triangle", output: soundtrack.bus });
  }
  if (tick === 7 || tick === 15) musicNoise(at, 0.037, 0.029, soundtrack.hatFilter);
}

function playPilotPluck(midi, at, duration, output) {
  const hz = midiFrequency(midi);
  tone(hz, duration, { at, type: "triangle", volume: 0.128, attack: 0.004, output });
  tone(hz * 2, Math.min(0.11, duration), { at, type: "sine", endFrequency: hz * 1.99, volume: 0.042, attack: 0.004, output });
  tone(hz * 3, Math.min(0.05, duration), { at, type: "square", volume: 0.012, attack: 0.003, output });
}

function playBossBackingStep(index, at) {
  const score = state.boss.score;
  const phraseStep = index - BOSS_INTRO_STEPS;
  const phrase = Math.max(0, Math.floor(phraseStep / score.phraseSteps));
  const tick = (phraseStep < 0 ? index : phraseStep) % 16;
  const [root, third] = score.harmony[phrase % score.harmony.length];
  const accent = phraseStep >= 0 && score.accents.has(phraseStep % score.steps);
  if (state.boss.variant === "hound") {
    playHoundBacking(score, phraseStep, tick, at, root);
    return;
  }
  if (state.boss.variant === "pilot") {
    playPilotBacking(tick, at, root, accent);
    return;
  }

  if (tick % 4 === 0) musicKick(at, tick === 0 ? 0.125 : accent ? 0.108 : 0.088);
  if (tick === 4 || tick === 12) musicSnare(at, 0.052);
  if (tick % 2 === 0) musicNoise(at, 0.033, tick % 4 === 0 ? 0.035 : 0.019, soundtrack.hatFilter);
  if ([0, 4, 6, 8, 12, 14].includes(tick)) {
    musicNote(root - 12 + (tick === 6 || tick === 14 ? 7 : 0), at, 0.19, 0.087);
  }
  if (tick === 0) {
    for (const [interval, volume] of [[0, 0.048], [third, 0.037], [7, 0.03]]) {
      tone(midiFrequency(root + 12 + interval), 1.57, {
        at, type: "sine", volume, attack: 0.095, output: soundtrack.bus,
      });
    }
  }
}

function playBossLead(note, audioNow) {
  const boss = state.boss;
  if (note.missed) return;
  const scoreAt = bossAudioAt(note.soundStep);
  if (scoreAt > audioNow + SCORE_LOOKAHEAD || (note === boss.holding && boss.regrabUntil !== null)) return;
  let voice = soundtrack.bossVoices.get(note);
  if (!voice) {
    if (scoreAt < audioNow + 0.004 && note !== boss.holding) return;
    const at = Math.max(audioNow + 0.004, scoreAt);
    const end = note.hold ? bossAudioAt(note.soundStep + note.hold) + 0.042 : scoreAt + boss.tapSustain;
    const duration = end - at;
    if (duration <= 0.025) return;
    // Keep the note on its beat; a late input reveals the sustain, not a new attack.
    const output = audioContext.createGain();
    output.gain.setValueAtTime(0, audioNow);
    output.connect(soundtrack.bus);
    voice = { output, end, opened: false };
    soundtrack.bossVoices.set(note, voice);
    if (boss.variant === "pilot") playPilotPluck(note.midi, at, duration, output);
    else if (boss.variant === "hound") playHoundBark(note, at, Math.min(0.17, duration), output);
    else {
      tone(midiFrequency(note.midi), duration, { at, type: "triangle", volume: 0.135, attack: 0.01, output });
      tone(midiFrequency(note.midi + 12), duration * 0.86, { at, type: "sine", volume: 0.026, attack: 0.012, output });
    }
  }
  if (!note.accepted || voice.opened || audioNow >= voice.end) return;
  voice.opened = true;
  voice.output.gain.setTargetAtTime(1, Math.max(audioNow, scoreAt), 0.006);
}

function bossAudioAt(step) {
  return soundtrack.bossAudioOrigin + step * state.boss.score.stepMs / 1000;
}

function stopBossLead(note) {
  const voice = soundtrack.bossVoices.get(note);
  if (!voice) return;
  const at = audioContext.currentTime;
  voice.output.gain.cancelScheduledValues(at);
  voice.output.gain.setTargetAtTime(0, at, 0.012);
}

function bossOutputTime(now, audioNow) {
  const stamp = audioContext.getOutputTimestamp?.();
  if (stamp?.performanceTime > 0 && Number.isFinite(stamp.contextTime)) {
    return stamp.contextTime + (now - stamp.performanceTime) / 1000;
  }
  return audioNow - (audioContext.baseLatency || 0) - (audioContext.outputLatency || 0);
}

function bossPresentationTime(now) {
  if (soundtrack.mode !== "boss" || soundtrack.bossAudioOrigin === null || audioContext?.state !== "running") return now;
  return state.boss.startedAt + (bossOutputTime(now, audioContext.currentTime) - soundtrack.bossAudioOrigin) * 1000;
}

function playBossMusic(now, audioNow) {
  const boss = state.boss;
  soundtrack.bossAudioOrigin ??= bossOutputTime(now, audioNow) - (now - boss.startedAt) / 1000;
  const elapsed = audioNow - soundtrack.bossAudioOrigin;
  const step = boss.score.stepMs / 1000;
  const firstStep = Math.max(0, soundtrack.lastBossBackingStep + 1, Math.ceil((elapsed + 0.004) / step));
  const lastStep = Math.floor((elapsed + SCORE_LOOKAHEAD) / step);
  for (let index = firstStep; index <= lastStep; index += 1) {
    playBossBackingStep(index, bossAudioAt(index));
    soundtrack.lastBossBackingStep = index;
  }

  for (const note of boss.notes) playBossLead(note, audioNow);
  const oldest = boss.notes[0]?.id ?? boss.noteCursor;
  for (const [note, voice] of soundtrack.bossVoices) {
    if (note.id >= oldest) continue;
    voice.output.disconnect();
    soundtrack.bossVoices.delete(note);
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
  if (state.secret) {
    stopSoundtrack();
    return;
  }
  if (state.running && state.mode === "level") {
    soundtrack.furthestX = Math.max(soundtrack.furthestX, player.x);
  }
  const paused = !state.running && (ui.pause.open || (controlsEditing && wasRunningBeforeControlEdit));
  const bossEnding = state.mode === "boss" && state.boss?.defeated &&
    (state.boss.variant === "pilot" || bossPresentationTime(now) < state.boss.musicEndsAt);
  if (!soundtrack.enabled || state.boss?.exit || ((!state.running || state.officeCrawl) && !paused && !bossEnding) ||
      document.hidden || audioContext?.state !== "running") {
    stopSoundtrack();
    return;
  }
  const audioNow = audioContext.currentTime;
  const section = state.expedition?.kind;
  const mode = state.mode === "boss" ? (paused ? "boss-pause" : "boss")
    : section === "flight" || state.roof?.departure ? "flight" : section === "descent" || state.stage === BASE_STAGE ? "descent"
      : state.roof || state.vent ? "roof" : "level";
  const gain = paused ? PAUSE_SCORE_GAIN : SCORE_GAIN;
  if (!soundtrack.bus || soundtrack.mode !== mode) {
    const changed = soundtrack.mode !== mode;
    const bridge = mode === "flight" ? state.roof?.departure?.scoreBridge : null;
    const start = bridge?.at != null && bridge.at >= audioNow + 0.004 ? bridge.at : audioNow + 0.035;
    if (bridge && soundtrack.bus) {
      const oldBus = soundtrack.bus;
      oldBus.gain.setTargetAtTime(0, start, 0.16);
      setTimeout(() => oldBus.disconnect(), (start - audioNow + 0.7) * 1000);
      soundtrack.bus = null;
      soundtrack.lastBossBackingStep = -1;
      soundtrack.bossAudioOrigin = null;
      soundtrack.bossVoices.clear();
    } else stopSoundtrack(changed && (mode === "flight" || mode === "descent") ? 0.075 : 0.008);
    if (changed && (mode === "flight" || mode === "descent")) soundtrack.step = 0;
    soundtrack.bus = audioContext.createGain();
    soundtrack.bus.gain.setValueAtTime(bridge ? 0 : gain, audioNow);
    if (bridge) soundtrack.bus.gain.setTargetAtTime(gain, start, 0.13);
    soundtrack.bus.connect(audioContext.destination);
    soundtrack.gainTarget = gain;
    soundtrack.mode = mode;
    soundtrack.nextStepAt = start;
    connectRiffInstruments(audioNow);
    if (mode === "boss-pause") soundtrack.pauseStep = 0;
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
      if (mode === "flight") playFlightPassage(soundtrack.step, soundtrack.nextStepAt);
      else if (mode === "descent") playDiveScore(soundtrack.step, soundtrack.nextStepAt, state.expedition?.depth ?? DIVE_LENGTH);
      else if (mode === "roof") playRoofMusicStep(soundtrack.nextStepAt);
      else playLevelMusicStep(soundtrack.nextStepAt);
      soundtrack.step += 1;
    }
    soundtrack.nextStepAt += mode === "flight" ? flightStepDuration(soundtrack.step) : mode === "descent" ? DIVE_SCORE_STEP
      : mode === "roof" ? CHASE_STEP : SCORE_STEP;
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
      officeCompleted: false,
      ...JSON.parse(localStorage.getItem(CAMPAIGN_KEY) || "{}"),
    };
  } catch {
    return { started: false, prologueCompleted: false, officeCompleted: false };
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
    officeCompleted: false,
  });
  startPrologue(!ui.start.classList.contains("is-hidden") && !reducedMotionQuery?.matches);
}

function openStagePicker(fromBase = false) {
  if (ui.stagePicker.open || state.openingAt !== null || portraitQuery?.matches) return;
  state.running = false;
  if (fromBase) writeCampaignProgress({ ...state.campaign, volcanoCompleted: true });
  clearInputState();
  ui.stagePicker.dataset.fromBase = String(fromBase);
  ui.stagePicker.showModal();
  updateSoundtrack(performance.now());
}

function closeStagePicker() {
  if (!ui.stagePicker.open) return;
  ui.stagePicker.close();
  if (ui.stagePicker.dataset.fromBase === "true") {
    state.bossEntry = null;
    player.x = BASE_EXIT.x - player.w - 6;
    player.vx = 0;
    placeOnPlatform(player, DIRECTOR_FLOOR);
    state.lastTime = performance.now();
    state.running = true;
  }
}

function selectStage(index) {
  const card = STAGE_CARDS[index];
  if (!card || !ui.stagePicker.open) return;
  const [, checkpoint, section] = card;
  ensureAudio();
  ui.stagePicker.close();
  ui.start.classList.add("is-hidden");
  ui.story.classList.add("is-hidden");
  ui.hud.hidden = false;
  const options = checkpoint === "hound" ? { autoHound: true } : undefined;
  const save = { checkpoint, hp: 100, section };
  if (checkpoint === "boss") save.x = BOSS_ENTRANCE.x - 50;
  startCampaignStage(save, performance.now(), options);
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

function controlProfile() {
  const kind = state.expedition?.kind;
  return kind === "flight" || kind === "descent" ? kind : "ground";
}

function controlDefaults(profile) {
  if (profile !== "flight") return defaultControlLayout;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const size = clamp(Math.floor(height * 0.18), 56, 76);
  const step = Math.round(size * 0.76);
  const x = Math.max(26 + size / 2, width * 0.075) + step;
  const y = height - size / 2 - step - 14;
  const at = (cx, cy, diameter = size) => ({ x: cx / width * 100, y: cy / height * 100, size: diameter });
  return {
    ...defaultControlLayout,
    left: at(x - step, y), right: at(x + step, y),
    jump: at(x, y - step), crouch: at(x, y + step),
    attack: at(width * 0.86, height - 64, Math.max(72, size + 8)),
  };
}

function controlStorageKey(profile) {
  return profile === "ground" ? CONTROL_LAYOUT_KEY : CONTROL_LAYOUT_KEY + "." + profile;
}

function readControlLayout(profile = controlProfile()) {
  const defaults = controlDefaults(profile);
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem(controlStorageKey(profile)) || "{}"),
    };
  } catch {
    return defaults;
  }
}

function writeControlLayout(layout) {
  localStorage.setItem(controlStorageKey(controlProfile()), JSON.stringify(layout));
}

function applyControlLayout(layout = readControlLayout()) {
  const profile = controlProfile();
  const defaults = controlDefaults(profile);
  document.querySelectorAll(".touch-button").forEach((button) => {
    const id = controlId(button);
    const position = layout[id];
    if (!position) return;
    const size = defaults[id].size;
    button.style.setProperty("--control-size", String(size));
    if (profile === "flight") {
      setControlPosition(button, position.x * window.innerWidth / 100, position.y * window.innerHeight / 100);
    } else {
      button.style.setProperty("--control-x", String(position.x));
      button.style.setProperty("--control-y", String(position.y));
    }
  });
}

function controlLayoutFromDom() {
  const layout = {};
  const defaults = controlDefaults(controlProfile());
  document.querySelectorAll(".touch-button").forEach((button) => {
    const id = controlId(button);
    if (!id) return;
    layout[id] = {
      x: Number(button.style.getPropertyValue("--control-x")) || defaults[id].x,
      y: Number(button.style.getPropertyValue("--control-y")) || defaults[id].y,
      size: defaults[id].size,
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
  state.running = wasRunningBeforeControlEdit;
  state.lastTime = performance.now();
  syncBossTimeline(state.lastTime);
  updateSoundtrack(state.lastTime);
}

function resetControlLayout() {
  const profile = controlProfile();
  localStorage.removeItem(controlStorageKey(profile));
  applyControlLayout(controlDefaults(profile));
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
  const candidates = state.stage.platforms.filter(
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
  return state.stage.platforms.find(
    (platform) =>
      body.x + body.w > platform.x &&
      body.x < platform.x + platform.w &&
      bottom >= platform.y - tolerance &&
      bottom <= platform.y + tolerance
  );
}

function placeOnPlatform(body, preferredY = GROUND) {
  const platform = supportedPlatformAt(body.x, body.w, preferredY);
  body.y = (platform?.y ?? GROUND) - body.h;
  body.vy = 0;
  body.grounded = true;
}

function createEnemy(plan) {
  const { w, h } = plan.crawling ? VENT_SPRINTER : ENEMY_SPRITES[plan.kind];
  const enemy = {
    ...plan,
    x: plan.centerX - w / 2,
    w,
    h,
    maxHp: plan.hp,
    vx: 0,
    vy: 0,
    facing: plan.facing ?? (plan.behavior === "dash" ? -1 : 1),
    dashDirection: -1,
    grounded: true,
    alive: true,
    idleOffset: Math.round(plan.centerX * 13 + (plan.spawnBottom ?? GROUND) * 7) % 1700,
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

function resetWorld(useCheckpoint = true, now = performance.now(), { deferPilot = false, autoHound = false } = {}) {
  if (ui.bossBriefing.open) ui.bossBriefing.close();
  clearInputState();
  state.hintPractice.clear();
  state.message = "";
  state.messageUntil = 0;
  ui.hint.hidden = true;
  const save = useCheckpoint
    ? state.runCheckpoint
    : { checkpoint: "start", x: 120 };
  const keepScore = state.vent && save.checkpoint === "roof" ||
    state.stage === PROLOGUE_STAGE && save.checkpoint === "tower" ||
    state.roof && save.checkpoint === "flight" ||
    state.expedition?.kind === "flight" && save.checkpoint === "descent";
  if (!keepScore) resetSoundtrack();
  if (!useCheckpoint) {
    state.runCheckpoint = save;
    clearSave();
  }
  state.save = save;
  const roofSection = save.checkpoint === "pilot" ? ROOF_ENCOUNTERS.length
    : Number.isInteger(save.section) ? clamp(save.section, 0, ROOF_ENCOUNTERS.length - 1) : 0;
  state.stage = save.checkpoint === "tower" ? TOWER_STAGE : save.checkpoint === "vent" ? VENT_STAGE
    : save.checkpoint === "secret" ? SECRET_STAGE : save.checkpoint === "base" ? BASE_STAGE
    : ["roof", "office", "pilot"].includes(save.checkpoint) ? ROOF_STAGE : PROLOGUE_STAGE;
  state.roof = state.stage === ROOF_STAGE
    ? {
        elapsed: 0, next: roofSection, active: null, pending: [], openedDoors: new Map(),
        card: null, switchHeld: 0, departure: null, secretExit: null, overload: null,
        shutters: ROOF_ENCOUNTERS.map(({ exit }, i) => {
          const open = Number(i < roofSection);
          return { x: exit, y: CEILING, w: ROOF_SHUTTER_WIDTH, h: GROUND - CEILING, progress: open, target: open };
        }),
      }
    : null;
  state.vent = state.stage === VENT_STAGE ? { elapsed: 0, next: 0, pending: [], doors: new Map() } : null;
  state.secret = state.stage === SECRET_STAGE ? {
    elapsed: 0, heard: false, demo: null, flash: null, lastPad: null, progress: 0, solved: false, mistakeUntil: 0,
  } : null;
  player.h = state.vent ? player.crouchingH : player.standingH;
  player.x = save.checkpoint === "boss" ? save.x
    : save.checkpoint === "pilot" ? (save.approach === "behind" ? PILOT_REAR_VIEW_X + PILOT_REAR_HERO_X : PILOT_TRIGGER_X) - player.w / 2
      : state.roof && roofSection ? ROOF_ENCOUNTERS[roofSection - 1].exit + ROOF_SHUTTER_WIDTH + 56
      : state.stage.spawnX;
  player.vx = 0;
  player.hp = clamp(save.hp ?? 100, 1, 100);
  player.ammo = 3;
  player.facing = 1;
  player.slam = false;
  player.crouching = !!state.vent;
  player.jumpsUsed = 0;
  player.dropThroughUntil = 0;
  player.lastDownAt = -1000;
  player.invulnerableUntil = 0;
  player.lockedUntil = 0;
  player.shot = null;
  player.throwUntil = 0;
  placeOnPlatform(player, GROUND);
  state.save = save;
  state.cameraX = save.approach === "behind" ? PILOT_REAR_VIEW_X
    : clamp(player.x - W * 0.35, 0, state.stage.width - W);
  state.cameraY = 0;
  state.towerElapsed = 0;
  if (state.stage === TOWER_STAGE) {
    for (const platform of TOWER_STAGE.platforms) if (platform.travel) platform.x = platform.baseX;
  }
  state.walkDistance = 0;
  state.walking = false;
  state.enemies = state.stage.enemyPlan.filter((enemy) => !state.roof || enemy.roofRoom >= roofSection).map(createEnemy);
  state.attacks = [];
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.enemyAreas = [];
  state.pickups = [];
  if (state.roof) {
    for (const [kind, x, y = GROUND] of [["health", 1440], ["ammo", 1608], ["ammo", 3065, ROOF_CONTROL_Y],
      ["health", 3525], ["health", 4488]]) {
      if (x + 24 <= player.x) continue;
      state.pickups.push({ kind, x, y: y - 22, w: 22, h: 22, vy: 0, age: 0, persistent: true, collected: false });
    }
  }
  state.particles = [];
  state.hat = null;
  state.doorOpen = false;
  state.doorSlide = null;
  state.bossEntry = null;
  state.arrival = null;
  state.officeCrawl = null;
  state.knockout = null;
  state.expedition = makeExpedition(save.checkpoint);
  state.mode = state.expedition ? "expedition" : "level";
  state.boss = null;
  if (state.expedition) state.enemies = [];
  syncTouchLabels(false);
  expeditionControls(state.expedition?.kind);
  applyControlLayout();
  state.lastTime = now;
  updateHud();
  if (useCheckpoint && save.checkpoint === "boss") {
    startBossBattle(now);
  } else if (useCheckpoint && save.checkpoint === "pilot" && !deferPilot) {
    startBossBattle(now, "pilot");
  } else if (state.expedition?.kind === "hound") {
    if (autoHound) startBossBattle(now, "hound");
    else showBossBriefing(now, "hound");
  }
}

function updateHud() {
  ui.hpBar.style.width = `${player.hp}%`;
  ui.hpText.textContent = String(player.hp);
  ui.ammo.textContent = String(player.ammo);
  ui.ammoMeter.hidden = !!state.expedition && state.expedition.kind !== "descent";
  ui.levelLabel.textContent = state.expedition ? VOLCANO_NAMES[state.expedition.kind]
    : state.mode === "boss" && state.boss?.variant === "pilot" ? "Вертолётная площадка" : state.stage.name;
  const number = state.roof?.card;
  const card = ROOF_CARDS[number];
  ui.roofCard.hidden = !card;
  if (card) {
    ui.roofCard.style.color = card.color;
    ui.roofCard.setAttribute("aria-label", card.label);
    ui.roofCardNumber.textContent = String(number + 1);
  }
}

function pressInput(code, repeat = false) {
  const rhythmWasHeld = rhythmHeld();
  const fresh = !keys.has(code);
  if (fresh) pressed.add(code);
  keys.add(code);

  if (code === "Escape" && !repeat) {
    if (ui.pause.open) resumeGame();
    else if (state.running && !ui.defeat.open) pauseGame();
    return;
  }
  if (state.bossEntry || state.arrival || state.officeCrawl || state.roof?.departure || state.roof?.overload) return;
  if (state.mode === "boss") {
    if (state.running && fresh && !repeat && !rhythmWasHeld && isRhythmKey(code)) bossHit();
    return;
  }
  if (state.mode === "expedition") {
    if (fresh && !repeat) expeditionInput(state.expedition, code);
    return;
  }

  if ((code === "KeyS" || code === "ArrowDown") && state.running) {
    if (repeat) return;
    const now = performance.now();
    if (now - player.lastDownAt <= 280 && player.grounded && player.y + player.h < GROUND - 2 &&
        !supportPlatform(player)?.noDrop) {
      player.dropThroughUntil = now + 260;
      player.y += 8;
      player.grounded = false;
      player.vy = 120;
    }
    player.lastDownAt = now;
  }
  if (repeat) return;
  if (!state.running) return;
  if (code === "KeyJ") {
    if (!state.vent && !player.grounded && downHeld()) startSlam();
    else tailAttack();
  }
  if (code === "KeyL") fireRevolver();
  if (code === "KeyK") throwHat();
}

function releaseInput(code) {
  const held = keys.delete(code);
  if (held && isRhythmKey(code) && !rhythmHeld() && state.mode === "boss" && state.running && !document.hidden) {
    const now = performance.now();
    syncBossTimeline(now);
    releaseBossHold(bossPresentationTime(now));
  }
}

function keyDown(event) {
  if (ui.stagePicker.open || controlsEditing) return;
  if (!ui.start.classList.contains("is-hidden") && ["Enter", "Space"].includes(event.code) &&
      event.target?.id !== "stageSelectButton") {
    event.preventDefault();
    if (!event.repeat && !portraitQuery?.matches) startNewGame();
    return;
  }
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code) || event.code === "Space" && state.running) {
    event.preventDefault();
  }
  pressInput(event.code, event.repeat);
}

function isRhythmKey(code) {
  return code === "KeyJ" || code === "Space";
}

function rhythmHeld() {
  return keys.has("KeyJ") || keys.has("Space");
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

function shotOrigin(actor, direction) {
  return { x: actor.x + actor.w / 2 + direction * 18, y: actor.y + (actor.crouching ? 38 : 46) };
}

function closedObstacles() {
  if (state.roof) return state.roof.shutters.filter(({ target, progress }) => target === 0 || progress < 1);
  return state.doorOpen ? [] : state.stage.obstacles;
}

function tailStrike(actor, attack, blockAtDoor = true) {
  const { direction, age, duration } = attack;
  const x = actor.x + actor.w / 2 + direction * 18;
  const y = actor.y + (actor.crouching ? 38 : 46);
  let reach = 89 * clamp(Math.min(age / 65, (duration - age) / 55), 0, 1);
  if (blockAtDoor) {
    for (const door of closedObstacles()) {
      if (y + 16 <= door.y || y - 12 >= door.y + door.h) continue;
      const distance = direction > 0 ? door.x - x : x - (door.x + door.w);
      if (distance >= 0) reach = Math.min(reach, distance);
    }
  }
  return { x, y, direction, reach };
}

function fireRevolver() {
  if (!attackReady() || player.ammo <= 0) return;
  playSound("revolver");
  player.ammo -= 1;
  const now = performance.now();
  markHintPractice("shot", now);
  player.lockedUntil = now + 190;
  const { x: originX, y: originY } = shotOrigin(player, player.facing);
  const target = findShotTarget(originX, originY, player.facing);
  let velocityX = player.facing * PLAYER_SHOT_SPEED;
  let velocityY = 0;
  if (target) {
    const targetX = target.x + target.w / 2;
    const targetY = target.y + target.h / 2;
    const distance = Math.hypot(targetX - originX, targetY - originY) || 1;
    velocityX = ((targetX - originX) / distance) * PLAYER_SHOT_SPEED;
    velocityY = ((targetY - originY) / distance) * PLAYER_SHOT_SPEED;
  }
  player.shot = { at: now, facing: player.facing, angle: Math.atan2(velocityY, Math.abs(velocityX)) };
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

function findShotTarget(originX, originY, direction) {
  let best = null;
  let bestScore = Infinity;
  for (const enemy of state.enemies) {
    if (!enemy.alive || enemy.passive) continue;
    const targetX = enemy.x + enemy.w / 2;
    const targetY = enemy.y + enemy.h / 2;
    const dx = targetX - originX;
    const dy = targetY - originY;
    if (Math.sign(dx) !== direction || Math.abs(dx) > 680 || Math.abs(dy) > 256) continue;
    if (closedObstacles().some((obstacle) => lineIntersectsRect(originX, originY, targetX, targetY, obstacle))) continue;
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
  if (!state.running || state.mode !== "level" || state.bossEntry || state.arrival || state.vent ||
      state.roof?.departure || state.roof?.overload || player.grounded || player.slam) return;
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
  if (state.mode === "expedition") {
    advanceExpedition(dt, now);
    return;
  }
  if (state.officeCrawl) {
    state.officeCrawl.elapsed += dt * 1000;
    if (state.officeCrawl.elapsed >= OFFICE_CRAWL_MS) {
      startCampaignStage({ checkpoint: "vent", hp: player.hp }, now);
      beginArrival(VENT_ENTRY);
    }
    return;
  }
  if (state.arrival) {
    updateArrival(dt);
    return;
  }
  if (state.roof?.secretExit) {
    const solved = state.roof.secretExit === "bypass";
    state.roof.secretExit = null;
    if (solved) {
      state.roof.overload = { elapsed: 0, burst: false };
      player.facing = -1;
      clearInputState();
    } else startBossBattle(now, "pilot");
    return;
  }
  if (state.roof?.overload) {
    updatePilotOverload(dt);
    return;
  }
  if (state.mode === "boss") {
    updateBoss(dt, now);
    updateParticles(dt);
    return;
  }
  if (state.bossEntry) {
    updateBossEntry(dt, now);
    return;
  }
  if (state.roof?.departure) {
    updateRoofDeparture(dt, now);
    return;
  }
  if (state.stage === PROLOGUE_STAGE) updateGateSlide(dt, now);
  const previousX = player.x;
  const previousFoot = player.y + player.h;
  if (state.stage === TOWER_STAGE) updateTowerPlatforms(dt);
  updatePlayer(dt, now);
  if (state.running && roofSecretDrop(previousFoot)) {
    startCampaignStage({ checkpoint: "secret", hp: player.hp }, now);
    beginArrival(SECRET_ENTRY);
    return;
  }
  const traveled = Math.abs(player.x - previousX);
  const walking = player.grounded && traveled > 0 && Math.abs(player.vx) > 25;
  state.walkDistance = walking ? (state.walking ? state.walkDistance : 0) + traveled : 0;
  state.walking = walking;
  if (state.roof) updateRoofEncounters(dt);
  if (state.vent) updateVentWaves(dt);
  if (state.secret) updateSecretPuzzle(dt);
  updateEnemies(dt, now);
  updateAttacks(dt);
  updateProjectiles(dt, now);
  updatePickups(dt);
  updateHat(dt);
  updateEnemyAreas(dt, now);
  updateParticles(dt);
  const centerX = player.x + player.w / 2;
  if (state.running) {
    if (state.roof) {
      if (player.grounded && centerX >= PILOT_TRIGGER_X && state.roof.shutters.every(({ progress }) => progress === 1)) {
        state.runCheckpoint = { checkpoint: "pilot", hp: player.hp };
        writeSave(state.runCheckpoint);
        startBossBattle(now, "pilot");
        return;
      }
    } else if (state.vent) {
      if (ventCleared() && player.grounded && Math.abs(centerX - VENT_PANEL) < 70 &&
          (pressed.has("ArrowDown") || pressed.has("KeyS"))) beginBossEntry(VENT_HATCH);
    } else if (state.secret) {
      if (player.grounded && centerX >= SECRET_EXIT.x + 12) beginBossEntry(SECRET_EXIT);
    } else if (state.stage === TOWER_STAGE) {
      if (player.grounded && player.y + player.h === TOWER_TOP && centerX >= TOWER_EXIT.x + 12) beginBossEntry(TOWER_EXIT);
    } else if (state.stage === BASE_STAGE) {
      if (player.grounded && centerX >= BASE_EXIT.x + 12) beginBossEntry(BASE_EXIT);
    } else if (player.grounded && centerX >= BOSS_ENTRANCE.x + 12) {
      beginBossEntry(BOSS_ENTRANCE);
    }
  }
  const targetX = clamp(player.x - W * 0.36, 0, state.stage.width - W);
  state.cameraX += (targetX - state.cameraX) * (1 - Math.exp(-dt * 7));
  if (Math.abs(state.cameraX - targetX) < 0.1) state.cameraX = targetX;
  if (state.stage === TOWER_STAGE) {
    const targetY = clamp(player.y + player.h - 345, TOWER_STAGE.ceiling, 0);
    state.cameraY += (targetY - state.cameraY) * (1 - Math.exp(-dt * 8));
    if (Math.abs(state.cameraY - targetY) < 0.1) state.cameraY = targetY;
  }
}

function startCampaignStage(checkpoint, now, options) {
  state.runCheckpoint = checkpoint;
  writeSave(checkpoint);
  resetWorld(true, now, options);
  state.running = !ui.bossBriefing.open;
}

function beginArrival(door) {
  state.arrival = { door, elapsed: 0, toX: player.x };
  player.x = door.x + (door.w - player.w) / 2;
  if (state.roof) state.roof.elapsed = 440;
}

function updateArrival(dt) {
  const arrival = state.arrival;
  arrival.elapsed += dt * 1000;
  const from = arrival.door.x + (arrival.door.w - player.w) / 2;
  const step = smooth01((arrival.elapsed - 110) / 570);
  player.x = from + (arrival.toX - from) * step;
  if (arrival.elapsed >= ARRIVAL_MS) state.arrival = null;
}

function ventCleared() {
  return state.vent.next === VENT_WAVES.length && !state.vent.pending.length &&
    state.enemies.every((enemy) => !enemy.alive);
}

function roofSecretDrop(previousFoot) {
  if (!state.roof || state.roof.shutters[1].progress !== 1 || player.vy <= 0 ||
      previousFoot >= SECRET_DROP.y || player.y + player.h < SECRET_DROP.y) return false;
  const x = player.x + player.w / 2;
  return x >= SECRET_DROP.x && x < SECRET_DROP.x + SECRET_DROP.w;
}

function soundSecretPad(note) {
  const hz = midiFrequency(SECRET_PADS[note].pitch);
  tone(hz, 0.26, { volume: 0.13, type: "triangle", attack: 0.009 });
  tone(hz * 2, 0.11, { volume: 0.038, type: "sine" });
}

function updateSecretPuzzle(dt) {
  const secret = state.secret;
  secret.elapsed += dt * 1000;
  const x = player.x + player.w / 2;
  const replay = player.grounded && Math.abs(x - SECRET_CONSOLE) < 70 &&
    (pressed.has("ArrowDown") || pressed.has("KeyS"));
  if (!secret.solved && !secret.demo && ((!secret.heard && x >= SECRET_CONSOLE - 58) || replay)) {
    secret.demo = { index: 0, next: secret.elapsed + 210 };
    secret.progress = 0;
  }
  const pad = player.grounded ? supportPlatform(player)?.note ?? null : null;
  const landed = pad !== null && pad !== secret.lastPad;
  secret.lastPad = pad;
  if (secret.demo) {
    if (secret.elapsed >= secret.demo.next) {
      const step = secret.demo.index++;
      if (step === SECRET_PATTERN.length) {
        secret.demo = null;
        secret.heard = true;
      } else {
        const note = SECRET_PATTERN[step];
        soundSecretPad(note);
        secret.flash = { note, until: secret.elapsed + 330 };
        secret.demo.next += 478;
      }
    }
    return;
  }
  if (!landed || secret.solved || !secret.heard) return;
  soundSecretPad(pad);
  secret.flash = { note: pad, until: secret.elapsed + 300 };
  if (pad !== SECRET_PATTERN[secret.progress]) {
    secret.progress = 0;
    secret.mistakeUntil = secret.elapsed + 570;
    playSound("bossMiss");
    return;
  }
  secret.progress++;
  if (secret.progress === SECRET_PATTERN.length) {
    secret.solved = true;
    playSound("checkpoint");
  }
}

function updateVentWaves(dt) {
  const vent = state.vent;
  vent.elapsed += dt * 1000;
  const x = player.x + player.w / 2;
  while (x >= VENT_WAVES[vent.next]?.at) {
    const { doors, rightFirst } = VENT_WAVES[vent.next++];
    const order = rightFirst ? [doors[1], doors[0]] : doors;
    for (const [i, door] of order.entries()) vent.pending.push({ x: door, doors, at: vent.elapsed + 430 + i * 1220 });
  }
  vent.pending = vent.pending.filter((entry) => {
    if (vent.elapsed < entry.at) return true;
    if (Math.abs(entry.x - x) < 105) {
      entry.x = entry.doors.find((door) => door !== entry.x);
      entry.at = vent.elapsed + 460;
      return true;
    }
    const enemy = createEnemy({ centerX: entry.x, spawnBottom: GROUND, kind: "sprinter", behavior: "dash",
      facing: Math.sign(x - entry.x), hp: 1, crawling: true, arenaMin: 0, arenaMax: VENT_WIDTH });
    state.enemies.push(enemy);
    vent.doors.set(entry.x, vent.elapsed);
    return false;
  });
}

function updateTowerPlatforms(dt) {
  state.towerElapsed += dt;
  for (const platform of TOWER_STAGE.platforms) {
    if (!platform.travel) continue;
    const x = platform.baseX + platform.travel * Math.sin(state.towerElapsed * (platform.y > 0 ? 1.32 : -1.16));
    const dx = x - platform.x;
    if (player.grounded && supportPlatform(player) === platform) player.x += dx;
    for (const enemy of state.enemies) {
      if (enemy.spawnBottom !== platform.y) continue;
      if (enemy.grounded) enemy.x += dx;
      enemy.arenaMin += dx;
      enemy.arenaMax += dx;
    }
    for (const pickup of state.pickups) {
      if (pickup.vy === 0 && pickup.y + pickup.h === platform.y && pickup.x + pickup.w > platform.x &&
          pickup.x < platform.x + platform.w) pickup.x += dx;
    }
    platform.x = x;
  }
}

function queueRoofArrival(roof, x, delay, heavy = false) {
  const warnAt = roof.elapsed + delay;
  roof.pending.push({ x, heavy, warnAt, spawnAt: warnAt + ROOF_DOOR_WARNING });
}

function roofRoomCleared(index) {
  return state.roof.active === index && !state.roof.pending.length &&
    !state.enemies.some((enemy) => enemy.alive && enemy.roofRoom === index);
}

function roofReaderX(encounter) {
  return encounter.control ?? encounter.exit - 57;
}

function dropRoofKeycard(enemy) {
  const roof = state.roof;
  const room = enemy.roofRoom;
  if (!roof || roof.active !== room || !ROOF_CARDS[room]) return;
  if (room === 0 ? !roofRoomCleared(0) : enemy.behavior !== "heavy") return;
  const deck = supportedPlatformAt(enemy.x, enemy.w, enemy.spawnBottom) ??
    (room === 1 ? ROOF_JUMP_DECKS[1] : ROOF_STAGE.platforms[room === 0 ? 0 : ROOF_STAGE.platforms.length - 1]);
  const w = 29;
  const h = 19;
  const x = clamp(enemy.x + enemy.w / 2 - w / 2 + (room === 0 ? 0 : 20), deck.x + 7, deck.x + deck.w - w - 7);
  state.pickups.push({ kind: "keycard", room, x, y: deck.y - h, w, h,
    vy: -145, age: 0, persistent: true, collected: false });
  playSound("checkpoint");
}

function updateRoofEncounters(dt) {
  const roof = state.roof;
  roof.elapsed += dt * 1000;
  for (const shutter of roof.shutters) {
    shutter.progress = approach(shutter.progress, shutter.target, dt * 1000 / GATE_SLIDE_MS);
  }
  const heroX = player.x + player.w / 2;
  if (roof.active === null && player.x >= ROOF_ENCOUNTERS[roof.next]?.enter) {
    roof.active = roof.next++;
    const previous = roof.shutters[roof.active - 1];
    if (previous && roof.active !== 2) previous.target = 0;
    state.enemies = state.enemies.filter((enemy) => enemy.roofRoom >= roof.active);
    state.enemyAreas = [];
    state.hintPractice.delete("slam");
    roof.switchHeld = 0;
    const encounter = ROOF_ENCOUNTERS[roof.active];
    for (const [door, delay, heavy] of encounter.waves) queueRoofArrival(roof, encounter.doors[door], delay, heavy);
  }
  if (roof.active === null) return;

  const encounter = ROOF_ENCOUNTERS[roof.active];
  const previous = roof.shutters[roof.active - 1];
  let liveRunners = state.enemies.filter((enemy) => enemy.alive && enemy.behavior === "dash").length;
  roof.pending = roof.pending.filter((entry) => {
    if (roof.elapsed < entry.spawnAt || (!entry.heavy && liveRunners >= (roof.active === 2 ? 5 : 4))) return true;
    if (Math.abs(heroX - entry.x) < 94) {
      // Reassign a camped doorway and telegraph the new entrance before spawning.
      entry.x = encounter.doors.reduce((far, x) => Math.abs(x - heroX) > Math.abs(far - heroX) ? x : far);
      entry.warnAt = roof.elapsed;
      entry.spawnAt = entry.warnAt + ROOF_DOOR_WARNING;
      return true;
    }
    const enemy = createEnemy({ centerX: entry.x, spawnBottom: GROUND,
      roofRoom: roof.active,
      kind: entry.heavy ? "shield" : "sprinter", hp: entry.heavy ? 5 : 1,
      armored: entry.heavy, behavior: entry.heavy ? "heavy" : "dash", dropsHealth: entry.heavy,
      arenaMin: roof.active === 2 ? ROOF_STAGE.platforms.at(-1).x : previous ? previous.x + previous.w : 0,
      arenaMax: encounter.exit });
    enemy.facing = Math.sign(heroX - entry.x);
    enemy.dashDirection = enemy.facing;
    state.enemies.push(enemy);
    if (!entry.heavy) liveRunners++;
    roof.openedDoors.set(entry.x, roof.elapsed);
    spawnDust(entry.x, GROUND - 5, 6, 0.75);
    return false;
  });
  if (roofRoomCleared(roof.active) && roof.card === roof.active) {
    const floor = encounter.control ? ROOF_CONTROL_Y : GROUND;
    const atReader = player.grounded && player.y + player.h === floor && Math.abs(heroX - roofReaderX(encounter)) <= 57;
    if (encounter.control) {
      const holding = downHeld() && atReader;
      roof.switchHeld = holding ? Math.min(ROOF_SWITCH_HOLD, roof.switchHeld + dt * 1000) : 0;
      if (roof.switchHeld < ROOF_SWITCH_HOLD) return;
    } else if (!atReader || !(pressed.has("ArrowDown") || pressed.has("KeyS"))) return;
    roof.shutters[roof.active].target = 1;
    if (previous) previous.target = 1;
    roof.card = null;
    roof.active = null;
    if (roof.next < ROOF_ENCOUNTERS.length) {
      state.runCheckpoint = { checkpoint: "roof", section: roof.next, hp: player.hp };
      writeSave(state.runCheckpoint);
    }
    playSound("gate");
    updateHud();
  }
}

function updateRoofDeparture(dt, now) {
  const departure = state.roof.departure;
  departure.elapsed += dt * 1000;
  const boardMs = departure.boardMs;
  const board = travel01((departure.elapsed - 90) / (boardMs - 90));
  player.x = departure.fromX + (ROOF_EXIT - player.w / 2 - departure.fromX) * board;
  const target = clamp(player.x - W * 0.41, PILOT_ARENA_X, ROOF_WIDTH - W);
  state.cameraX += (target - state.cameraX) * (1 - Math.exp(-dt * 4.5));
  if (departure.elapsed < boardMs + (ROOF_DEPARTURE_MS - ROOF_BOARD_MS)) return;
  const viewX = Math.round(state.cameraX);
  const roofY = levelWorldOffset();
  const launch = { viewX, roofY, x: ROOF_EXIT + 95 - viewX, y: GROUND - 205 + roofY };
  const launchRoot = departure.scoreBridge?.root;
  writeCampaignProgress({ ...state.campaign, officeCompleted: true });
  startCampaignStage({ checkpoint: "flight", hp: player.hp }, now);
  Object.assign(state.expedition, { x: launch.x, y: launch.y, launch, launchRoot });
}

function markHintPractice(action, now) {
  state.hintPractice.set(action, now);
}

function activeLevelHint(now) {
  if (state.secret) {
    return !state.secret.solved && !state.secret.demo && Math.abs(player.x + player.w / 2 - SECRET_CONSOLE) < 105
      ? secretListenHint : null;
  }
  if (state.vent) {
    if (ventCleared() && Math.abs(player.x + player.w / 2 - VENT_PANEL) < 220) return ventSwitchHint;
    if (player.x < 520 && !state.hintPractice.has("tail")) return instructions.find(({ action }) => action === "tail");
    return null;
  }
  if (state.roof) {
    const active = state.roof.active;
    const encounter = ROOF_ENCOUNTERS[active];
    if (encounter && roofRoomCleared(active) &&
        Math.abs(player.x + player.w / 2 - roofReaderX(encounter)) < 185) {
      if (state.roof.card !== active) return roofMissingCardHint;
      return encounter.control ? roofSwitchHint : roofCardHint;
    }
    const heavy = state.enemies.find((enemy) => enemy.alive && enemy.behavior === "heavy" && enemy.roofRoom === active &&
      Math.abs(enemy.x - player.x) < 305);
    const usedAt = state.hintPractice.get("slam");
    return heavy && (usedAt === undefined || now - usedAt >= HINT_RETRY_DELAY)
      ? instructions.find(({ action }) => action === "slam") : null;
  }
  if (state.stage === TOWER_STAGE) {
    return player.y + player.h >= 315 && !state.hintPractice.has("doubleJump")
      ? instructions.find(({ action }) => action === "doubleJump") : null;
  }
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
  if (!state.running || state.bossEntry || state.arrival || state.officeCrawl || state.roof?.departure || state.roof?.overload) {
    ui.hint.hidden = true;
    return;
  }
  const boss = state.mode === "boss" ? state.boss : null;
  const expedition = state.mode === "expedition" ? state.expedition : null;
  const hint = boss ? activeBossHint(boss, now) : expedition ? expeditionHint(expedition) : activeLevelHint(now);
  if (boss) setTouchLabel(bossHint.button, hint === bossHoldHint ? bossHoldHint.title : bossHint.title);
  if (!hint) {
    ui.hint.hidden = true;
    return;
  }
  const keycaps = mobileLandscapeQuery?.matches && hint.touchKeys ? hint.touchKeys : hint.keys;
  const actor = expedition ? { x: expedition.x - 42, y: expedition.y - 36, w: 84, h: 72 }
    : boss ? bossHeroPose(boss, now).actor : player;
  showContextHint(hint.title, keycaps, actor);
}

function activeBossHint(boss, now) {
  if (boss.variant === "hound" && boss.exit) return null;
  const next = boss.notes.find((note) => !note.hit && !note.missed);
  if (boss.holding || (next?.hold && next.hitAt - now < 940)) return bossHoldHint;
  return boss.lastHitAt === null || boss.missStreak >= 2 ? bossHint : null;
}

function showContextHint(title, keycaps, actor) {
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
  positionContextHint(actor);
}

function positionContextHint(actor) {
  const bounds = canvas.getBoundingClientRect();
  const hudBottom = ui.hud.getBoundingClientRect().bottom;
  const scaleX = bounds.width / W;
  const scaleY = bounds.height / H;
  const worldY = state.mode === "level" && state.stage !== BASE_STAGE ? levelWorldOffset() : 0;
  const viewX = state.mode === "level" ? Math.round(state.cameraX) : 0;
  const heroX = bounds.left + (actor.x - viewX + actor.w * 0.22) * scaleX;
  const heroY = bounds.top + (actor.y + worldY - (state.mode === "level" ? Math.round(state.cameraY) : 0)) * scaleY;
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
    setCrouching(!!state.vent || player.grounded && downHeld());
    if (direction !== 0) {
      player.facing = direction;
      player.vx += direction * (player.crouching ? 650 : 1250) * dt;
      player.vx = clamp(player.vx, player.crouching ? -115 : -330, player.crouching ? 115 : 330);
    } else if (player.grounded && player.vy >= 0) {
      player.vx = 0;
    } else {
      player.vx = approach(player.vx, 0, 1450 * dt);
    }

    const jumpPressed = pressed.has("KeyW") || pressed.has("ArrowUp") || pressed.has("Space");
    const blockedByLowCeiling = player.crouching && !canStandHere(player.x, player.y);
    if (!state.vent && jumpPressed && player.jumpsUsed < 2 && !blockedByLowCeiling) {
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
  const passage = state.stage.lowCeilings[0];
  if (passage && player.crouching && player.x > previousX && player.x + player.w > passage.x && player.x < passage.x + passage.w) {
    markHintPractice("crawl", now);
  }
  if (player.grounded) player.jumpsUsed = 0;

  if (player.slam && player.grounded) finishSlam();
  if (player.y > H + 100) {
    player.invulnerableUntil = 0;
    damagePlayer(100, now);
  }
}

function canStandHere(x, y) {
  const standingY = y + player.h - player.standingH;
  const standingBounds = {
    x,
    y: standingY,
    w: player.w,
    h: player.standingH,
  };
  return !state.stage.lowCeilings.some((ceiling) => rectsOverlap(standingBounds, ceiling));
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
  body.x = clamp(body.x, 0, state.stage.width - body.w);
  if (body !== player && Number.isFinite(body.arenaMin) && Number.isFinite(body.arenaMax)) {
    body.x = clamp(body.x, body.arenaMin, body.arenaMax - body.w);
  }
  if (body === player && !player.crouching) {
    for (const ceiling of state.stage.lowCeilings) {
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
  for (const obstacle of closedObstacles()) {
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
  const ceiling = state.stage.ceiling ?? CEILING;
  if (body === player && body.y < ceiling) {
    body.y = ceiling;
    body.vy = Math.max(0, body.vy);
  }
  body.grounded = false;

  if (body.vy >= 0) {
    for (const platform of state.stage.platforms) {
      if (body === player && !platform.noDrop && performance.now() < player.dropThroughUntil && platform.y < GROUND) continue;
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
  const dx = (targetX - originX) / shotDistance;
  const dy = (targetY - originY) / shotDistance;
  state.enemyProjectiles.push({
    x: originX,
    y: originY,
    vx: dx * ENEMY_SHOT_SPEED,
    vy: dy * ENEMY_SHOT_SPEED,
    r: 7,
    distance: 0,
    maxDistance: ENEMY_SHOT_RANGE,
  });
  enemy.muzzle = { x: originX + dx * 23, y: originY + dy * 23, until: now + 100 };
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
    enemy.vx = enemy.dashDirection * dashSpeed * (enemy.crawling ? 0.53 : 1);
  } else if (active && gap > meleeRange) {
    enemy.facing = Math.sign(distance);
    enemy.vx = enemy.facing * walkSpeed * (enemy.crawling ? 0.58 : 1);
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
    const detectionRange = enemy.crawling ? VENT_WIDTH
      : enemy.behavior === "dash" ? DASH_ENEMY_RULES.detectionRange : 580;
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
    } else if (enemy.behavior === "patrol") {
      if (enemy.x <= enemy.arenaMin + 1) enemy.facing = 1;
      if (enemy.x + enemy.w >= enemy.arenaMax - 1) enemy.facing = -1;
      enemy.vx = enemy.facing * 71;
      if (sameLane && Math.abs(distance) <= meleeRange && Math.sign(distance) === enemy.facing && now >= enemy.nextAttack) {
        enemy.nextAttack = now + 1120;
        enemy.attackUntil = now + 180;
        damagePlayer(12, now);
      }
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
      if (!state.vent && player.vy > 150 && player.y + player.h < enemy.y + 24) {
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
  if (attackKind === "hat") return false;
  const playerCenterX = player.x + player.w / 2;
  const playerCenterY = player.y + player.h / 2;
  const enemyCenterX = enemy.x + enemy.w / 2;
  const enemyCenterY = enemy.y + enemy.h / 2;
  return closedObstacles().some((obstacle) => {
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
    if (closedObstacles().some((obstacle) => circleRectOverlap(projectile, obstacle))) {
      projectile.distance = projectile.maxDistance;
      spawnDust(projectile.x, projectile.y, 5, 0.6);
      continue;
    }
    for (const enemy of state.enemies) {
      if (!enemy.alive || projectile.distance >= projectile.maxDistance) continue;
      if (circleRectOverlap(projectile, enemy)) {
        damageEnemy(enemy, 1, "shot", Math.sign(projectile.vx), now);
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
    if (closedObstacles().some((obstacle) => circleRectOverlap(projectile, obstacle))) {
      projectile.distance = projectile.maxDistance;
      continue;
    }
    if (projectile.distance < projectile.maxDistance && circleRectOverlap(projectile, player)) {
      damagePlayer(14, now);
      projectile.distance = projectile.maxDistance;
    }
  }

  const top = state.stage.ceiling ?? 0;
  const inFlight = (shot) => shot.distance < shot.maxDistance &&
    shot.x > 0 && shot.x < state.stage.width && shot.y > top && shot.y < H;
  state.projectiles = state.projectiles.filter(inFlight);
  state.enemyProjectiles = state.enemyProjectiles.filter(inFlight);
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
    for (const platform of state.stage.platforms) {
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
    const ammo = pickup.kind === "ammo";
    const keycard = pickup.kind === "keycard";
    const canCollect = keycard ? state.roof?.active === pickup.room : ammo ? player.ammo < 3 : player.hp < 100;
    if (!pickup.collected && canCollect && rectsOverlap(player, pickup)) {
      pickup.collected = true;
      if (keycard) state.roof.card = pickup.room;
      else if (ammo) player.ammo = 3;
      else player.hp = Math.min(100, player.hp + 25);
      playSound("pickup");
      updateHud();
      spawnDust(pickup.x + pickup.w / 2, pickup.y + pickup.h / 2, 8, 0.8);
    }
  }
  state.pickups = state.pickups.filter((pickup) => !pickup.collected && (pickup.persistent || pickup.age < 12000));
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
    dropRoofKeycard(enemy);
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
    startKnockout("player", now);
  }
}

function beginBossEntry(door) {
  const targetX = door.x + (door.w - player.w) / 2;
  const travel = Math.max(435, Math.abs(targetX - player.x) * (state.vent ? 5.2 : 3.6));
  state.bossEntry = { door, elapsed: 0, fromX: player.x, targetX, travel, duration: travel + 400, hatOn: !state.hat };
  state.message = "";
  player.vx = 0;
  player.vy = 0;
  player.slam = false;
  if (!state.vent) setCrouching(false);
  player.facing = Math.sign(targetX - player.x) || 1;
  clearInputState();
  playSound("gate");
}

function updateBossEntry(dt, now) {
  const entry = state.bossEntry;
  entry.elapsed += dt * 1000;
  const distance = smooth01((entry.elapsed - 65) / entry.travel);
  player.x = entry.fromX + (entry.targetX - entry.fromX) * distance;
  if (entry.elapsed < entry.duration) return;
  if (state.stage === BASE_STAGE) {
    openStagePicker(true);
  } else if (state.stage === PROLOGUE_STAGE) {
    startCampaignStage({ checkpoint: "tower", hp: player.hp }, now);
    beginArrival(TOWER_ENTRY);
  } else if (state.vent) {
    startCampaignStage({ checkpoint: "roof", hp: player.hp }, now);
    beginArrival(ROOF_HATCH);
  } else if (state.secret) {
    const solved = state.secret.solved;
    startCampaignStage({ checkpoint: "pilot", approach: "behind", hp: player.hp }, now, { deferPilot: true });
    state.roof.secretExit = solved ? "bypass" : "fight";
    beginArrival(SECRET_ROOF_HATCH);
  } else {
    state.runCheckpoint = { checkpoint: "boss", x: BOSS_ENTRANCE.x - 50, hp: player.hp };
    writeSave(state.runCheckpoint);
    showBossBriefing(now);
  }
}

function showBossBriefing(now, variant) {
  startBossBattle(now, variant);
  state.running = false;
  document.getElementById("bossBriefingTitle").textContent = bossName(state.boss);
  document.getElementById("bossBriefingText").textContent = variant === "hound"
    ? "Послушай лай, затем повтори его ритм по нижней дорожке."
    : "Попадай в ритм, станцуй лучше, чем босс, покажи, кто здесь звезда, затанцуй его до смерти.";
  ui.bossBriefing.showModal();
}

function bossName(boss) {
  return boss.variant === "pilot" ? "Техно-ниндзя" : boss.variant === "hound" ? VOLCANO_NAMES.hound : "Босс";
}

function startBriefedBattle() {
  if (!ui.bossBriefing.open || portraitQuery?.matches) return;
  ui.bossBriefing.close();
  ensureAudio();
  clearInputState();
  const now = performance.now();
  state.boss.startedAt = now;
  state.boss.pausedAt = null;
  state.running = true;
  state.lastTime = now;
  updateSoundtrack(now);
}

function createBossState(now, variant = "director") {
  const maxHp = variant === "pilot" ? 280 : variant === "hound" ? 125 : BOSS_HP;
  return {
    variant,
    score: variant === "pilot" ? PILOT_SCORE : variant === "hound" ? HOUND_SCORE : DIRECTOR_SCORE,
    tapSustain: variant === "pilot" ? 0.36 : variant === "hound" ? 0.17 : 0.34,
    hp: maxHp,
    maxHp,
    startedAt: now,
    pausedAt: null,
    noteCursor: 0,
    notes: [],
    holding: null,
    regrabUntil: null,
    combo: 0,
    lastGrade: "",
    gradeUntil: 0,
    hitFlashUntil: 0,
    lastHitAt: null,
    lastHitDamage: 0,
    lastMissAt: null,
    missStreak: 0,
    defeated: false,
  };
}

function startBossBattle(now = performance.now(), variant = "director") {
  const pilot = variant === "pilot";
  stopSoundtrack(pilot ? 0.073 : 0.008);
  state.mode = "boss";
  syncTouchLabels(true);
  state.boss = createBossState(now + (pilot ? 120 : 0), variant);
  if (pilot) {
    state.boss.behind = state.runCheckpoint.approach === "behind";
    state.boss.viewFromX = state.cameraX;
    state.boss.heroFromX = player.x + player.w / 2;
  }
  state.bossEntry = null;
  state.knockout = null;
  state.attacks = [];
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.enemyAreas = [];
  state.pickups = [];
  state.particles = [];
  state.hat = null;
  state.cameraX = pilot ? pilotViewX(state.boss) : 0;
  clearInputState();
  player.facing = pilot && state.boss.behind ? -1 : 1;
  player.vx = 0;
  player.vy = 0;
  player.slam = false;
  setCrouching(false);
  state.message = "";
  state.messageUntil = 0;
  state.running = true;
  state.lastTime = now;
  updateHud();
}

function syncBossTimeline(now) {
  const boss = state.boss;
  if (!boss || state.knockout) return;
  if (!state.running || document.hidden) {
    boss.pausedAt ??= bossPresentationTime(now);
    return;
  }
  if (boss.pausedAt === null) return;

  const delay = now - boss.pausedAt;
  boss.pausedAt = null;
  boss.startedAt += delay;
  for (const note of boss.notes) {
    note.hitAt += delay;
    note.endAt += delay;
    if (note.missAt !== undefined) note.missAt += delay;
  }
  if (boss.holding) boss.regrabUntil = now + 250;
  for (const field of ["gradeUntil", "hitFlashUntil"]) {
    if (boss[field]) boss[field] += delay;
  }
  if (boss.lastHitAt !== null) boss.lastHitAt += delay;
  if (boss.lastMissAt !== null) boss.lastMissAt += delay;
  if (state.message) state.messageUntil += delay;
}

function queueBossNotes(boss, now) {
  const { chart, stepMs, steps } = boss.score;
  while (true) {
    const id = boss.noteCursor;
    const entry = chart[id % chart.length];
    const step = BOSS_INTRO_STEPS + Math.floor(id / chart.length) * steps + entry.step;
    const hitAt = boss.startedAt + step * stepMs;
    if (hitAt - now > BOSS_NOTE_TRAVEL) break;
    boss.notes.push({ ...entry, id, hitAt, endAt: hitAt + entry.hold * stepMs,
      soundStep: step, accepted: false, hit: false, missed: false });
    boss.noteCursor += 1;
  }
}

function updateBoss(dt, now) {
  const boss = state.boss;
  if (boss?.exit) {
    boss.exit.elapsed += dt;
    const moving = travel01((boss.exit.elapsed - 0.35) / 3.2);
    boss.exit.x = BOSS_HERO_X + (W - 95 - BOSS_HERO_X) * moving;
    if (boss.exit.elapsed >= 3.8) startCampaignStage({ checkpoint: "base", hp: player.hp }, performance.now());
    return;
  }
  if (!boss || boss.defeated) return;
  if (boss.variant === "pilot" && !boss.bladeDrawn && now - boss.startedAt >= 510) {
    boss.bladeDrawn = true;
    playSound("blade");
  }
  queueBossNotes(boss, now);
  if (boss.holding) {
    if (boss.regrabUntil !== null) {
      if (now > boss.regrabUntil) failBossNote(boss.holding, "УДЕРЖИВАЙ", now);
    } else if (rhythmHeld() && now >= boss.holding.endAt) {
      finishBossNote(boss.holding, now);
    } else if (!rhythmHeld()) {
      releaseBossHold(now);
    }
  }

  for (const note of boss.notes) {
    if (!state.running) break;
    if (note === boss.holding || note.hit || note.missed || now - note.hitAt <= note.window) continue;
    failBossNote(note, "МИМО", now);
  }
  boss.notes = boss.notes.filter((note) => now - Math.max(note.endAt, note.missAt ?? 0) < 420);
}

function bossHit(now = performance.now()) {
  const boss = state.boss;
  if (!boss || boss.defeated || !state.running || document.hidden) return;
  syncBossTimeline(now);
  const inputTime = now;
  now = bossPresentationTime(inputTime);
  queueBossNotes(boss, now);
  if (boss.holding) {
    if (boss.regrabUntil !== null) {
      if (now > boss.regrabUntil) {
        failBossNote(boss.holding, "УДЕРЖИВАЙ", now);
      } else {
        boss.regrabUntil = null;
        if (now >= boss.holding.endAt) finishBossNote(boss.holding, now);
        else updateSoundtrack(inputTime);
      }
    }
    return;
  }
  let best = null;
  let bestDelta = Infinity;
  for (const note of boss.notes) {
    if (note.hit || note.missed) continue;
    const delta = Math.abs(note.hitAt - now);
    if (delta <= note.window && delta < bestDelta) {
      best = note;
      bestDelta = delta;
    }
  }
  if (!best) {
    const firstHitAt = boss.startedAt + (BOSS_INTRO_STEPS + boss.score.chart[0].step) * boss.score.stepMs;
    if (now < firstHitAt - boss.score.chart[0].window) return;
    if (boss.variant === "hound" && !houndTiming(boss, now).answering) return;
    missBossBeat(3, "НЕ В ТАКТ", now);
    return;
  }
  best.perfect = bestDelta <= Math.min(70, best.window * 0.63);
  best.accepted = true;
  if (best.hold) {
    boss.holding = best;
    boss.missStreak = 0;
    updateSoundtrack(inputTime);
  } else finishBossNote(best, now);
}

function releaseBossHold(now) {
  const boss = state.boss;
  const note = boss?.holding;
  if (!note || boss.regrabUntil !== null) return;
  if (now >= note.endAt - BOSS_HOLD_GRACE) finishBossNote(note, now);
  else failBossNote(note, "РАНО ОТПУСТИЛ", now);
}

function failBossNote(note, grade, now) {
  const boss = state.boss;
  note.missed = true;
  note.missAt = now;
  if (boss.holding === note) {
    boss.holding = null;
    boss.regrabUntil = null;
    stopBossLead(note);
  }
  missBossBeat(8, grade, now);
}

function finishBossNote(note, now) {
  const boss = state.boss;
  if (boss.holding === note) {
    boss.holding = null;
    boss.regrabUntil = null;
  }
  note.hit = true;
  boss.combo += 1;
  boss.missStreak = 0;
  const damage = note.perfect ? 6 + Math.min(5, Math.floor(boss.combo / 4)) : 4;
  boss.hp = Math.max(0, boss.hp - damage);
  boss.lastHitAt = now;
  boss.lastHitDamage = damage;
  boss.hitFlashUntil = now + 120;
  boss.lastGrade = note.perfect ? "ТОЧНО" : "В ТАКТ";
  boss.gradeUntil = now + 520;
  if (boss.variant === "hound") {
    boss.hitHead = note.head;
    const head = HOUND_HEADS[note.head];
    spawnDust(head.x - 35, head.y + 16, damage + 4, 1.4);
  } else spawnDirectorHit(damage);
  updateSoundtrack(performance.now());
  if (boss.hp <= 0) {
    const soundEnd = note.hold ? note.endAt + 42 : note.hitAt + boss.tapSustain * 1000;
    winBoss(now, Math.max(now, soundEnd));
  }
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
  const { x, y, w } = bossHeroBounds(boss, now);
  for (let i = 0; i < 7; i += 1) {
    state.particles.push({
      x: x + w - 20, y: y + 32, vx: random(-165, 115), vy: random(-150, -30),
      life: 220, maxLife: 220, size: i % 2 ? 4 : 8, color: i % 2 ? "#f5b88b" : "#df695c",
    });
  }
  updateHud();
  if (player.hp <= 0) {
    startKnockout("player", now);
  }
}

function winBoss(now, leadAt = now) {
  const boss = state.boss;
  if (!boss || boss.defeated) return;
  boss.defeated = true;
  boss.healed = Math.min(100 - player.hp, boss.combo);
  player.hp += boss.healed;
  updateHud();
  boss.musicEndsAt = leadAt + 280;
  boss.lastGrade = "БОСС ПОВЕРЖЁН";
  boss.gradeUntil = now + 2400;
  if (boss.variant === "director") completePrologue();
  startKnockout("boss", now);
}

function startKnockout(loser, now) {
  if (state.knockout) return;
  const inArena = state.mode === "boss";
  const actor = inArena ? bossHeroPose(state.boss, now).actor : player;
  const foot = actor.y + actor.h;
  const floor = inArena ? DIRECTOR_FLOOR : state.stage.platforms.reduce((nearest, platform) => (
    actor.x + actor.w > platform.x && actor.x < platform.x + platform.w && platform.y >= foot - 5
      ? Math.min(nearest, platform.y)
      : nearest
  ), H + 180);
  state.knockout = { loser, at: now, elapsed: 0, x: actor.x + actor.w / 2, foot, floor,
    facing: actor.facing, hatOn: !state.hat, landed: false, shown: false };
  state.running = false;
  clearInputState();
}

function advanceKnockout(dt) {
  const fall = state.knockout;
  if (!fall || fall.shown) return;
  const timing = KNOCKOUT_BEATS[fall.loser];
  fall.elapsed += dt * 1000;
  if (!fall.landed && fall.elapsed >= timing.land) {
    fall.landed = true;
    if (fall.floor < H) {
      if (fall.loser === "boss") {
        playSound("bossFall");
        spawnDirectorCrash(fall.floor);
      } else {
        playSound("fall");
        spawnDust(fall.x, fall.floor - 4, 12, 1.1);
      }
    }
  }
  if (fall.elapsed >= timing.result) {
    fall.shown = true;
    if (fall.loser !== "boss") ui.defeat.showModal();
    else if (state.boss.variant === "pilot") startRoofDeparture();
    else if (state.boss.variant === "hound") {
      state.knockout = null;
      state.boss.exit = { x: BOSS_HERO_X, elapsed: 0 };
      state.running = true;
    }
    else {
      state.officeCrawl = { elapsed: 0 };
      state.running = true;
    }
  }
}

function startRoofDeparture() {
  const bypass = !!state.roof.overload;
  const behind = bypass || !!state.boss?.behind;
  const viewX = state.boss ? pilotViewX(state.boss) : state.cameraX;
  const center = state.boss ? pilotHeroWorldX(state.boss) : player.x + player.w / 2;
  const boss = state.boss;
  const rhythmTime = boss ? bossPresentationTime(performance.now()) : 0;
  const step = boss ? (rhythmTime - boss.startedAt) / boss.score.stepMs : 0;
  const [root] = PILOT_HARMONY[Math.max(0, Math.floor((step - BOSS_INTRO_STEPS) / BOSS_PHRASE_STEPS)) % PILOT_HARMONY.length];
  const at = boss && soundtrack.bossAudioOrigin != null && audioContext?.state === "running"
    ? soundtrack.bossAudioOrigin + Math.ceil((audioContext.currentTime + 0.04 - soundtrack.bossAudioOrigin) /
      (PILOT_SCORE.beatMs / 1000)) * PILOT_SCORE.beatMs / 1000 : null;
  state.mode = "level";
  state.boss = null;
  state.knockout = null;
  state.particles = [];
  state.roof.elapsed = Math.max(state.roof.elapsed, 440);
  state.cameraX = viewX;
  player.x = center - player.w / 2;
  player.facing = 1;
  placeOnPlatform(player, GROUND);
  state.roof.overload = null;
  const boardMs = behind ? 980 : ROOF_BOARD_MS;
  state.roof.departure = { elapsed: 0, fromX: player.x, hatOn: true, bypass, behind, boardMs, scoreBridge: { root, at } };
  syncTouchLabels(false);
  updateHud();
  state.running = true;
}

function updatePilotOverload(dt) {
  const overload = state.roof.overload;
  overload.elapsed += dt * 1000;
  const x = PILOT_ARENA_X + PILOT_CENTER_X;
  if (!overload.burst && overload.elapsed >= 1190) {
    overload.burst = true;
    playSound("gate");
    playSound("bossFall");
    for (let i = 0; i < (reducedMotionQuery?.matches ? 9 : 26); i++) {
      state.particles.push({
        x: x + random(-16, 16), y: GROUND - PILOT.h + 15,
        vx: random(-220, 220), vy: random(-270, -40), life: 760, maxLife: 760,
        size: [3, 5, 7][i % 3], color: ["#ffe0a6", "#9ae4ed", "#718199", "#343849"][i % 4],
      });
    }
  }
  updateParticles(dt);
  if (overload.elapsed >= 2280) startRoofDeparture();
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
  const x = fightingBossX() - (state.boss?.variant === "pilot" ? 14 : 58);
  for (let i = 0; i < 6 + damage; i += 1) {
    const life = random(185, 415);
    state.particles.push({
      x: x + random(-5, 9),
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

function spawnDirectorCrash(floor) {
  const reduced = reducedMotionQuery?.matches;
  const colors = ["#771f37", "#a33449", "#d34b52", "#fa7363"];
  const count = reduced ? 12 : 28;
  const x = fightingBossX();
  spawnDust(x - 52, floor - 4, 12, 1.4);
  spawnDust(x + 29, floor - 4, 10, 1.5);
  for (let i = 0; i < count; i += 1) {
    const life = random(350, 640);
    state.particles.push({
      x: x + random(34, 96), y: floor - random(8, 29),
      vx: random(-220, 202), vy: random(-205, -58), life, maxLife: life,
      size: i % 5 === 0 ? 8 : i % 3 === 0 ? 6 : 4, color: colors[i % colors.length], floor,
    });
  }
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 220 * dt;
    if (particle.floor !== undefined && particle.y + particle.size > particle.floor) {
      particle.y = particle.floor - particle.size;
      particle.vy = 0;
      particle.vx = 0;
    }
    particle.life -= dt * 1000;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function draw(now) {
  drawScene(now);
  if (displayRatio !== (window.devicePixelRatio || 1)) fitDisplay();
  display.drawImage(sceneCanvas, 0, 0, canvas.width, canvas.height);
}

function levelWorldOffset() {
  if (state.vent) return mobileLandscapeQuery?.matches ? -152 : -122;
  if (state.roof?.departure) return DIRECTOR_FLOOR - GROUND;
  if (state.roof?.overload) {
    const from = mobileLandscapeQuery?.matches ? MOBILE_WORLD_Y : 0;
    return Math.round(from + (DIRECTOR_FLOOR - GROUND - from) * smooth01(state.roof.overload.elapsed / 700));
  }
  return mobileLandscapeQuery?.matches ? MOBILE_WORLD_Y : 0;
}

function drawScene(now) {
  ctx.clearRect(0, 0, W, H);
  if (portraitQuery?.matches) drawRotatePanorama(now);
  const onTitle = !ui.start.classList.contains("is-hidden");
  if (!onTitle && state.mode === "boss") {
    drawBoss(now);
    return;
  }
  if (!onTitle && state.mode === "expedition") {
    drawExpedition();
    return;
  }
  const worldY = state.stage === BASE_STAGE ? 0 : levelWorldOffset();
  const progress = onTitle
    ? (state.openingAt === null ? 0 : clamp((now - state.openingAt) / OPENING_DURATION, 0, 1))
    : 1;
  const zoomProgress = progress * progress * (3 - 2 * progress);
  const zoom = OPENING_ZOOM + (1 - OPENING_ZOOM) * zoomProgress;
  const viewY = 42 + (worldY - 42) * zoomProgress;
  const viewX = Math.round(state.cameraX);
  if (viewY > 0) sceneryRect(ctx, "#302d4d", 0, 0, W, viewY + 1);
  if (state.vent) sceneryRect(ctx, "#10121b", 0, 0, W, H);

  ctx.save();
  ctx.translate(0, viewY);
  ctx.scale(zoom, zoom);
  const cameraY = onTitle ? 0 : Math.round(state.cameraY);
  ctx.translate(-viewX, -cameraY);
  if (!onTitle && state.stage === BASE_STAGE) {
    drawVolcanoRoom(true, state.bossEntry ? smooth01(state.bossEntry.elapsed / 440) : 0, now / 1000);
    volcanoText("ВНУТРЕННЯЯ БАЗА", W / 2, 113, 19, "#a9e3d5");
  } else if (!onTitle && state.roof) drawRoof(viewX, W / zoom, now);
  else if (!onTitle && state.secret) drawSecretRoute(viewX, W / zoom);
  else if (!onTitle && state.vent) drawVent(viewX, W / zoom);
  else if (!onTitle && state.stage === TOWER_STAGE) drawStairwell(cameraY, now);
  else {
    drawBackground(viewX, W / zoom, now);
    drawPlatforms(viewX, W / zoom);
    drawObstacles();
    drawLowCeilings();
  }
  if (state.vent) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(viewX, VENT_TOP, W / zoom, GROUND - VENT_TOP);
    ctx.clip();
  }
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
  else if (state.arrival) drawArrivalPlayer();
  else if (state.roof?.departure) drawBoardingPlayer();
  else drawPlayer(now);
  drawAttacks();
  drawHat(now);
  if (state.vent) ctx.restore();
  ctx.restore();

  if (state.roof && state.roof.elapsed < 440 && !reducedMotionQuery?.matches) {
    drawSceneFade(1 - state.roof.elapsed / 440);
  }
  if (state.bossEntry && state.stage !== BASE_STAGE) drawSceneFade(smooth01((state.bossEntry.elapsed - state.bossEntry.duration + 230) / 230));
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
  const { elapsed, hatOn, door, travel } = state.bossEntry;
  const progress = smooth01((elapsed - 65) / travel);
  ctx.save();
  if (progress >= 0.92) {
    ctx.beginPath();
    ctx.rect(door.x + 8, door.y + 8, door.w - 16, door.h - 8);
    ctx.clip();
  }
  ctx.globalAlpha = 1 - smooth01((elapsed - travel - 20) / 245);
  if (door === VENT_HATCH) ctx.translate(0, -Math.round(24 * smooth01((progress - 0.47) / 0.53)));
  const walking = progress > 0.01 && progress < 0.98;
  drawBeaver(player, walking ? (Math.floor(elapsed / 94) % 2 ? "stepA" : "stepB") : "idle", hatOn);
  ctx.restore();
}

function drawArrivalPlayer() {
  const { elapsed, door } = state.arrival;
  ctx.save();
  ctx.globalAlpha = smooth01((elapsed - 78) / 218);
  if (door === ROOF_HATCH || door === SECRET_ROOF_HATCH) ctx.translate(0, Math.round(27 * (1 - smooth01(elapsed / 390))));
  drawBeaver(player, Math.floor(elapsed / 82) % 2 ? "stepA" : "stepB", true);
  ctx.restore();
}

function drawBoss(now) {
  const boss = state.boss || createBossState(now);
  const hound = boss.variant === "hound";
  now = state.knockout?.at ?? boss.pausedAt ?? now;
  if (boss.variant === "pilot") drawPilotArena(boss, now);
  else if (hound) drawVolcanoRoom(false, smooth01((boss.exit?.elapsed ?? 0) / 0.8), now / 1000 + (boss.lavaOffset ?? 0));
  else {
    drawTowerArena(now);
    const doorAge = now - boss.startedAt;
    const open = state.knockout ? 0 : clamp((640 - doorAge) / 170, 0, 1);
    drawSlidingDoor(DIRECTOR_ENTRY, ["#745f66", "#514958", "#c5a18e"], open);
    drawDirectorGrate(state.officeCrawl?.elapsed ?? 0);
  }

  if (!hound && state.knockout?.loser === "boss" && state.knockout.landed) drawDirectorImpact(state.knockout);
  if (boss.variant === "pilot") drawPilot(boss, now);
  else if (hound) drawHound(boss, now);
  else drawDirector(boss, now);
  drawParticles();

  if (state.officeCrawl) {
    drawOfficeCrawlHero();
    return;
  }
  if (boss.exit) {
    const { w, h } = BEAVER_STANDING;
    ctx.save();
    ctx.globalAlpha = 1 - smooth01((boss.exit.elapsed - 3.4) / 0.4);
    drawBeaver({ x: boss.exit.x - w / 2, y: DIRECTOR_FLOOR - h, w, h, facing: 1 },
      boss.exit.elapsed < 0.35 ? "idle" : Math.floor(boss.exit.x / 34) % 2 ? "stepA" : "stepB", true);
    ctx.restore();
    drawSceneFade(smooth01((boss.exit.elapsed - 3.48) / 0.32));
    return;
  }
  drawPlayerAvatar(boss, now);

  ctx.save();
  if (boss.variant === "pilot") ctx.globalAlpha = smooth01((now - boss.startedAt - 700) / 350);
  ctx.fillStyle = "rgba(10,10,12,.85)";
  ctx.fillRect(90, 64, W - 180, 36);
  ctx.strokeStyle = "#625b49";
  ctx.strokeRect(90, 64, W - 180, 36);
  ctx.fillStyle = "#d74742";
  ctx.fillRect(94, 68, (W - 188) * (boss.hp / boss.maxHp), 28);
  ctx.fillStyle = "#f4ecd5";
  ctx.font = "bold 17px monospace";
  ctx.textAlign = "center";
  ctx.fillText(bossName(boss), W / 2, 89);

  if (state.knockout) {
    if (boss.defeated && state.knockout.landed) {
      ctx.font = "bold 28px monospace";
      ctx.fillStyle = "#ffda9a";
      ctx.fillText("БОСС ПОВЕРЖЁН", W / 2, 143);
      if (boss.healed > 0) {
        ctx.fillStyle = "#a9e3b3";
        ctx.font = "bold 18px monospace";
        ctx.fillText(`+${boss.healed} HP`, W / 2, 171);
      }
    }
    ctx.restore();
    return;
  }

  if (hound) {
    const timing = houndTiming(boss, now);
    volcanoText(timing.step < 0 ? "ПРИГОТОВЬСЯ" : timing.call ? "СЛУШАЙ" :
      timing.answering ? "ОТВЕЧАЙ В ТАКТ" : "ПАУЗА", W / 2, 122, 18);
  } else if (boss.hp <= boss.maxHp / 3) {
    ctx.font = "bold 14px monospace";
    ctx.fillStyle = "#ffc48e";
    ctx.fillText("ФИНАЛЬНЫЙ РАУНД", W / 2, 115);
  }

  const houndTouch = hound && mobileLandscapeQuery?.matches;
  const lineX = houndTouch ? 296 : 250;
  const laneY = houndTouch ? 429 : 450;
  const missed = !boss.defeated && boss.lastMissAt !== null && boss.lastMissAt >= (boss.lastHitAt ?? -Infinity);
  const reacting = missed && now - boss.lastMissAt < 260;
  const pulse = 1 - clamp(danceBeat(boss, now).phase / 0.28, 0, 1);
  drawRhythmLane(boss, now, lineX, laneY, pulse, reacting);
  const beatsLeft = Math.ceil((boss.startedAt + BOSS_INTRO_STEPS * boss.score.stepMs - now) / boss.score.beatMs);
  if (state.running && beatsLeft > 0 && beatsLeft <= 3) {
    ctx.fillStyle = "#ffda9a";
    ctx.font = "bold 28px monospace";
    ctx.fillText(String(beatsLeft), lineX, laneY - 43);
  }

  if (boss.gradeUntil > now) {
    ctx.fillStyle = missed ? "#ff7865" : "#f0d06c";
    ctx.font = "bold 30px monospace";
    ctx.fillText(boss.lastGrade, hound ? 200 : W / 2, hound ? 224 : 140);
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
  ctx.restore();
}

function drawDirectorImpact(fall) {
  const x = fightingBossX() + 42;
  const y = fall.floor;
  sceneryRect(ctx, "#4a2436", x - 12, y - 3, 92, 7);
  sceneryRect(ctx, "#702b40", x + 7, y, 65, 5);
  sceneryRect(ctx, "#a33449", x + 35, y + 2, 28, 4);
  for (const [dx, dy, size] of [[-26, 3, 5], [-8, 9, 4], [22, 7, 6], [84, 5, 6], [97, 8, 4]]) {
    sceneryRect(ctx, "#8c3144", x + dx, y + dy, size, 3);
  }
  const age = fall.elapsed - KNOCKOUT_BEATS.boss.land;
  if (age >= 180 || reducedMotionQuery?.matches) return;
  const span = Math.round(44 + age * 0.52);
  const ink = `rgba(255,195,156,${Math.max(0, 0.75 * (1 - age / 180))})`;
  sceneryRect(ctx, ink, x - span - 36, y + 5, 26, 3);
  sceneryRect(ctx, ink, x - span - 19, y + 1, 21, 3);
  sceneryRect(ctx, ink, x + span - 5, y + 1, 29, 3);
  sceneryRect(ctx, ink, x + span + 14, y + 5, 17, 3);
}

function drawRhythmLane(boss, now, lineX, laneY, pulse, reacting) {
  const endX = boss.variant === "hound" && mobileLandscapeQuery?.matches ? 660 : W - 95;
  const held = boss.holding && boss.regrabUntil === null;
  const noteX = (at) => Math.round(lineX + (at - now) * 0.34);
  sceneryRect(ctx, "#302d3b", lineX - 45, laneY - 21, endX - lineX + 45, 42);
  sceneryRect(ctx, "#6d5f60", lineX - 45, laneY - 1, endX - lineX + 45, 2);
  sceneryRect(ctx, reacting ? "#ff7865" : held ? "#94e6d0" : "#f0d06c",
    lineX - 2, laneY - 36, Math.round(3 + pulse * 3), 72);

  if (boss.variant === "hound") {
    const { step, answering } = houndTiming(boss, now);
    if (!answering) {
      const phrase = Math.max(0, Math.floor(step / HOUND_PHRASE_STEPS));
      for (const [offset, head] of HOUND_LINES[phrase % HOUND_LINES.length][2]) {
        const x = noteX(boss.startedAt + (BOSS_INTRO_STEPS + phrase * HOUND_PHRASE_STEPS + offset) * boss.score.stepMs);
        if (x < lineX - 18 || x > endX) continue;
        ctx.beginPath();
        ctx.arc(x, laneY, 10, 0, Math.PI * 2);
        ctx.strokeStyle = HOUND_HEADS[head].ink;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      return;
    }
  }
  for (const note of boss.notes) {
    if (note.hit) continue;
    if (note.missed) {
      if (now - note.missAt < 155) {
        ctx.strokeStyle = "#ff7865";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lineX - 12, laneY - 12);
        ctx.lineTo(lineX + 12, laneY + 12);
        ctx.moveTo(lineX + 12, laneY - 12);
        ctx.lineTo(lineX - 12, laneY + 12);
        ctx.stroke();
      }
      continue;
    }
    const active = note === boss.holding;
    const x = active ? Math.max(lineX, noteX(note.hitAt)) : noteX(note.hitAt);
    if (x < lineX - 59 || x > endX) continue;
    if (note.hold) {
      const end = clamp(noteX(note.endAt), x, endX);
      sceneryRect(ctx, "#203d45", x, laneY - 10, end - x, 20);
      sceneryRect(ctx, active ? "#94e6d0" : "#61b8b2", x, laneY - 4, end - x, 8);
      sceneryRect(ctx, "#9cd6c8", end - 3, laneY - 11, 4, 22);
      sceneryRect(ctx, "#173d46", x - 13, laneY - 15, 26, 30);
      sceneryRect(ctx, active ? "#b9f4d8" : "#75c8bb", x - 9, laneY - 11, 18, 22);
    } else {
      ctx.fillStyle = boss.variant === "hound" ? HOUND_HEADS[note.head].dark : "#d74742";
      ctx.beginPath();
      ctx.arc(x, laneY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = boss.variant === "hound" ? HOUND_HEADS[note.head].ink : "#f0d06c";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

function pilotStageView(boss, now) {
  const end = pilotViewX(boss);
  const elapsed = now - (boss.startedAt - 120);
  const progress = smooth01(elapsed / PILOT_APPROACH_MS);
  const walk = travel01(elapsed / (PILOT_APPROACH_MS - 85));
  const viewFrom = boss.viewFromX ?? end;
  const heroEnd = pilotHeroWorldX(boss);
  const heroFrom = boss.heroFromX ?? heroEnd;
  const x = viewFrom + (end - viewFrom) * progress;
  const startFloor = GROUND + (mobileLandscapeQuery?.matches ? MOBILE_WORLD_Y : 0);
  return {
    x, floor: Math.round(startFloor + (DIRECTOR_FLOOR - startFloor) * progress),
    heroX: heroFrom + (heroEnd - heroFrom) * walk - x,
  };
}

function pilotViewX(boss) {
  return boss.behind ? PILOT_REAR_VIEW_X : PILOT_ARENA_X;
}

function pilotHeroWorldX(boss) {
  return pilotViewX(boss) + (boss.behind ? PILOT_REAR_HERO_X : PILOT_HERO_X);
}

function fightingBossX() {
  if (state.boss?.variant === "hound") return 592;
  return state.boss?.variant === "pilot" ? PILOT_ARENA_X + PILOT_CENTER_X - pilotViewX(state.boss) : DIRECTOR_X;
}

function bossHeroBounds(boss, now) {
  const { w, h } = BEAVER_STANDING;
  const view = boss?.variant === "pilot" ? pilotStageView(boss, now) : { heroX: BOSS_HERO_X, floor: DIRECTOR_FLOOR };
  return { x: Math.round(view.heroX - w / 2), y: view.floor - h, w, h, facing: boss?.behind ? -1 : 1 };
}

function danceBeat(boss, now) {
  const beat = Math.max(0, (now - boss.startedAt) / boss.score.beatMs);
  const index = Math.floor(beat);
  const phase = beat - index;
  return { index, phase, side: index % 2 ? -1 : 1, pulse: Math.sin(phase * Math.PI) };
}

function danceAccent(beat) {
  return beat.phase >= 0.08 && beat.phase < 0.73 ? [1, 2, 3, 2][beat.index % 4] : 0;
}

const DIRECTOR_ARMS = [
  [[-3, 5, -4, 8], [3, 5, 4, 8]],
  [[-6, -1, -8, -8], [5, 2, 8, 1]],
  [[-6, 0, -9, -2], [6, -2, 8, -8]],
  [[-6, -3, -8, -9], [6, -3, 8, -9]],
  [[-5, 2, -3, -4], [5, 1, 3, -4]],
];

function drawDanceArm(originX, originY, pixel, [elbowX, elbowY, fistX, fistY], width, palette) {
  const x = Math.round(originX);
  const y = Math.round(originY);
  const cells = [];
  function segment(x1, y1, x2, y2) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let i = 0; i <= steps; i += 1) {
      const progress = steps ? i / steps : 0;
      cells.push([Math.round(x1 + (x2 - x1) * progress), Math.round(y1 + (y2 - y1) * progress)]);
    }
  }
  const square = (ink, px, py, w, h = w) => sceneryRect(ctx, ink, x + px * pixel, y + py * pixel, w * pixel, h * pixel);
  segment(0, 0, elbowX, elbowY);
  segment(elbowX, elbowY, fistX, fistY);
  const [ink, cuff, light, skin, glint] = palette;
  for (const [px, py] of cells) square(ink, px - width, py - width, width * 2 + 1);
  for (const [px, py] of cells) square(cuff, px - width + 1, py - width + 1, width * 2 - 1);
  for (const [px, py] of cells) square(light, px - width + 1, py - width + 1, 1);
  square(ink, fistX - width, fistY - width - 1, width * 2 + 1, width * 2 + 2);
  square(skin, fistX - width + 1, fistY - width, width * 2 - 1, width * 2);
  square(glint, fistX - width + 1, fistY - width, width, 1);
}

function bossHeroPose(boss, now) {
  const actor = bossHeroBounds(boss, now);
  if (boss.variant === "hound" && now - boss.startedAt < 620) return { actor, pose: "idle" };
  const entranceAge = now - boss.startedAt + 120;
  if (boss.variant === "pilot" && entranceAge < PILOT_APPROACH_MS - 85) {
    return { actor, pose: Math.floor(Math.max(0, entranceAge) / 99) % 2 ? "stepA" : "stepB" };
  }
  const beat = danceBeat(boss, now);
  const hitAge = now - (boss.lastHitAt ?? -Infinity);
  const missAge = now - (boss.lastMissAt ?? -Infinity);
  const motion = reducedMotionQuery?.matches ? 0.3 : 1;
  if (missAge < hitAge && missAge < 350) {
    const impact = 1 - missAge / 350;
    actor.x -= actor.facing * Math.round(32 * impact * motion / 4) * 4;
    const h = BEAVER_CROUCHING.h;
    actor.y = actor.y + actor.h - h - Math.round(Math.sin(impact * Math.PI) * 8 * motion);
    actor.h = h;
    actor.crouching = true;
    return { actor, pose: missAge < 140 ? "stepB" : "stepA", hurt: missAge < 135 };
  }
  const flourish = Math.min(3, boss.combo);
  actor.x += Math.round(beat.side * (8 + 4 * flourish) * beat.pulse * motion / 4) * 4;
  actor.y -= Math.round((4 + 4 * flourish) * beat.pulse * motion / 4) * 4;
  const tail = hitAge < TAIL_ATTACK_DURATION && hitAge < missAge ? hitAge : null;
  const wave = beat.index % 2 === 1 && beat.phase > 0.12 && beat.phase < 0.8;
  const pose = wave ? (beat.index % 4 === 1 ? "pawUp" : "pawOut")
    : flourish >= 2 && beat.index % 4 === 3 && beat.phase < 0.62 ? "air" : beat.side > 0 ? "stepA" : "stepB";
  return { actor, pose, tail };
}

function drawPlayerAvatar(boss, now) {
  if (state.knockout?.loser === "player") {
    drawFallenHero();
    return;
  }
  if (state.knockout?.loser === "boss" && state.knockout.elapsed > TAIL_ATTACK_DURATION) {
    drawBeaver(bossHeroBounds(boss, now), "idle", true);
    return;
  }
  if (boss.variant === "director" && now - boss.startedAt < 480) {
    const age = Math.max(0, now - boss.startedAt);
    const actor = bossHeroBounds(boss, now);
    actor.x -= Math.round(57 * (1 - clamp(age / 460, 0, 1)));
    ctx.save();
    ctx.globalAlpha = clamp((age + 30) / 170, 0, 1);
    drawBeaver(actor, Math.floor(age / 85) % 2 ? "stepA" : "stepB", true);
    ctx.restore();
    return;
  }
  const { actor, pose, tail, hurt } = bossHeroPose(boss, now);
  const floor = boss.variant === "pilot" ? pilotStageView(boss, now).floor : DIRECTOR_FLOOR;
  sceneryRect(ctx, "#272a38", actor.x + 6, floor - 1, actor.w - 12, 4);
  if (tail !== null && tail !== undefined) {
    drawBeaverTailAttack(actor, { direction: actor.facing, age: tail, duration: TAIL_ATTACK_DURATION }, true, false);
  } else drawBeaver(actor, pose, true, hurt ? BEAVER_PALETTE.o : undefined);
}

const SCENERY_PIXEL = 4;
const SCENERY_HEIGHT = Math.ceil((H + Math.abs(MOBILE_WORLD_Y)) / SCENERY_PIXEL);
const CLOUDS = [
  [12, 42, 63, "#855b6a", 0.9], [104, 31, 83, "#694a60", 1.4], [174, 53, 56, "#b37375", 2.2],
  [30, 66, 105, "#d88780", 1.15], [151, 77, 42, "#e99c7e", 1.75], [203, 70, 38, "#efaa85", 1.35],
];
let duskLayers;
let towerSky;
let portraitView;

function sceneryRect(paint, ink, x, y, w, h) {
  paint.fillStyle = ink;
  paint.fillRect(x, y, w, h);
}

function sceneryLayer(parallax, render, worldWidth = WORLD_W) {
  const tile = document.createElement("canvas");
  const width = Math.max(W / OPENING_ZOOM, W + (worldWidth - W) * parallax);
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
    const dx = Math.floor(Math.sqrt(sun.radius ** 2 - dy ** 2) * (sun.aspect ?? 1));
    sceneryRect(paint, dy < 6 ? "#ffdb9d" : "#f6ba83", sun.x - dx, sun.y + dy, dx * 2 + 1, 1);
  }
  for (const [x, y] of [[22, 16], [78, 19], [126, 11], [162, 20], [211, 13]]) {
    sceneryRect(paint, "#bd8b8b", x, y, 1, 1);
  }
}

function drawCloudDrift(paint, width, now, scale) {
  const seconds = reducedMotionQuery?.matches ? 0 : now / 1000;
  for (const [x, y, w, ink, speed] of CLOUDS) {
    const cycle = width + w + 70;
    const left = ((x + w + 55 + seconds * speed) % cycle) - w - 55;
    sceneryRect(paint, ink, (left + 7) * scale, y * scale, (w - 12) * scale, scale);
    sceneryRect(paint, ink, left * scale, (y + 1) * scale, w * scale, 2 * scale);
    sceneryRect(paint, ink, (left + 19) * scale, (y + 3) * scale, (w - 26) * scale, scale);
  }
}

function drawRotatePanorama(now) {
  if (!portraitView) {
    const canvas = document.getElementById("rotatePanorama");
    const skyline = document.createElement("canvas");
    const sky = document.createElement("canvas");
    sky.width = skyline.width = canvas.width;
    sky.height = skyline.height = canvas.height;
    const skyPaint = sky.getContext("2d");
    const city = skyline.getContext("2d");
    sceneryRect(skyPaint, "#776679", 0, 0, canvas.width, canvas.height);
    skyPaint.scale(1, 2.2);
    paintDuskSky(skyPaint, canvas.width, { x: 146, y: 58, radius: 16, aspect: 2.2 });
    city.save();
    city.translate(0, 96);
    city.scale(1, 1.55);
    paintSkyline(city, canvas.width, false);
    city.translate(-11, 23);
    paintSkyline(city, canvas.width + 12, true);
    city.restore();
    sceneryRect(city, "#263240", 0, 316, canvas.width, canvas.height - 316);
    for (const [x, scale] of [[-5, 1.35], [24, 0.9], [197, 1.32], [220, 1.5]]) {
      paintParkTree(city, x, 350, scale, false);
    }
    sceneryRect(city, "rgba(22,22,32,.34)", 0, 0, canvas.width, canvas.height);
    portraitView = { paint: canvas.getContext("2d"), sky, skyline };
  }
  const { paint, sky, skyline } = portraitView;
  paint.drawImage(sky, 0, 0);
  paint.save();
  paint.scale(1, 2.2);
  drawCloudDrift(paint, sky.width, now, 1);
  paint.restore();
  paint.drawImage(skyline, 0, 0);
}

function paintSkyline(paint, width, near, night = false) {
  const next = sceneryRandom(near ? 942 : 55);
  const base = near ? 116 : 108;
  const wall = night ? (near ? "#29334c" : "#425371") : (near ? "#565663" : "#906d79");
  const lightWall = night ? (near ? "#35455f" : "#526585") : (near ? "#68616d" : "#a98288");
  const shade = night ? (near ? "#202b42" : "#384862") : (near ? "#484b5d" : "#816473");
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
        const ink = night
          ? window > 0.76 ? (near ? "#e5ad76" : "#aa8f83") : window > 0.57 ? (near ? "#70a9b5" : "#748ca3") : shade
          : window > 0.82 ? (near ? "#c79074" : "#d99b82") : shade;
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

function drawDuskLayers(viewX, showPark, now, paint = ctx, sky, scrollX = viewX) {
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
    const scroll = scrollX * parallax;
    paint.drawImage(tile, viewX - scroll, 0, tile.width * SCENERY_PIXEL, tile.height * SCENERY_PIXEL);
    if (i === 0) {
      paint.save();
      paint.translate(viewX, 0);
      drawCloudDrift(paint, W / (OPENING_ZOOM * SCENERY_PIXEL), now, SCENERY_PIXEL);
      paint.restore();
    }
  }
}

function drawStartWordmark() {
  const wordmark = document.getElementById("startWordmark");
  const glyphs = {
    "К": ["##..##", "##.##.", "####..", "###...", "####..", "##.##.", "##..##"],
    "И": ["##..##", "##..##", "##.###", "######", "###.##", "##..##", "##..##"],
    "Л": ["..####", ".##.##", ".##.##", ".##.##", ".##.##", "##..##", "##..##"],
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
  for (const letter of "КИЛЛЕР-БОБЁР 2") {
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

function doorMotion(door) {
  if (state.bossEntry?.door === door) return smooth01(state.bossEntry.elapsed / 265);
  if (state.arrival?.door === door) return smooth01((ARRIVAL_MS - state.arrival.elapsed) / 208);
  return 0;
}

function drawSlidingDoor(door, colors = ["#ba885d", "#946b56", "#efbb80"], slide = doorMotion(door)) {
  const { x, y, w, h } = door;
  const inside = w - 16;
  const height = h - 8;
  sceneryRect(ctx, "#131722", x + 8, y + 8, inside, height);
  sceneryRect(ctx, "#343a4a", x + 12, y + 12, 4, height - 12);
  sceneryRect(ctx, "#595060", x + 8, y + h - 5, inside, 5);
  const panel = Math.round(inside / 2 * (1 - slide));
  if (panel > 0) {
    sceneryRect(ctx, "#3f4757", x + 8, y + 8, panel, height);
    sceneryRect(ctx, "#333b4a", x + w - 8 - panel, y + 8, panel, height);
    if (panel >= 8) {
      sceneryRect(ctx, "#79808d", x + 8 + panel - 4, y + 11, 4, height - 11);
      sceneryRect(ctx, "#79717b", x + w - 8 - panel, y + 11, 4, height - 11);
    }
  }
  sceneryRect(ctx, colors[0], x, y, w, 8);
  sceneryRect(ctx, colors[0], x, y, 8, h);
  sceneryRect(ctx, colors[1], x + w - 8, y, 8, h);
  sceneryRect(ctx, colors[2], x + (w - 32) / 2, y + 2, 32, 4);
}

function drawBossEntrance() {
  drawSlidingDoor(BOSS_ENTRANCE);
}

function drawBackground(viewX, viewWidth, now) {
  drawDuskLayers(viewX, true, now, ctx, undefined, state.cameraX);
  drawCityApproach(viewX, viewWidth);
  if (viewX + viewWidth >= lowCeilings[0].x) drawTowerExterior();
}

let roofNightLayers;
let roofDuskLayers;

function drawDirectorGrate(elapsed) {
  const { x, y, w, h } = DIRECTOR_GRATE;
  const open = smooth01((elapsed - 2180) / 310);
  sceneryRect(ctx, "#786171", x, y, w, h);
  sceneryRect(ctx, "#141622", x + 6, y + 6, w - 12, h - 6);
  const size = Math.round((h - 8) * (1 - open));
  sceneryRect(ctx, "#4e515c", x + 6, y + 6, w - 12, size);
  for (let dy = 6; dy < size; dy += 8) sceneryRect(ctx, "#282c3a", x + 11, y + dy, w - 22, 3);
  sceneryRect(ctx, open ? "#a4cdb0" : "#c08776", x + 27, y - 10, w - 54, 4);
}

function drawOfficeCrawlHero() {
  const { elapsed } = state.officeCrawl;
  const progress = travel01(elapsed / 2630);
  const fade = smooth01((elapsed - 2510) / 328);
  const crouch = progress > 0.92;
  const h = crouch ? BEAVER_CROUCHING.h : BEAVER_STANDING.h;
  const w = crouch ? BEAVER_CROUCHING.w : BEAVER_STANDING.w;
  const center = BOSS_HERO_X + (DIRECTOR_GRATE.x + DIRECTOR_GRATE.w / 2 - BOSS_HERO_X) * progress;
  const stepOver = Math.round(19 * Math.sin(Math.PI * clamp((center - 656) / 197, 0, 1)));
  ctx.save();
  if (progress > 0.985) {
    ctx.beginPath();
    ctx.rect(DIRECTOR_GRATE.x + 6, DIRECTOR_GRATE.y + 6, DIRECTOR_GRATE.w - 12, DIRECTOR_GRATE.h - 6);
    ctx.clip();
  }
  ctx.globalAlpha = 1 - fade;
  drawBeaver({ x: center - w / 2, y: DIRECTOR_FLOOR - h - stepOver, w, h, facing: 1, crouching: crouch },
    Math.floor(elapsed / 97) % 2 ? "stepA" : "stepB", true);
  ctx.restore();
  drawSceneFade(smooth01((elapsed - 2820) / 260));
}

function drawVent(viewX, viewWidth) {
  const edge = viewX + viewWidth;
  const band = (ink, y, h) => sceneryRect(ctx, ink, viewX, y, viewWidth + 2, h);
  band("#373849", VENT_TOP - 12, 12);
  band("#746a78", VENT_TOP - 3, 3);
  band("#242a39", VENT_TOP, GROUND - VENT_TOP);
  band("#313746", VENT_TOP + 6, 14);
  band("#282f3e", VENT_TOP + 41, 15);
  band("#555461", GROUND, 4);
  band("#333641", GROUND + 4, 12);
  for (let x = Math.floor(viewX / 174) * 174; x < edge; x += 174) {
    sceneryRect(ctx, "#181e2e", x, VENT_TOP + 1, 7, GROUND - VENT_TOP - 1);
    sceneryRect(ctx, "#575964", x + 6, VENT_TOP + 2, 2, GROUND - VENT_TOP - 5);
    sceneryRect(ctx, "#45495b", x + 14, VENT_TOP + 7, 147, 2);
    sceneryRect(ctx, "#404454", x + 18, GROUND - 10, 136, 2);
    sceneryRect(ctx, "#8f746f", x + 14, VENT_TOP - 9, 8, 3);
    sceneryRect(ctx, "#66636f", x + 13, GROUND + 8, 5, 3);
  }
  for (const { doors } of VENT_WAVES) for (const x of doors) {
    if (x + 45 < viewX || x - 45 > edge) continue;
    const active = state.vent.pending.find((entry) => entry.x === x && state.vent.elapsed > entry.at - 380);
    const opened = state.vent.elapsed - (state.vent.doors.get(x) ?? -Infinity) < 280;
    const top = VENT_TOP + 13;
    sceneryRect(ctx, "#595560", x - 39, top - 4, 78, GROUND - top + 4);
    sceneryRect(ctx, "#151927", x - 34, top + 1, 68, GROUND - top - 1);
    if (!opened) for (let dy = top + 8; dy < GROUND - 3; dy += 6) {
      sceneryRect(ctx, "#3d4050", x - 31, dy, 62, 3);
    }
    sceneryRect(ctx, active ? "#ef967d" : "#655763", x - 14, top - 9, 28, 4);
  }
  drawSlidingDoor(VENT_ENTRY, ["#635b6b", "#494958", "#a68c77"]);
  drawSlidingDoor(VENT_HATCH, ["#7d7480", "#585769", ventCleared() ? "#9fd4b9" : "#b37169"]);
  sceneryRect(ctx, "#595568", VENT_PANEL - 18, VENT_TOP + 13, 36, 24);
  sceneryRect(ctx, "#262839", VENT_PANEL - 15, VENT_TOP + 16, 30, 18);
  sceneryRect(ctx, ventCleared() ? "#a6d8b8" : "#b8726a", VENT_PANEL - 8, VENT_TOP + 20, 16, 8);
}

function drawSecretRoute(viewX, viewWidth) {
  const { elapsed, flash, progress, mistakeUntil, solved } = state.secret;
  const right = viewX + viewWidth;
  const band = (ink, y, h) => sceneryRect(ctx, ink, viewX, y, viewWidth + 2, h);
  band("#17212f", 0, 133);
  band("#232d3b", 133, 188);
  band("#2a3542", 321, 128);
  band("#394351", 449, 21);
  band("#596273", 129, 4);
  band("#172432", 174, 13);
  band("#354351", 174, 3);
  band("#4a4b56", 329, 2);
  band("#252d3b", GROUND, H + Math.abs(MOBILE_WORLD_Y) - GROUND + 2);
  band("#b09b83", GROUND, 4);
  band("#3e4857", GROUND + 6, 12);
  band("#19232e", GROUND + 42, 4);
  for (let x = Math.floor(viewX / 214) * 214; x < right; x += 214) {
    sceneryRect(ctx, "#1c2633", x + 24, 132, 15, 317);
    sceneryRect(ctx, "#4c5664", x + 26, 132, 3, 317);
    sceneryRect(ctx, "#354352", x + 52, 200, 125, 109);
    sceneryRect(ctx, "#222f3e", x + 57, 204, 115, 101);
    sceneryRect(ctx, "#6f6470", x + 65, 212, 99, 2);
    sceneryRect(ctx, "#1c2633", x + 92, 453, 12, 17);
    sceneryRect(ctx, "#2a3344", x + 106, 154, 49, 13);
    sceneryRect(ctx, "#9cb6b4", x + 113, 157, 36, 4);
    sceneryRect(ctx, "rgba(120,174,181,.10)", x + 108, 167, 47, 21);
  }
  drawSlidingDoor(SECRET_ENTRY, ["#5d6772", "#495666", "#b7997c"]);
  drawSlidingDoor(SECRET_EXIT, ["#667580", "#4b5a68", solved ? "#9cd7b5" : "#b7997c"]);
  const selected = flash?.until > elapsed ? flash.note : null;
  const x = SECRET_CONSOLE;
  sceneryRect(ctx, "#3d4753", x - 11, 408, 22, GROUND - 408);
  sceneryRect(ctx, "#657582", x - 49, 339, 98, 75);
  sceneryRect(ctx, "#162632", x - 44, 344, 88, 63);
  sceneryRect(ctx, solved ? "#9de0c0" : elapsed < mistakeUntil ? "#ea8e82" : "#8a9eae", x - 33, 352, 66, 4);
  for (const [i, pad] of SECRET_PADS.entries()) {
    const light = selected === i;
    sceneryRect(ctx, pad.color, x - 34 + i * 18, 365, 13, 13);
    if (light) {
      sceneryRect(ctx, "#f7e9c7", x - 32 + i * 18, 367, 9, 5);
      sceneryRect(ctx, spotInk(pad.color, 0.18), x - 38 + i * 18, 361, 21, 21);
    }
    if (pad.x + pad.w < viewX || pad.x > right) continue;
    const { x: px, y, w } = pad;
    sceneryRect(ctx, "#202b37", px + 9, y + 13, w - 18, GROUND - y - 25);
    sceneryRect(ctx, "#566174", px + w / 2 - 4, y + 16, 8, GROUND - y - 30);
    sceneryRect(ctx, "#424e62", px, y, w, 14);
    sceneryRect(ctx, pad.color, px, y, w, 4);
    sceneryRect(ctx, light ? "#f8eaca" : pad.color, px + 15, y + 7, w - 30, light ? 5 : 2);
    if (light) sceneryRect(ctx, spotInk(pad.color, 0.19), px - 7, y - 9, w + 14, 18);
  }
  for (let i = 0; i < SECRET_PATTERN.length; i++) {
    sceneryRect(ctx, i < progress ? "#b5dcb6" : "#445769", x - 35 + i * 15, 390, 9, 5);
  }
  sceneryRect(ctx, "#233340", 1097, 412, 344, 5);
  sceneryRect(ctx, solved ? "#9edaba" : "#646476", 1100, 412, 340, 2);
}

function spotInk(hex, opacity) {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return `rgba(${rgb >> 16},${rgb >> 8 & 255},${rgb & 255},${opacity})`;
}

function paintNightSky(paint, width) {
  const bands = [[0, "#161b32"], [18, "#20243e"], [35, "#272f4a"], [53, "#303c58"],
    [68, "#394866"], [83, "#475474"], [99, "#525d79"], [123, "#3d4d67"]];
  for (const [i, [y, color]] of bands.entries()) {
    sceneryRect(paint, color, 0, y, width, (bands[i + 1]?.[0] ?? SCENERY_HEIGHT) - y);
    if (i === 0) continue;
    for (let x = (i % 2) * 2; x < width; x += 4) {
      sceneryRect(paint, bands[i - 1][1], x, y, 1, 1);
    }
  }
  const randomStar = sceneryRandom(692);
  for (let i = 0; i < 111; i++) {
    const x = Math.floor(randomStar() * (width - 1));
    const y = 2 + Math.floor(randomStar() * 75);
    const size = randomStar();
    const tint = size > 0.9 ? "#ced3c5" : size > 0.46 ? "#8998b4" : "#5c6e8f";
    sceneryRect(paint, tint, x, y, 1, 1);
    if (size > 0.95 && y < 52) {
      sceneryRect(paint, "#656e88", x - 1, y, 1, 1);
      sceneryRect(paint, "#656e88", x + 1, y, 1, 1);
    }
  }
}

function makeRoofLayers(night) {
  return [
    sceneryLayer(0, night ? paintNightSky : (paint, width) => paintDuskSky(paint, width, { x: 149, y: 51, radius: 16 })),
    sceneryLayer(0.13, (paint, width) => paintSkyline(paint, width, false, night), ROOF_WIDTH),
    sceneryLayer(0.31, (paint, width) => paintSkyline(paint, width, true, night), ROOF_WIDTH),
    sceneryLayer(0.57, (paint, width) => paintRoofNeighbors(paint, width, night), ROOF_WIDTH),
  ];
}

function drawRoofSky(viewX, now, y, scrollX, night = true) {
  const layers = night ? (roofNightLayers ??= makeRoofLayers(true)) : (roofDuskLayers ??= makeRoofLayers(false));
  ctx.save();
  ctx.translate(0, y);
  for (const [i, { tile, parallax }] of layers.entries()) {
    ctx.drawImage(tile, viewX - scrollX * parallax, [0, -42, -4, 0][i],
      tile.width * SCENERY_PIXEL, tile.height * SCENERY_PIXEL);
    if (i !== 0 || night) continue;
    ctx.save();
    ctx.translate(viewX, 0);
    drawCloudDrift(ctx, W / SCENERY_PIXEL, now, SCENERY_PIXEL);
    ctx.restore();
  }
  ctx.restore();
}

function paintRoofNeighbors(paint, width, night) {
  const rand = sceneryRandom(260);
  for (let x = -17; x < width; x += 42 + Math.floor(rand() * 37)) {
    const w = 17 + Math.floor(rand() * 26);
    const y = 76 + Math.floor(rand() * 20);
    const depth = SCENERY_HEIGHT - y;
    sceneryRect(paint, night ? "#20283d" : "#393d4b", x, y, w, depth);
    sceneryRect(paint, night ? "#2a384f" : "#515060", x, y, Math.ceil(w * 0.39), depth);
    sceneryRect(paint, night ? "#66778b" : "#8d6a71", x - 1, y - 1, w + 2, 1);
    sceneryRect(paint, night ? "#38445c" : "#494653", x + 3, y - 5, w - 9, 4);
    if (rand() > 0.4) {
      sceneryRect(paint, night ? "#536986" : "#535062", x + 7, y - 13, 1, 8);
      sceneryRect(paint, night ? "#c1848b" : "#c49080", x + 5, y - 13, 5, 1);
    }
    for (let wy = y + 5; wy < 121; wy += 5) {
      for (let wx = x + 3; wx < x + w - 4; wx += 5) {
        const lit = rand();
        const ink = night
          ? lit > 0.78 ? "#efb882" : lit > 0.54 ? "#6d9cb1" : "#1d273b"
          : lit > 0.69 ? "#be917c" : "#343846";
        sceneryRect(paint, ink, wx, wy, 2, 2);
      }
    }
  }
}

function drawRoof(viewX, viewWidth, now, scrollX = state.cameraX) {
  const right = viewX + viewWidth;
  const visible = (x, w) => x + w > viewX && x < right;
  drawRoofSky(viewX, now, 0, scrollX);
  for (const deck of ROOF_STAGE.platforms) {
    if (visible(deck.x, deck.w)) drawRoofDeck(deck, viewX, right);
  }
  if (state.roof.shutters[1].progress === 1 && visible(3265, 177)) {
    sceneryRect(ctx, "#202937", 3265, 539, 177, 42);
    sceneryRect(ctx, "#5e6876", 3265, 538, 177, 4);
    for (let x = 3281; x < 3440; x += 30) sceneryRect(ctx, "#586879", x, 568, 12, 3);
  }
  for (const [x, w] of [[-65, 155], [391, 92], [1510, 104], [3685, 106], [4440, 102]]) {
    if (!visible(x - 24, w + 48)) continue;
    sceneryRect(ctx, "#2c313d", x, 365, w, 90);
    sceneryRect(ctx, "#717078", x - 4, 361, w + 8, 6);
    sceneryRect(ctx, "#4a4b57", x + 7, 371, w - 16, 63);
    for (let y = 380; y < 430; y += 8) sceneryRect(ctx, "#343844", x + 12, y, w - 26, 3);
    sceneryRect(ctx, "#6a666b", x + 17, 447, w - 34, 3);
  }
  for (const x of ROOF_DOORS) {
    if (visible(x - 62, 124)) drawRoofDoor(x);
  }
  if (visible(ROOF_HATCH.x, ROOF_HATCH.w)) drawSlidingDoor(ROOF_HATCH, ["#71717e", "#494d61", "#c5a783"]);
  if (visible(SECRET_ROOF_HATCH.x, SECRET_ROOF_HATCH.w)) drawSlidingDoor(SECRET_ROOF_HATCH, ["#626d7b", "#43515e", "#7d8f97"]);
  for (const [i, encounter] of ROOF_ENCOUNTERS.entries()) {
    const shutter = state.roof.shutters[i];
    if (visible(shutter.x - 12, shutter.w + 24)) drawRoofShutter(shutter, i + 1);
    const reader = roofReaderX(encounter);
    if (visible(reader - 30, 60)) drawRoofControl(reader, i, encounter.control ? ROOF_CONTROL_Y : GROUND);
  }
  if (visible(ROOF_EXIT - 350, 690)) {
    const x = ROOF_EXIT;
    sceneryRect(ctx, "#444651", x - 250, GROUND + 4, 490, 34);
    for (let px = x - 241; px < x + 224; px += 29) {
      sceneryRect(ctx, "#f3ce78", px, GROUND + 7, 16, 4);
      sceneryRect(ctx, "#a28669", px, GROUND + 29, 16, 3);
    }
    sceneryRect(ctx, "#e4d7ba", x - 18, GROUND + 13, 7, 16);
    sceneryRect(ctx, "#e4d7ba", x + 11, GROUND + 13, 7, 16);
    sceneryRect(ctx, "#e4d7ba", x - 15, GROUND + 20, 30, 4);
    drawHelicopter(now);
  }
  const ninja = PILOT_ARENA_X + PILOT_CENTER_X;
  if (state.roof.departure) {
    const { behind, bypass } = state.roof.departure;
    const fall = bypass ? PILOT_BURNOUT : PILOT_FALL[2];
    drawPixelSprite(fall, "idle", ninja + (bypass ? 0 : behind ? -28 : 28) - fall.w / 2, GROUND - fall.h, behind);
  } else if (state.roof.overload) {
    drawPilotOverload(ninja, GROUND, state.roof.overload.elapsed);
  } else if (state.mode !== "boss" && visible(ninja - 86, 172)) {
    drawPilotBody(null, now, ninja, GROUND);
  }
}

function drawRoofDeck({ x, y, w }, viewX, right) {
  const left = Math.max(x, viewX);
  const end = Math.min(x + w, right + 1);
  const band = (ink, offset, h) => sceneryRect(ctx, ink, left, y + offset, end - left, h);
  band("#64616b", -88, 4);
  band("#383946", -84, 4);
  band("#b28172", -68, 2);
  band("#343946", -66, 66);
  band("#292e39", -21, 4);
  band("#343843", 0, H + Math.abs(MOBILE_WORLD_Y) - y + 4);
  band("#b4a593", 0, 4);
  band("#55535e", 4, 12);
  band("#292d38", 39, 4);
  band("#302f3c", 75, 4);
  for (let px = x + Math.max(0, Math.floor((left - x) / 108) * 108); px < end; px += 108) {
    const width = Math.min(108, x + w - px);
    if (width <= 0) break;
    sceneryRect(ctx, "#464653", px, y - 93, Math.min(6, width), 26);
    sceneryRect(ctx, "#8c7478", px, y - 93, Math.min(2, width), 22);
    sceneryRect(ctx, "#272c37", px, y - 65, Math.min(3, width), 64);
    sceneryRect(ctx, "#272c38", px, y + 16, Math.min(4, width), 23);
    if (width > 20) sceneryRect(ctx, "#464853", px + 9, y + 20, Math.min(84, width - 9), 3);
  }
  for (const edge of [x, x + w - 6]) {
    if (edge < 1 || edge > 3450 || edge + 25 < viewX || edge - 25 > right) continue;
    sceneryRect(ctx, "#343443", edge, y + 5, 6, H + Math.abs(MOBILE_WORLD_Y) - y);
    const stripe = edge === x ? edge + 4 : edge - 17;
    for (let i = 0; i < 3; i++) sceneryRect(ctx, "#e1b779", stripe + i * 7, y + 3, 4, 5);
  }
}

function drawRoofDoor(x) {
  const y = 302;
  const { elapsed, pending, openedDoors } = state.roof;
  const warning = pending.find((door) => door.x === x && door.warnAt <= elapsed);
  const recent = clamp(1 - (elapsed - (openedDoors.get(x) ?? -Infinity)) / 330, 0, 1);
  const open = warning ? clamp((elapsed - warning.warnAt) / ROOF_DOOR_WARNING, 0, 1) : recent;
  const gap = Math.round(30 * open);
  sceneryRect(ctx, "#313440", x - 58, y - 10, 116, GROUND - y + 10);
  sceneryRect(ctx, "#7b7075", x - 60, y - 14, 120, 6);
  sceneryRect(ctx, "#858089", x - 44, y + 8, 88, GROUND - y - 8);
  sceneryRect(ctx, "#232734", x - 39, y + 13, 78, GROUND - y - 13);
  sceneryRect(ctx, "#50535e", x - 37, y + 15, 36 - gap, GROUND - y - 15);
  sceneryRect(ctx, "#454956", x + 1 + gap, y + 15, 36 - gap, GROUND - y - 15);
  if (!gap) sceneryRect(ctx, "#c2a395", x + 10, y + 90, 14, 4);
  sceneryRect(ctx, "#252a36", x - 16, y - 4, 32, 12);
  sceneryRect(ctx, warning ? "#ff8c70" : "#78818b", x - 11, y, 22, 4);
}

function drawRoofShutter({ x, y, w, h, progress, target }, number) {
  const end = y + h;
  const top = Math.floor(y + h * progress);
  sceneryRect(ctx, "#393545", x - 4, y, 4, h);
  sceneryRect(ctx, "#393545", x + w, y, 4, h);
  if (top < end) {
    sceneryRect(ctx, "#292d3a", x, top, w, end - top);
    sceneryRect(ctx, "#63606a", x + 3, top, 4, end - top);
    for (let py = top + 8; py < end - 2; py += 15) sceneryRect(ctx, "#706675", x + 9, py, w - 14, 2);
  }
  sceneryRect(ctx, "#262837", x - 5, 181, w + 10, 42);
  sceneryRect(ctx, target ? "#8fcbad" : "#f58d78", x + 9, 185, w - 18, 4);
  ctx.fillStyle = "#e7cdb5";
  ctx.textAlign = "center";
  ctx.font = "bold 16px monospace";
  ctx.fillText(number, x + w / 2, 213);
}

function drawRoofControl(x, i, y) {
  const { switchHeld, shutters, card } = state.roof;
  const open = shutters[i].target === 1;
  const ready = card === i && roofRoomCleared(i);
  const progress = open ? 1 : ready ? switchHeld / ROOF_SWITCH_HOLD : 0;
  sceneryRect(ctx, "#2a3340", x - 11, y - 57, 22, 57);
  sceneryRect(ctx, "#5a535b", x - 27, y - 82, 54, 46);
  sceneryRect(ctx, "#262c3b", x - 24, y - 79, 48, 36);
  sceneryRect(ctx, open ? "#a5dac0" : ROOF_CARDS[i].color, x - 18, y - 73, 36, ready ? 6 : 4);
  for (let j = 0; j <= i; j++) sceneryRect(ctx, ROOF_CARDS[i].color, x - 17 + j * 7, y - 64, 4, 3);
  sceneryRect(ctx, "#495662", x - 18, y - 56, 36, 7);
  if (progress) sceneryRect(ctx, "#a5dac0", x - 18, y - 56, Math.round(36 * progress), 7);
}

function drawHelicopter(now, anchorX = ROOF_EXIT, floor = GROUND, aircraft = null) {
  const { elapsed: millis = 0, boardMs = ROOF_BOARD_MS } = state.roof?.departure ?? {};
  const rise = smooth01((millis - boardMs - 380) / 1720);
  const x = anchorX + Math.round(118 * rise ** 2);
  const y = floor - Math.round(153 * rise ** 1.18);
  const block = (ink, dx, dy, w, h) => sceneryRect(ctx, ink, x + dx, y + dy, w, h);
  const spinning = reducedMotionQuery?.matches ? 1 : Math.floor(now / 34) % 4;
  const blade = [141, 118, 84, 126][spinning];
  if (rise > 0) {
    const wash = 1 - rise;
    sceneryRect(ctx, `rgba(216,191,165,${wash * 0.31})`, x - 151, GROUND - 12, 302, 3);
    sceneryRect(ctx, `rgba(216,191,165,${wash * 0.22})`, x - 181, GROUND - 4, 346, 2);
  }
  block("#232b39", -161, -64, 144, 21);
  block("#5d6e72", -159, -63, 135, 8);
  block("#3e515d", -166, -95, 14, 40);
  block("#788790", -166, -93, 5, 37);
  block("#222936", -177, -83, 35, 3);
  block("#252c38", -75, -77, 165, 49);
  block("#334750", -63, -87, 141, 58);
  block("#47606a", -70, -74, 164, 38);
  block("#263443", 91, -64, 15, 22);
  block("#7a8a91", -58, -84, 130, 4);
  block("#202733", 34, -79, 45, 37);
  block("#ab9ca7", 39, -75, 33, 24);
  block("#c8b3b0", 39, -75, 21, 4);
  block("#a09da4", 72, -67, 14, 16);
  block("#232d38", -28, -78, 51, 45);
  const open = Math.min(smooth01((millis - boardMs + 655) / 325), smooth01((boardMs + 370 - millis) / 255));
  const panel = Math.round(39 * (1 - open));
  block("#192231", -22, -72, 39, 34);
  block("#59717b", -22, -72, panel, 34);
  if (panel > 3) block("#9699a1", -25 + panel, -71, 3, 32);
  block("#d5b583", -70, -41, 169, 5);
  block("#252c3b", -49, -30, 8, 24);
  block("#252c3b", 52, -30, 8, 24);
  block("#232937", -70, -8, 150, 6);
  block("#838089", -62, -8, 138, 2);
  block("#252a36", -12, -103, 17, 18);
  block("#222633", -blade, -105, blade * 2, 4);
  block("#978f98", -blade, -105, blade * 2, 1);
  block("#ebe2c6", blade - 21, -105, 19, 3);
  block("#facd95", 100, -49, 5, 5);
  block("#f18c78", -158, -65, 6, 5);
  if (aircraft || millis >= boardMs) {
    const flight = aircraft ?? { aim: 1, integrity: player.hp };
    drawCockpit(block);
    drawHelicopterGuns(block, flight.aim, flight.cooldown > 0.155);
    drawHelicopterDamage(block, flight.integrity);
  }
}

function drawPilotArena(boss, now) {
  const { x, floor } = pilotStageView(boss, now);
  const viewX = Math.round(x);
  ctx.save();
  ctx.translate(-viewX, floor - GROUND);
  drawRoof(viewX, W, now, x);
  ctx.restore();
}

function drawBoardingPlayer() {
  const { elapsed, hatOn, boardMs } = state.roof.departure;
  if (elapsed >= boardMs + 70) return;
  ctx.save();
  ctx.globalAlpha = 1 - smooth01((elapsed - boardMs + 100) / 170);
  if (elapsed >= boardMs - 80) {
    ctx.beginPath();
    ctx.rect(ROOF_EXIT - 27, GROUND - 74, 47, 42);
    ctx.clip();
  }
  ctx.translate(0, -Math.round(27 * smooth01((elapsed - boardMs + 248) / 248)));
  drawBeaver(player, Math.floor(elapsed / 95) % 2 ? "stepA" : "stepB", hatOn);
  ctx.restore();
}

function drawStairwell(viewY, now) {
  const top = viewY - 5;
  const depth = H + Math.abs(MOBILE_WORLD_Y) + 10;
  sceneryRect(ctx, "#333442", 0, top, W, depth);
  ctx.save();
  ctx.beginPath();
  ctx.rect(326, top, 319, depth);
  ctx.clip();
  drawRoofSky(175, now, viewY + Math.round(viewY * 0.12), 21, false);
  ctx.restore();
  sceneryRect(ctx, "#242936", 0, top, 54, depth);
  sceneryRect(ctx, "#242936", W - 54, top, 54, depth);
  for (const x of [54, 298, 645, W - 62]) {
    sceneryRect(ctx, "#222837", x, top, 27, depth);
    sceneryRect(ctx, "#626174", x + 4, top, 5, depth);
  }
  sceneryRect(ctx, "#413f51", 484, top, 8, depth);
  for (let y = Math.floor(top / 268) * 268; y < top + depth; y += 268) {
    sceneryRect(ctx, "#292d3c", 53, y, W - 106, 20);
    sceneryRect(ctx, "#77707c", 53, y, W - 106, 3);
    for (const x of [114, 825]) {
      sceneryRect(ctx, "#60505c", x - 14, y + 59, 34, 42);
      sceneryRect(ctx, "#f4ce98", x, y + 67, 6, 20);
      sceneryRect(ctx, "rgba(244,178,132,.13)", x - 17, y + 58, 40, 43);
    }
  }
  for (const x of [165, 773]) {
    sceneryRect(ctx, "#2a303f", x, top, 36, depth);
    for (let y = Math.floor(top / 37) * 37; y < top + depth; y += 37) {
      sceneryRect(ctx, "#535465", x + 8, y + 2, 20, 3);
      sceneryRect(ctx, "#353a4a", x + 12, y + 8, 12, 5);
    }
  }
  for (let i = 1; i < TOWER_STAGE.platforms.length; i++) {
    const step = TOWER_STAGE.platforms[i];
    const previous = TOWER_STAGE.platforms[i - 1];
    if (step.y + 170 < top || step.y > top + depth) continue;
    const from = i === 1 ? step.baseX - 70 : previous.baseX + previous.w / 2;
    const to = step.baseX + step.w / 2;
    if (step.travel) {
      sceneryRect(ctx, "#313645", step.baseX - step.travel - 17, step.y + 21, step.w + step.travel * 2 + 34, 18);
      sceneryRect(ctx, "#7b7784", step.baseX - step.travel - 13, step.y + 22, step.w + step.travel * 2 + 26, 3);
      sceneryRect(ctx, "#252836", step.x + 27, step.y + 17, 18, 17);
      sceneryRect(ctx, "#252836", step.x + step.w - 45, step.y + 17, 18, 17);
    } else drawStairFlight(from, previous.y, to, step.y);
  }
  for (const step of TOWER_STAGE.platforms.slice(1)) {
    if (step.y + 35 < top || step.y - 28 > top + depth) continue;
    sceneryRect(ctx, "#2b2e3b", step.x + 12, step.y + 17, step.w - 24, 14);
    sceneryRect(ctx, "#4a4e61", step.x, step.y, step.w, 18);
    sceneryRect(ctx, step.travel ? "#83d0c3" : "#e4c49d", step.x, step.y, step.w, 4);
    sceneryRect(ctx, "#827789", step.x + 8, step.y + 7, step.w - 16, 3);
    for (let x = step.x + 13; x < step.x + step.w - 10; x += 32) {
      sceneryRect(ctx, "#c6a9a0", x, step.y + 12, 4, 3);
    }
    for (const x of [step.x + 11, step.x + step.w - 15]) {
      sceneryRect(ctx, "#777786", x, step.y - 27, 4, 27);
    }
  }
  sceneryRect(ctx, "#2a303d", 0, GROUND, W, H + Math.abs(MOBILE_WORLD_Y) - GROUND);
  sceneryRect(ctx, "#978986", 0, GROUND, W, 4);
  if (GROUND > top && TOWER_ENTRY.y < top + depth) drawSlidingDoor(TOWER_ENTRY);
  if (TOWER_TOP > top && TOWER_TOP - 125 < top + depth) {
    drawSlidingDoor(TOWER_EXIT, ["#8b7a82", "#665e73", "#a4cdb0"]);
  }
}

function drawStairFlight(from, foot, to, landing) {
  const steps = Math.max(7, Math.floor((foot - landing) / 11));
  const tread = Math.max(15, Math.abs(to - from) / steps + 9);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(from + (to - from) * i / steps);
    const y = Math.round(foot + (landing - foot) * i / steps);
    sceneryRect(ctx, "#292c3a", x - tread / 2, y + 3, tread, 15);
    sceneryRect(ctx, "#ada0a4", x - tread / 2, y, tread, 3);
    sceneryRect(ctx, "#6e6778", x - tread / 2, y + 4, tread, 4);
    sceneryRect(ctx, "#8c7d90", x - tread / 2, y - 32, tread, 3);
    if (i % 3 === 0) sceneryRect(ctx, "#70677c", x - 1, y - 32, 3, 32);
  }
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

function drawTowerArena(now) {
  const viewX = WORLD_W - W;
  towerSky ??= sceneryLayer(0, paintDuskSky);
  ctx.save();
  ctx.translate(-viewX, 0);
  drawDuskLayers(viewX, false, now, ctx, towerSky);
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
    if (y >= 16 && y <= 28) {
      const edge = y < 19 ? 5 : 6;
      const end = y < 19 ? 24 : 23;
      row = ".".repeat(edge) + row.slice(edge, end);
    }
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
const DIRECTOR_SLEEVE = ["#191824", "#435977", "#667f9a", "#7fa558", "#b1ca78"];
const DIRECTOR_FALL = knockoutSprites(DIRECTOR_PALETTE, DIRECTOR.pixel, [
  [
    "..................#########",
    ".................#haahhhhhh#",
    "................#hahhhhhggg##",
    "................##lmmggggggg#",
    "...............#llm##mggggh#",
    "..............#lRRgggggmggg#",
    "..............##nmgmmgggmg##",
    "...............#ggggggggg##",
    "...............##ggmmg###...........###",
    ".........#######ddggg#djj###......##mgg#",
    ".......##vjjjjv#cww#vvjjssjj##..##lmgg#",
    ".....##jjjjssjvs#wtt#vjsjsjvjj###gmmg##",
    "...###jjsjj##svj#wtt#vsqRjjjjjjjj##",
    "..#mgg#jj#...#ssv#wtr#vssjjssjj##",
    ".#lmmg###.....#ssv#wr#vssjjjj##",
    ".#####.........#svj#r#vjjssj#",
    "................#sjvs#jsjjjs#",
    "................#dssjsjjRdjs#",
    "...............#dssjsjjjjssj#",
    "..............#djssjd#dssjjd#",
    ".............#djsssd#.#dsssdd#",
    "............#djjssd#...#djjssd#",
    "..........##djjssd#.....#djjssd#",
    "........##djjsddd#.......#djjssd#",
    ".....###dddddd###.........#ddssd#",
    "...##aadddddd#...........##dddddd#",
    "...##########...........#haaaddddd##",
    "........................############",
  ],
  [
    "........................#########",
    ".......................#ahhhhhhh##",
    "....................###hmggghhhgg#",
    "...................#lmm##mgggggh##",
    "...................#lRRgggmmggg##",
    "..........######....#ngeggmggg##",
    ".........#jjvjjj#####ggmmgg####",
    ".......##jjjsjsjsjv#cww#jjjvvjj#####",
    "......#vjjjssjssjvs#wtt#vjsjsjsjjjjj###",
    ".....#vsqRjjsdjjsv#wttr#vssjjjj##jjjjjj##",
    "...###jjsjd#djjjsv#wtr#jsjjdj###.###jsjs#",
    "..#lmg#sj##.#dssjs#r#jssdvd#.......#mggg#",
    ".#lmmg###..#djsssjsjjssd##.........#lmgg#",
    ".######...#djjssjddssssdd#..........#####",
    "........##djjjjdd#djjjsddd##",
    "......##djjsddd##.#djsjsdddd###",
    "......#dddddd##...###ddddddddaa#",
    "....##aahdddd#.......###########",
    "....##########",
  ],
  [
    ".........######.............................",
    ".......##vjjjjj##..................#######...",
    "......#djjjsssjjs##....#######...##haahhh##..",
    ".....#djjsjsjdjjjsj####vvjjjj####hahhhhhhg#.",
    "....#ddjjssjd#ddjssjsjvjjjsv##ww#hllmmgggg#.",
    "...#dsssddd##.#dssjjjjvjjjsv#wtt#lmg###mgg#.",
    "..#dddssdd#...#dsssssjjjsqR#wttr#llmmmgggg#.",
    ".#aaddddd######djjjjjsjRqsj#trr#lRmmggggg##.",
    "#ahaaddddddd###djjsssjjjjsvjsrr#lmRRgggg##..",
    "############...##djjsjjjjsjvdss###ggggg###..",
    ".....#adddd######ddjjsdjjsjjj##cww#######....",
    ".....#################dddd###lmmgg#.........",
    "............................#lmgggg#........",
    ".............................#######........",
  ],
]);

function directorAppearance(boss) {
  const health = boss.hp / boss.maxHp;
  return health <= 0.33 ? "ragged" : health <= 0.68 ? "scuffed" : "fresh";
}

function drawDirector(boss, now) {
  if (state.knockout?.loser === "boss") {
    drawKnockout(DIRECTOR_FALL, DIRECTOR_X, DIRECTOR_FLOOR, 1, false);
    return;
  }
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
  const gesture = striking ? 1 : recoiling ? 4 : danceAccent(beat);
  const pose = beat.side > 0 ? "StepB" : "StepA";
  const center = DIRECTOR_X + dx;
  const top = DIRECTOR_FLOOR - DIRECTOR.h - hop;
  const [left, right] = DIRECTOR_ARMS[gesture];
  sceneryRect(ctx, "#272a38", DIRECTOR_X - 58 + dx, DIRECTOR_FLOOR - 1, 120, 4);
  drawDanceArm(center - 36, top + 83, DIRECTOR.pixel, left, 2, DIRECTOR_SLEEVE);
  drawDanceArm(center + 32, top + 81, DIRECTOR.pixel, right, 2, DIRECTOR_SLEEVE);
  drawPixelSprite(DIRECTOR, directorAppearance(boss) + pose, center - DIRECTOR.w / 2,
    top, false,
    now < boss.hitFlashUntil - 70 ? DIRECTOR_PALETTE.l : undefined);
}

const PILOT_INK = {
  d: "#252535", b: "#394059", l: "#586982", g: "#9bd9dc", w: "#edffd9",
  r: "#d27b61", s: "#97516a", m: "#526b72", k: "#302d45",
  v: "#691e39", u: "#a33d54", q: "#ef726a",
};
const PILOT_ROWS = [
  "........####...........",
  ".......#lbbb#..........",
  "......#lbbddk#.........",
  "......#bbdddk#.........",
  ".....#lgggldk#.........",
  ".....#gwwg#dk#.........",
  ".....#gggl#dk#.........",
  "......#ddddd#..........",
  ".......#ddd#...........",
  "......#ddkk##..........",
  "......#ssrrs###........",
  ".....#bssrrs#ss##......",
  "....#lbbsss#ssssr##....",
  "....#bbbmsdd#..#ssr###.",
  "....#bblmgdd#...#ssrrs#",
  ".....#bwmgdk#....#####.",
  ".....#mggddk#..........",
  ".....#mldddk#..........",
  ".....#blbddk#..........",
  ".....#bbddkk#..........",
  ".....#lrrs##...........",
  ".....#bbrbk#...........",
  "....#blbddk#...........",
  "....#ldbdddk#..........",
  "....#ld#bdkk#..........",
  "....#ld##bdk#..........",
  "...#bdd#.#bdk#.........",
  "...#bld#.#bdk#.........",
  "...#bdd#..#bdk#........",
  "...#bd#...#bdk#........",
  "..#bdd#....#bdk#.......",
  "..#bdd#....#bdk#.......",
  "..#dd#.....#bdk#.......",
  "..#dd#.....#ddk#.......",
  ".##dd#.....#ddd#.......",
  "#dddk#....##dddk#......",
  "######....#######......",
];
const PILOT_WOUNDS = [
  [[6, 6, "u"], [13, 9, "uv"], [17, 7, "u"], [24, 5, "v"]],
  [[5, 6, "qv"], [14, 8, "qvu"], [15, 7, "vu"], [21, 7, "u"], [26, 5, "vu"]],
  [[3, 10, "v"], [7, 7, "uvv"], [12, 6, "v"], [16, 6, "uvqv"], [18, 8, "quv"],
    [22, 6, "vuq"], [27, 4, "uq"], [31, 4, "v"]],
];

function injuredPilotRows(rows, phase) {
  const damaged = rows.map((row) => row.split(""));
  for (const layer of PILOT_WOUNDS.slice(0, phase)) for (const [y, x, ink] of layer) {
    for (let i = 0; i < ink.length; i++) {
      const px = damaged[y]?.[x + i];
      if (px && px !== "." && px !== "#") damaged[y][x + i] = ink[i];
    }
  }
  return damaged.map((row) => row.join(""));
}

const PILOT = (() => {
  const crossed = withPixelRows(PILOT_ROWS, 24, [
    ".....#lbdk#............", ".....#lddk#............", "......#bdk#............",
    "......#bdk#............", "......#bdd#............", ".......#bd#............",
    "......#bdd#............", ".....#bdddk#...........", "....#bdd#dk#...........",
    "....#dd##dd#...........", "...#ddd#.##d#..........", "..#dddd#.##dd#.........", "..#######.#####........",
  ]);
  const poses = {};
  for (const [name, rows] of [["stride", PILOT_ROWS], ["cross", crossed]]) {
    for (let phase = 0; phase <= 3; phase++) poses[name + phase] = injuredPilotRows(rows, phase);
  }
  return pixelSprite(PILOT_INK, poses, 5);
})();
const PILOT_FALL = knockoutSprites(PILOT_INK, 5, [
  [...injuredPilotRows(PILOT_ROWS, 3).slice(0, 25), "...#bldbuvk#....", "..#dd##dkkk#....", "..##########...."],
  [
    "..#####..................", ".#blbbd##................", "#ggubvddk#...............",
    "#wuvqdgddds###...........", "##dddddkssssdb###........", "..##dddkssrbbbbd###......",
    "....##srr#bbbqubbdd###...", "......##bdddddvbbbdddk#..", "........##dkdd##ddddkk#..",
    "..........######dk###....", "...............####......",
  ],
  [
    "....#######................", "..##bbllbdd#...............", ".#lguvgddddk####...........",
    ".#ggqvdkkk#ssrbb####.......", "..#ddukkkssrsbuvddkk####...",
    "...###ddksrbbqubbddkkddd#..", ".##rrss##ddddd##dkddddddk#.",
    "#srrrrs#..################.", ".######....................",
  ],
]);
const PILOT_BURNOUT = pixelSprite(PILOT_INK, { idle: [
  "................##.........", ".........###...#lbl###.....",
  "...##...#bmd###gmdkkd###...", "..#lg#..#bsgbdsbddkkddd#..",
  ".#ddk#.##ssbbddbdkddddd#..", "..###.##sdkkdd##kddddd#...",
  "......#################....",
] }, 5);
const PILOT_NO_HELMET = pixelSprite(PILOT_INK, { idle: PILOT_ROWS.slice(10) }, 5);
const PILOT_SLEEVE = ["#191824", PILOT_INK.d, PILOT_INK.l, PILOT_INK.b, PILOT_INK.g];
const PILOT_ARMS = [
  [[-2, 5, -2, 9], [3, 4, 3, 8]],
  [[-6, -2, -10, -5], [5, 3, 8, 0]],
  [[-4, 2, -6, 4], [4, -4, 6, -9]],
  [[-6, 0, -8, -8], [5, 1, 10, -2]],
  [[-4, 2, -3, -3], [4, -1, 6, -4]],
];

function drawPilotBlade(x, y, show) {
  const length = Math.round(69 * show);
  if (length <= 3) return;
  const pitch = -0.07 - show * 0.53;
  for (let distance = 0; distance < length; distance += 3) {
    const tip = distance / length;
    const px = Math.round(x - distance);
    const py = Math.round(y + distance * pitch - 7 * tip ** 2);
    sceneryRect(ctx, "#344151", px, py - 1, 4, tip > 0.89 ? 3 : 6);
    sceneryRect(ctx, tip > 0.9 ? "#fff2ca" : "#c8e1de", px, py, 3, 2);
  }
  sceneryRect(ctx, "#d0a76d", Math.round(x), Math.round(y) - 4, 4, 11);
}

function drawPilotBody(boss, now, center, floor) {
  const age = boss ? now - boss.startedAt : 0;
  const rhythm = boss ? Math.max(0, age - 1030) / boss.score.beatMs : 0;
  const hit = now - (boss?.lastHitAt ?? -Infinity);
  const miss = now - (boss?.lastMissAt ?? -Infinity);
  const recoil = hit < miss && hit >= 0 && hit < 285 ? Math.sin(Math.PI * hit / 285) : 0;
  const lunge = miss < hit && miss >= 0 && miss < 290 ? Math.sin(Math.PI * miss / 290) : 0;
  const motion = reducedMotionQuery?.matches ? 0.24 : 1;
  const sway = Math.sin(Math.PI * rhythm);
  const step = sway * sway;
  const x = center + Math.round((22 * recoil - 27 * lunge + 18 * sway) * motion);
  const y = floor - PILOT.h - Math.round((step * 7 - recoil * 5) * motion);
  const accent = Math.floor(rhythm);
  const position = smooth01(rhythm - accent);
  const from = PILOT_ARMS[accent % 4];
  const to = PILOT_ARMS[(accent + 1) % 4];
  const blade = boss ? smooth01((age - 480) / 520) * smooth01((1800 - age) / 410) : 0;
  const arms = from.map((arm, i) => arm.map((v, j) => {
    const dance = v + (to[i][j] - v) * position;
    const reaction = recoil * (PILOT_ARMS[4][i][j] - dance) + lunge * 0.65 * (PILOT_ARMS[1][i][j] - dance);
    const windup = blade * (PILOT_ARMS[1][i][j] - dance);
    return Math.round(dance + reaction + windup);
  }));
  const [left, right] = arms;
  sceneryRect(ctx, "#252b3a", x - 37, floor - 1, 76, 5);
  drawDanceArm(x - 25, y + 65, 5, left, 1, PILOT_SLEEVE);
  drawDanceArm(x + 13, y + 67, 5, right, 1, PILOT_SLEEVE);
  const phase = boss ? clamp(Math.floor((1 - boss.hp / boss.maxHp) * 4), 0, 3) : 0;
  const pose = "stride" + phase;
  drawPixelSprite(PILOT, pose, x - PILOT.w / 2, y, false,
    now < boss?.hitFlashUntil - 42 ? PILOT_INK.l : undefined);
  drawPilotBlade(x - 25 + left[2] * 5, y + 65 + left[3] * 5, blade);
}

function drawPilot(boss, now) {
  if (state.knockout?.loser === "boss") {
    drawKnockout(PILOT_FALL, fightingBossX(), DIRECTOR_FLOOR, boss.behind ? -1 : 1, boss.behind);
    return;
  }
  const view = pilotStageView(boss, now);
  const x = PILOT_ARENA_X + PILOT_CENTER_X - Math.round(view.x);
  ctx.save();
  if (boss.behind) {
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
  }
  drawPilotBody(boss, now, x, view.floor);
  ctx.restore();
}

function drawPilotOverload(x, floor, elapsed) {
  if (elapsed < 1190) {
    const reduced = reducedMotionQuery?.matches;
    const flicker = reduced ? 0 : Math.round(3 * Math.sin(elapsed / 21) + 2 * Math.sin(elapsed / 9));
    drawPilotBody(null, elapsed, x + flicker, floor);
    const charge = clamp(elapsed / 1190, 0, 1);
    const n = reduced ? 2 : 4;
    const spark = sceneryRandom(705 + (reduced ? 0 : Math.floor(elapsed / 92)));
    for (let i = 0; i < n; i++) {
      const direction = i % 2 ? 1 : -1;
      const px = x + direction * (20 + Math.floor(spark() * 33));
      const y = floor - PILOT.h + 8 + Math.floor(spark() * 94);
      for (let j = 0; j < 5; j++) {
        const dx = direction * (j * 5 + Math.floor(spark() * 7 * charge));
        sceneryRect(ctx, j === 1 ? "#ffe1ab" : "#85dbe6", px + dx, y + 4 * (j % 2), 5, 2);
      }
    }
  } else if (elapsed < 1450) {
    const dip = Math.round(smooth01((elapsed - 1190) / 260) * 28);
    drawPixelSprite(PILOT_NO_HELMET, "idle", x - PILOT_NO_HELMET.w / 2, floor - PILOT_NO_HELMET.h + dip, false);
  } else drawPixelSprite(PILOT_BURNOUT, "idle", x - PILOT_BURNOUT.w / 2, floor - PILOT_BURNOUT.h, true);
}

const BEAVER_PALETTE = {
  o: "#be6839", h: "#eb9a58", d: "#8b442e", s: "#582c2c",
  t: "#fff0ce", n: "#452830", k: "#34303b", b: "#ad754b", l: "#e5c68a",
  r: "#ae3649", v: "#63374d", u: "#a96979", z: "#721f39", q: "#ef6555",
};
const BEAVER_INJURIES = {
  standing: [
    [[8, 9, "u"], [9, 8, "uv"], [12, 8, "u"], [13, 8, "vu"]],
    [[7, 10, "uv"], [8, 10, "v"], [8, 12, "u"], [9, 10, "vvu"], [10, 9, "zr"],
      [10, 12, "r"], [13, 9, "rz"], [14, 6, "vru"]],
    [[6, 9, "uv"], [7, 8, "vuvv"], [8, 7, "zu"], [9, 7, "vr"], [9, 12, "vq"],
      [10, 8, "zrq"], [10, 12, "zr"], [11, 6, "rz"], [11, 10, "vzq"], [12, 6, "vrr"],
      [12, 10, "zrq"], [13, 11, "rq"], [14, 7, "zr"], [15, 8, "vzr"], [16, 7, "r"]],
  ],
  crouching: [
    [[6, 9, "u"], [7, 8, "uv"], [9, 8, "vu"]],
    [[5, 11, "uv"], [6, 11, "v"], [6, 13, "u"], [7, 10, "vv"], [8, 10, "zr"], [9, 6, "vru"]],
    [[5, 8, "uvv"], [6, 7, "rv"], [6, 13, "vq"], [7, 7, "zrq"], [7, 11, "zr"],
      [8, 6, "vrr"], [8, 9, "zrq"], [8, 12, "r"], [9, 5, "z"], [9, 10, "zr"]],
  ],
};
const BEAVER_WOUND_INK = new Set("ohdsvurzq");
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

function beaverDamagePhase(hp) {
  return clamp(Math.floor((100 - hp) / 25), 0, 3);
}

function damageBeaverRows(rows, layers, phase) {
  const damaged = rows.map((row) => row.split(""));
  for (const layer of layers.slice(0, phase)) {
    for (const [y, x, ink] of layer) {
      for (let i = 0; i < ink.length; i += 1) {
        if (BEAVER_WOUND_INK.has(damaged[y][x + i])) damaged[y][x + i] = ink[i];
      }
    }
  }
  return damaged.map((row) => row.join(""));
}

function beaverSprite(poses, hatless, injuries) {
  const frames = {};
  for (const [name, rows] of Object.entries(poses)) {
    frames[name] = rows;
    frames[name + "Bare"] = withPixelRows(rows, 0, hatless);
    for (let phase = 1; phase <= injuries.length; phase += 1) {
      frames[name + phase] = damageBeaverRows(rows, injuries, phase);
      frames[name + "Bare" + phase] = damageBeaverRows(frames[name + "Bare"], injuries, phase);
    }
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
  breathe: withPixelRows(BEAVER_STANDING_ROWS, 10, [
    "...#dooohhoo###...",
    "..#ddooohhohhtt#..",
    "..#dooohhhhodd#...",
    ".#s#ddoohhoos#....",
  ]),
  blink: withPixelRows(BEAVER_STANDING_ROWS, 7, [
    ".....#hohoo#on##..",
    "....#hooood#o##...",
  ]),
  stepA: withPixelRows(BEAVER_STANDING_ROWS, 13, [".#s#ddoohhoos#....","#sds#ddooooso#....","#dsds#dddddd##....",".#######so#ooh#...","......#####..####."]),
  stepB: withPixelRows(BEAVER_STANDING_ROWS, 13, ["..#s#ddohhoos#....",".#sd#ddooooso#....","##sds#ddddds#.....","#ds#####ooh###....",".##..##########..."]),
  air: withPixelRows(BEAVER_STANDING_ROWS, 13, [".#s#ddoohhoos#....","#sds#ddooohso#....","#dsds#ddo#hh##....",".######do####.....","......#####......."]),
  pawUp: withPixelRows(BEAVER_STANDING_ROWS, 11, [
    "...#dooohhohhtt##.", "..#ddooohhhod#ho#.", ".#s#ddoohhoohhd#..",
    "#sds#ddoooooo##...", "#dsds#ddddds##....", ".#######od#oh##...", "......####.####...",
  ]),
  pawOut: withPixelRows(BEAVER_STANDING_ROWS, 12, [
    "..#ddooohhhod##...", ".#s#ddoohhoohh##..", "#sds#ddoooooohho#.",
    "#dsds#ddddds####..", ".######doo#ooh#...", "......#########...",
  ]),
  fire: withPixelRows(BEAVER_STANDING_ROWS, 11, [
    "...#dooohhohh##...", "..#ddooohhohd#....", ".#s#ddoohhos#.....",
  ]),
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
}, BEAVER_HATLESS_ROWS, BEAVER_INJURIES.standing);

const BEAVER_CROUCHING = beaverSprite({
  idle: BEAVER_CROUCH_ROWS,
  breathe: withPixelRows(BEAVER_CROUCH_ROWS, 5, [
    ".....##dohhhhoo#..",
    "..##ddooohho#oho#.",
    "..#sdddoohhoo##n#.",
  ]),
  blink: withPixelRows(BEAVER_CROUCH_ROWS, 6, ["...###dooooo#oho#.", "..#sdddoohhoo####."]),
  stepA: withPixelRows(BEAVER_CROUCH_ROWS, 9, [
    "#sdss#dddoohhtt#..",
    ".#####..#########.",
  ]),
  stepB: withPixelRows(BEAVER_CROUCH_ROWS, 9, [
    "#sdss#dddohhhtt#..",
    "###########..###..",
  ]),
  fire: withPixelRows(BEAVER_CROUCH_ROWS, 8, [
    ".#sdsoooohhhho###.", "#sdss#dddoohho##..",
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
}, BEAVER_LOW_HATLESS_ROWS, BEAVER_INJURIES.crouching);

const BEAVER_FALL = knockoutSprites(BEAVER_PALETTE, BEAVER_STANDING.pixel, [
  [
    "......##...........",
    ".....#ho##.........",
    "....#hohho#........",
    "...#dohhhoo###.....",
    "...#dooohohoo##....",
    "...#dov#vvrqhhon#..",
    "...#ddvuvrzhhh##...",
    "....#ddoozrott#....",
    "....#ddooooo###....",
    "...#ddvzrqod#oh##..",
    "..#ssddrzrho#ohh#..",
    ".#sdd#dddddo####...",
    "#dsds#ddddddo#.....",
    "######dddodoo##....",
    "......#########....",
  ],
  [
    ".....##..............",
    "...##ho###...........",
    "..#odohhho###........",
    ".#ddoohohohoo##......",
    ".#ddoov#vvrqoon#.....",
    "..#ddovrzhhott####...",
    "...#dddzzrqdd#ooh##..",
    "...#sdddooodv#ohhh#..",
    "..#dsds#dddddo####...",
    ".#dsds#ddoddoo#......",
    "..################...",
  ],
  [
    ".....##.....#####.........",
    "...##ho###.#oohho###......",
    "..#dohhoo###oohhhooo##....",
    ".#ddouvvvoo#oohzroo#ds##..",
    "#nhoonnvrq#ddorzqdo#dds##.",
    "#ott#ddrzqovrzrodds#sddss#",
    ".########dddddooddd######.",
    "....#hhd#####dd###........",
    "....#####...#####.........",
  ],
]);
const BEAVER_KO_HAT = pixelSprite(BEAVER_PALETTE, {
  idle: ["..####..", ".#kkkl#.", ".#kbkk#.", "##lkk###", "########"],
});

function knockoutSprites(palette, pixel, frames) {
  return frames.map((rows) => pixelSprite(palette, { idle: rows }, pixel));
}

function drawKnockout(sprites, center, foot, direction, flip) {
  const fall = state.knockout;
  const timing = KNOCKOUT_BEATS[fall.loser];
  const index = fall.elapsed >= timing.land ? 2 : fall.elapsed >= timing.collapse ? 1 : 0;
  const sprite = sprites[index];
  const progress = clamp(fall.elapsed / timing.land, 0, 1);
  const travel = direction * timing.travel[index];
  const farEdge = state.mode === "boss" ? W : state.stage.width;
  const x = clamp(center + travel, sprite.w / 2, farEdge - sprite.w / 2);
  const base = foot + (fall.floor - foot) * progress * progress;
  drawPixelSprite(sprite, "idle", x - sprite.w / 2, base - sprite.h, flip);
  return { x, base, index };
}

function drawFallenHero() {
  const fall = state.knockout;
  const { x, base, index } = drawKnockout(BEAVER_FALL, fall.x, fall.foot, -fall.facing, fall.facing < 0);
  if (!fall.hatOn) return;
  const drift = [6, 28, 51][index] * fall.facing;
  const y = index === 2 ? base - BEAVER_KO_HAT.h : base - BEAVER_FALL[index].h - [7, 18][index];
  drawPixelSprite(BEAVER_KO_HAT, "idle", x + drift - BEAVER_KO_HAT.w / 2, y, fall.facing < 0);
}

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
  shot: null,
  throwUntil: 0,
  slam: false,
  crouching: false,
  jumpsUsed: 0,
  lastDownAt: -1000,
  dropThroughUntil: 0,
};

function drawBeaver(actor, pose, hatOn, flashColor) {
  const sprite = actor.crouching ? BEAVER_CROUCHING : BEAVER_STANDING;
  const frame = pose + (hatOn ? "" : "Bare") + (beaverDamagePhase(player.hp) || "");
  drawPixelSprite(sprite, frame, actor.x, actor.y, actor.facing < 0, flashColor);
}

function relaxedPose(now, offset = 0) {
  if (reducedMotionQuery?.matches) return "idle";
  const frame = (now + offset) % 1850;
  return frame >= 1680 ? "blink" : frame >= 530 && frame < 1110 ? "breathe" : "idle";
}

function drawPlayer(now) {
  if (state.knockout?.loser === "player") {
    drawFallenHero();
    return;
  }
  const flash = now < player.invulnerableUntil && Math.floor(now / 85) % 2 === 0 ? BEAVER_PALETTE.h : undefined;
  if (player.shot && now - player.shot.at < 145) {
    drawRevolverPose(player.shot, now, flash);
    return;
  }
  const tail = state.attacks.find((attack) => attack.kind === "tail");
  if (tail) {
    drawBeaverTailAttack(player, tail, !state.hat);
    return;
  }
  const slamImpact = state.attacks.some((attack) => attack.kind === "slam" && attack.age < 110);
  let pose = player.grounded && Math.abs(player.vx) < 20 && !player.slam ? relaxedPose(now) : "idle";
  if (!player.crouching && now < player.throwUntil) pose = "throw";
  else if (!player.crouching && (!player.grounded || slamImpact)) pose = "air";
  else if (state.walking) pose = Math.floor(state.walkDistance / (player.crouching ? 15 : 30)) % 2 ? "stepB" : "stepA";
  drawBeaver(player, pose, !state.hat, flash);
}

function drawRevolverPose(shot, now, flash) {
  const age = now - shot.at;
  const { x, y } = shotOrigin(player, shot.facing);
  drawBeaver({ ...player, facing: shot.facing }, "fire", !state.hat, flash);
  drawRevolver(x, y, shot.facing, shot.angle, age);
}

function drawRevolver(x, y, facing, angle, age) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);
  ctx.rotate(angle - (age >= 42 ? 0.18 * (1 - age / 145) : 0));
  sceneryRect(ctx, "#181319", -14, -6, 16, 13);
  sceneryRect(ctx, "#181319", 0, -6, 11, 9);
  sceneryRect(ctx, "#cdc2af", -10, -5, 18, 3);
  sceneryRect(ctx, "#716776", -12, -1, 13, 6);
  sceneryRect(ctx, "#a89e91", -7, 0, 5, 4);
  sceneryRect(ctx, "#382c37", -11, 5, 7, 8);
  sceneryRect(ctx, BEAVER_PALETTE.h, -17, 5, 9, 7);
  if (age < 42) {
    sceneryRect(ctx, "#e78958", 10, -7, 11, 12);
    sceneryRect(ctx, "#ffe9a8", 10, -3, 15, 4);
  }
  ctx.restore();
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
  kind, pixelSprite(palette, { idle: rows, breathe: breathingEnemyRows(rows), ...ENEMY_POSES[kind] }),
]));

function breathingEnemyRows(rows) {
  return rows.map((row, i) => i >= 9 && i <= 11 ? row.replace(/([a-z])\1([a-z])/i, "$1$3$3") : row);
}

const VENT_RUNNER_ROWS = [
  "............#.....",
  "...........#i#....",
  ".........##ii##...",
  ".......##bbiiii##.",
  "......#rr###s#s#..",
  "...###rrbb#sshh##.",
  "..#drr#bibbr##s#..",
  ".##ddr#bii#ss##...",
  "#drr###dd#sss#....",
  "##r#...###rr#.....",
  "####.....######...",
];
const VENT_SPRINTER = pixelSprite(ENEMY_ART.sprinter.palette, {
  idle: VENT_RUNNER_ROWS,
  breathe: withPixelRows(VENT_RUNNER_ROWS, 4, [".....##rr###s#s#..", "..###drrbi#sshh##."]),
  stepA: withPixelRows(VENT_RUNNER_ROWS, 8, ["#drr###dd#sss#....", "####...#r##rr#....", ".......#######...."]),
  stepB: withPixelRows(VENT_RUNNER_ROWS, 8, [".#drr##dd#sss#....", "..#drrr###rr#.....", "..######...#####.."]),
  windup: withPixelRows(VENT_RUNNER_ROWS, 0, [
    "..................", "...........##.....", "..........#i#.....", "........##bi##....",
    "......##bbiiii##..", "...###rr###s#s##..", "..#drr#bib#sshh##.",
  ]),
  dashA: withPixelRows(VENT_RUNNER_ROWS, 7, [".##dd##bii##sshs##", "#drr###dd###sss###", "#rr#...###rr#.....", "#####....######..."]),
  dashB: withPixelRows(VENT_RUNNER_ROWS, 7, [".##dd##bii##sshs##", ".#drr#ddd#s#sss###", "..#rrr###rrr#.....", "..#####...#####..."]),
});

function enemyPose(enemy, now) {
  const moving = enemy.grounded && Math.abs(enemy.vx) > 20;
  const attacking = now < enemy.attackUntil;
  const warning = now < enemy.warningUntil;
  const step = Math.floor(now / 120) % 2 ? "stepA" : "stepB";
  const idle = enemy.grounded && !reducedMotionQuery?.matches && (now + enemy.idleOffset) % 1700 > 1050 ? "breathe" : "idle";

  switch (enemy.kind) {
    case "shield": return attacking ? "attack" : warning ? "windup" : moving ? step : idle;
    case "sprinter":
      if (warning) return "windup";
      if (moving && now < enemy.dashUntil) return Math.floor(now / 70) % 2 ? "dashA" : "dashB";
      return attacking ? "dashA" : moving ? step : idle;
    case "high": return attacking ? "attack" : warning ? "windup" : Math.floor(now / 190) % 2 ? "fin" : "idle";
    case "rookie": return attacking ? "attack" : moving ? step : idle;
  }
  return "idle";
}

function drawEnemies(now) {
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const sprite = enemy.crawling ? VENT_SPRINTER : ENEMY_SPRITES[enemy.kind];
    const art = ENEMY_ART[enemy.kind];
    const color = art.palette[art.accent];
    const warning = now < enemy.warningUntil;
    const flash = now < enemy.hitUntil;
    const dx = player.x + player.w / 2 - enemy.x - enemy.w / 2;
    if (enemy.kind === "sprinter" || enemy.behavior === "patrol") enemy.renderFacing = enemy.facing;
    else if (enemy.passive) enemy.renderFacing = 1;
    else if (!flash && Math.abs(dx) >= 16) enemy.renderFacing = Math.sign(dx);
    const flip = enemy.renderFacing < 0;
    drawPixelSprite(sprite, enemyPose(enemy, now), enemy.x, enemy.y, flip, flash ? color : undefined);
    if (enemy.muzzle && now < enemy.muzzle.until) {
      const { x, y, until } = enemy.muzzle;
      const size = until - now > 50 ? 8 : 5;
      sceneryRect(ctx, "#ff986e", Math.round(x) - size, Math.round(y) - 2, size * 2, 4);
      sceneryRect(ctx, "#ff986e", Math.round(x) - 2, Math.round(y) - size, 4, size * 2);
      sceneryRect(ctx, "#fff3c9", Math.round(x) - 3, Math.round(y) - 3, 6, 6);
    }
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

function drawBeaverTailAttack(actor, attack, hatOn, blockAtDoor = true, strike = tailStrike(actor, attack, blockAtDoor)) {
  const { x, y, reach, direction } = strike;
  const sprite = actor.crouching ? BEAVER_CROUCHING : BEAVER_STANDING;
  const pixel = sprite.pixel;
  const bodyX = Math.round(actor.x);
  const bodyY = Math.round(actor.y);
  const rootX = bodyX + actor.w / 2 + direction * pixel * 4;
  const rootY = bodyY + Math.floor((y - actor.y) / pixel) * pixel;
  const columns = reach > 0 ? Math.max(0, Math.floor((reach + direction * (x - rootX)) / pixel)) : 0;
  const swing = attack.age < 55 ? -pixel : attack.age > 115 ? pixel : 0;
  const paddle = [2, 2, 3, 3, 4, 5, 6, 7, 7, 7, 7, 6, 5, 4, 3, 2];
  const damage = beaverDamagePhase(player.hp);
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
      const woundColumn = Math.floor(columns * 0.54);
      if (damage > 0 && (column === woundColumn || (damage === 3 && column === woundColumn + 1))) {
        const ink = damage === 3 ? (column === woundColumn ? BEAVER_PALETTE.z : BEAVER_PALETTE.r) : damage === 2 ? BEAVER_PALETTE.r : BEAVER_PALETTE.v;
        const stainHeight = Math.min(damage, cells - 2) * pixel;
        sceneryRect(ctx, ink, left, top + pixel, pixel, stainHeight);
      }
    }
  }
  const turned = attack.age >= 15 && attack.age < 182;
  const pose = !turned ? "windup" : attack.age < 115 ? "spin" : "spinRecover";
  drawBeaver({ ...actor, facing: turned ? -direction : direction }, pose, hatOn);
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
    if (pickup.kind === "keycard") {
      sceneryRect(ctx, "#21282e", -15, -10, 30, 20);
      sceneryRect(ctx, ROOF_CARDS[pickup.room].color, -12, -8, 24, 16);
      sceneryRect(ctx, "#ebdbc0", -9, -5, 6, 5);
      for (let i = 0; i <= pickup.room; i++) sceneryRect(ctx, "#2c3440", 8 - i * 5, 3, 3, 3);
      ctx.restore();
      continue;
    }
    if (pickup.kind === "ammo") {
      sceneryRect(ctx, "#283443", -12, -9, 24, 18);
      sceneryRect(ctx, "#83bfbd", -12, 6, 24, 3);
      for (const x of [-7, -1, 5]) {
        sceneryRect(ctx, "#e5aa73", x, -5, 3, 10);
        sceneryRect(ctx, "#fff0bc", x, -6, 3, 3);
      }
      ctx.restore();
      continue;
    }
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
let bulletHalo;

function drawBulletHalo(x, y) {
  if (!bulletHalo) {
    bulletHalo = document.createElement("canvas");
    bulletHalo.width = bulletHalo.height = 52;
    const paint = bulletHalo.getContext("2d");
    const halo = paint.createRadialGradient(26, 26, 2, 26, 26, 26);
    halo.addColorStop(0, "rgba(255,232,181,.74)");
    halo.addColorStop(0.35, "rgba(255,192,132,.48)");
    halo.addColorStop(0.7, "rgba(229,115,91,.18)");
    halo.addColorStop(1, "rgba(229,115,91,0)");
    sceneryRect(paint, halo, 0, 0, 52, 52);
  }
  ctx.drawImage(bulletHalo, x - 26, y - 26);
}

function projectileSprite(radius) {
  const key = radius;
  if (projectileSprites.has(key)) return projectileSprites.get(key);

  const center = Math.ceil(radius * 2.8);
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = center * 2;
  const paint = sprite.getContext("2d");
  const glow = "255,104,75";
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
  disk("#6a303e", radius);
  disk("#ff8e69", radius - 1.5);
  disk("#fff2cc", radius * 0.43, -1.5);
  projectileSprites.set(key, sprite);
  return sprite;
}

function drawProjectiles() {
  for (const shot of state.projectiles) {
    const x = Math.round(shot.x);
    const y = Math.round(shot.y);
    drawBulletHalo(x, y);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(shot.vy, shot.vx));
    sceneryRect(ctx, "rgba(255,154,88,.23)", -27, -5, 32, 10);
    sceneryRect(ctx, "#d88455", -19, -2, 13, 4);
    sceneryRect(ctx, "#51343c", -8, -5, 15, 10);
    sceneryRect(ctx, "#e9ab65", -7, -3, 10, 6);
    sceneryRect(ctx, "#fff3c9", 1, -3, 5, 6);
    sceneryRect(ctx, "#ffe199", 6, -2, 3, 4);
    ctx.restore();
  }
  for (const shot of state.enemyProjectiles) {
    const sprite = projectileSprite(shot.r);
    ctx.drawImage(sprite, shot.x - sprite.width / 2, shot.y - sprite.height / 2);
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
  drawFlyingHat(state.hat, now);
}

function drawFlyingHat(hat, now) {
  ctx.save();
  ctx.translate(Math.round(hat.x), Math.round(hat.y));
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

function smooth01(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function travel01(value) {
  const t = clamp(value, 0, 1);
  const ramp = 0.18;
  if (t < ramp) return t * t / (2 * ramp * (1 - ramp));
  if (t > 1 - ramp) return 1 - (1 - t) ** 2 / (2 * ramp * (1 - ramp));
  return (t - ramp / 2) / (1 - ramp);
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
      update(dt, state.mode === "boss" ? bossPresentationTime(time) : time);
    }
    if (state.knockout && !state.knockout.shown) {
      advanceKnockout(dt);
      updateParticles(dt);
    }
  }
  updateSoundtrack(time);
  updateExpeditionAmbience();
  const viewTime = state.mode === "boss" ? bossPresentationTime(time) : time;
  updateContextHint(viewTime);
  draw(viewTime);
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
document.getElementById("stageSelectButton").addEventListener("click", () => openStagePicker());
document.getElementById("stagePickerBack").addEventListener("click", closeStagePicker);
ui.stagePicker.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeStagePicker();
});
const stageGrid = document.getElementById("stageGrid");
for (const [index, [name]] of STAGE_CARDS.entries()) {
  const button = document.createElement("button");
  button.className = "stage-card";
  button.id = "stageCard" + index;
  const image = document.createElement("span");
  image.className = "stage-preview";
  image.setAttribute("aria-hidden", "true");
  image.style.setProperty("--preview-y", `${100 * index / (STAGE_CARDS.length - 1)}%`);
  const label = document.createElement("span");
  label.textContent = name;
  button.append(image, label);
  button.addEventListener("click", () => selectStage(index));
  stageGrid.append(button);
}
document.getElementById("storyContinueButton").addEventListener("click", startNewGame);
document.getElementById("storyBackButton").addEventListener("click", showStartScreen);
document.getElementById("gameFullscreenButton").addEventListener("click", toggleFullscreen);
document.getElementById("pauseButton").addEventListener("click", pauseGame);
document.getElementById("bossStartButton").addEventListener("click", startBriefedBattle);
ui.bossBriefing.addEventListener("cancel", (event) => event.preventDefault());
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
function retrySection() {
  ui.defeat.close();
  resetWorld(true);
  state.running = !ui.bossBriefing.open;
  state.lastTime = performance.now();
}
document.getElementById("retryButton").addEventListener("click", retrySection);
document.getElementById("restartButton").addEventListener("click", () => {
  ui.defeat.close();
  resetWorld(false);
  state.running = true;
  state.lastTime = performance.now();
});
function retryChapter() {
  if (!ui.victory.open) return;
  ui.victory.close();
  startCampaignStage({ checkpoint: "flight", hp: 100 }, performance.now());
}
document.getElementById("victoryRestartButton").addEventListener("click", retryChapter);
function finishVictory() {
  ui.victory.close();
  showStartScreen();
}
document.getElementById("victoryMenuButton").addEventListener("click", finishVictory);

function bindTouchActivation(id, handler) {
  const element = document.getElementById(id);
  element.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch") return;
    if (element.closest("#stagePicker")) return;
    event.preventDefault();
    handler();
  }, { passive: false });
}

bindTouchActivation("newGameButton", startNewGame);
bindTouchActivation("stageSelectButton", () => openStagePicker());
bindTouchActivation("storyContinueButton", startNewGame);
bindTouchActivation("storyBackButton", showStartScreen);
bindTouchActivation("gameFullscreenButton", toggleFullscreen);
bindTouchActivation("pauseButton", pauseGame);
bindTouchActivation("bossStartButton", startBriefedBattle);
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
bindTouchActivation("retryButton", retrySection);
bindTouchActivation("restartButton", () => {
  if (ui.defeat.open) ui.defeat.close();
  resetWorld(false);
  state.running = true;
  state.lastTime = performance.now();
});
bindTouchActivation("victoryRestartButton", retryChapter);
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
    if (event.pointerType === "touch" && !element.closest("#stagePicker")) event.preventDefault();
  }, { passive: false });
  element.addEventListener("touchstart", (event) => {
    if (!element.closest("#stagePicker")) event.preventDefault();
  }, { passive: false });
});

["contextmenu", "selectstart", "dragstart"].forEach((eventName) => {
  window.addEventListener(eventName, (event) => event.preventDefault(), { passive: false });
});

for (const eventName of ["touchstart", "touchmove"]) {
  document.addEventListener(eventName, (event) => {
    if (!ui.story.contains(event.target) && !event.target.closest?.(".music-setting, #stagePicker")) {
      event.preventDefault();
    }
  }, { passive: false });
}

window.addEventListener("blur", clearInputState);
window.addEventListener("resize", () => { if (!controlsEditing) applyControlLayout(); });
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
