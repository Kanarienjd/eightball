const VOLCANO_NAMES = { flight: "Погоня", descent: "Жерло вулкана", hound: "Трёхглавый пёс", base: "База в вулкане" };
const FLIGHT_LENGTH = 60;
const DIVE_LENGTH = 4420;
const CRATER_ENTRY_TIME = 2.95;
const CRATER_SHOT_TIME = 1.02;
const SNIPER_TRACK = 0.91;
const SNIPER_LOCK = 0.32;
const SPEEDER_NOSE = 30;
const SPEEDER_HIT = { halfWidth: 29, halfHeight: 18 };
const BOMB_BLAST = 58;
const AIRFRAME = [
  [-36, -22, 79, 10], // Cabin and nose.
  [-83, -23, -29, 6], // Tail boom and fin.
  [-29, 10, 64, 21], // Landing skids.
];
const HOUND_PHRASE_STEPS = 48;
const HOUND_ANSWER_STEP = 24;
const HOUND_RING_LEAD = 1020;
const FLIGHT_ROUTES = [
  { at: 0, name: "Город", sky: ["#17182e", "#494064"], far: "#393652", near: "#292940", lights: "#e5aa77" },
  { at: 12, name: "Промзона", sky: ["#17242f", "#594355"], far: "#41374a", near: "#2b2838", lights: "#f0ac71" },
  { at: 25, name: "Окраина", sky: ["#172a38", "#405b62"], far: "#344955", near: "#243b45", lights: "#e9c384" },
  { at: 38, name: "Горы", sky: ["#161e36", "#4b5369"], far: "#373f5b", near: "#252d43", lights: "#c5d5e0" },
  { at: 52, name: "Вулкан", sky: ["#291c2b", "#67404c"], far: "#513b4e", near: "#342638", lights: "#f5945e" },
];
const SPEEDER_WAVES = [
  [4, -1, 0.46], [8, 1, 0.33], [12, -1, 0.65, "charge"], [15, 1, 0.41, "repair"], [19, 1, 0.58], [22, -1, 0.27, "bomb"],
  [26, -1, 0.62, "charge"], [29, 1, 0.43], [33, 1, 0.28, "bomb"], [36, -1, 0.55], [39, -1, 0.33, "charge"],
  [41, 1, 0.64, "repair"], [43, 1, 0.37], [45, -1, 0.25, "bomb"], [47, 1, 0.29, "charge"],
  [49, -1, 0.62], [51, 1, 0.44, "charge"], [54, -1, 0.34, "bomb"],
];
const DIVE_HAZARDS = [
  [460, "ledge", 0.29, 0.21], [750, "ledge", 0.72, 0.22], [1030, "gun", 0.20], [1260, "ledge", 0.34, 0.29],
  [1490, "beam", 0.18, 0.65], [1650, "beam", 0.82, 0.52], [1810, "beam", 0.18, 0.34],
  [2040, "gun", 0.81],
  [2330, "sweep", 0.18, 0.44], [2480, "beam", 0.82, 0.63], [2630, "sweep", 0.18, 0.57], [2790, "beam", 0.82, 0.36],
  [3020, "gun", 0.20],
  [3260, "sweep", 0.82, 0.36], [3400, "beam", 0.18, 0.51], [3540, "sweep", 0.82, 0.62], [3690, "beam", 0.18, 0.43],
];
const LASER_SECTORS = [[1380, 1870], [2220, 2850], [3150, 3750]];
const HOUND_LINES = [
  [43, 3, [[0, 0, 55], [8, 1, 58]]],
  [39, 4, [[0, 1, 58], [4, 2, 63], [10, 0, 55]]],
  [46, 4, [[0, 2, 65], [4, 0, 58], [8, 1, 62], [13, 2, 65]]],
  [41, 4, [[0, 0, 53], [4, 1, 60], [8, 2, 65], [12, 1, 60], [16, 0, 53]]],
];
const HOUND_HEADS = [
  { x: 502, y: 223, ink: "#ff976f", dark: "#8a473e" },
  { x: 620, y: 164, ink: "#ffd080", dark: "#815344" },
  { x: 724, y: 204, ink: "#9ce5df", dark: "#537874" },
];

function makeHoundScore() {
  const score = makeBossScore(HOUND_LINES.map(([root, third, line]) =>
    [root, third, line.map(([step, , midi]) => [HOUND_ANSWER_STEP + step, midi])]), 520, 134, HOUND_PHRASE_STEPS);
  HOUND_LINES.flatMap(([, , line]) => line).forEach(([, head], i) => {
    score.chart[i].head = head;
    score.chart[i].callStep = score.chart[i].step - HOUND_ANSWER_STEP;
  });
  return score;
}

function makeExpedition(checkpoint) {
  if (!Object.hasOwn(VOLCANO_NAMES, checkpoint)) return null;
  return {
    kind: checkpoint, elapsed: 0, depth: 0, x: checkpoint === "base" ? 123 : W * 0.46,
    y: checkpoint === "flight" ? H * 0.42 : H * 0.35,
    vx: 0, vy: 0, aim: 1, cooldown: 0, hitAt: -10, crash: null, boarding: null, nextWave: 0,
    enemies: [], bullets: [], sparks: [], repairs: [], explosions: [],
    hazards: DIVE_HAZARDS.map(([z, kind, x, gap]) => ({ z, kind, x: x * W, gap, shotAt: -1 })),
  };
}

function expeditionHint(scene) {
  if (!scene || scene.crash || scene.boarding) return null;
  if (scene.kind === "flight" && !scene.launch && scene.elapsed < 8) {
    return scene.elapsed < 2.8
      ? { title: "Набери высоту", keys: ["↑", "↓"], touchKeys: ["Вверх", "Вниз"] }
      : { title: "Огонь", keys: ["J"], touchKeys: ["Удар хвостом"] };
  }
  if (scene.kind === "descent" && scene.elapsed < 4) return { title: "Маневрируй", keys: ["←", "→"] };
  return null;
}

function expeditionControls(kind) {
  const controls = document.getElementById("mobileControls");
  if (kind) controls.setAttribute("data-expedition", kind);
  else controls.removeAttribute("data-expedition");
  if (kind === "flight") {
    setTouchLabel("touchJump", "Вверх");
    setTouchLabel("touchCrawl", "Вниз");
  }
}

function expeditionInput(scene, code) {
  if (!state.running || scene.crash || scene.launch || scene.kind !== "flight") return;
  if (code === "ArrowLeft" || code === "KeyA") scene.aim = -1;
  if (code === "ArrowRight" || code === "KeyD") scene.aim = 1;
  if (code === "KeyL") scene.aim *= -1;
  if (code === "KeyJ") fireExpeditionShot(scene);
}

function expeditionAxis(negative, positive) {
  return Number(positive.some((key) => keys.has(key))) - Number(negative.some((key) => keys.has(key)));
}

function fireExpeditionShot(scene) {
  if (scene.cooldown > 0) return;
  scene.cooldown = 0.20;
  for (const offset of [2, 14]) {
    scene.bullets.push({ x: scene.x + 14 + scene.aim * 32, y: scene.y + offset, vx: scene.aim * 710, vy: 0, friendly: true });
  }
  tone(280, 0.075, { endFrequency: 108, volume: 0.027, type: "triangle" });
}

function expeditionSparks(scene, x, y, color, count = 9) {
  for (let i = 0; i < count; i++) {
    scene.sparks.push({ x, y, vx: random(-135, 135), vy: random(-95, 95), left: random(0.13, 0.35), color });
  }
}

function expeditionDamage(scene, amount) {
  if (scene.elapsed - scene.hitAt < (scene.kind === "flight" ? 0.55 : 0.72) || state.knockout) return;
  scene.hitAt = scene.elapsed;
  player.hp = Math.max(0, player.hp - amount);
  playSound("hurt");
  expeditionSparks(scene, scene.x, scene.y, "#ffc09a");
  updateHud();
  if (player.hp === 0) {
    state.knockout = { loser: "player", elapsed: 0, shown: false, landed: true, floor: H + 180 };
    state.running = false;
    clearInputState();
  }
}

function advanceRepairs(scene, dt) {
  for (const kit of scene.repairs) {
    kit.age += dt;
    kit.x -= 43 * dt;
    kit.y = Math.min(H * 0.66 - 12, kit.y + (kit.age < 0.3 ? -34 : 24) * dt);
    if (kit.age > 0.2 && player.hp < 100 &&
        AIRFRAME.some(([l, t, r, b]) => kit.x + 12 > scene.x + l && kit.x - 12 < scene.x + r &&
          kit.y + 10 > scene.y + t && kit.y - 10 < scene.y + b)) {
      kit.used = true;
      player.hp = Math.min(100, player.hp + 18);
      playSound("pickup");
      updateHud();
    }
  }
  scene.repairs = scene.repairs.filter((kit) => !kit.used && kit.x > -28 && kit.age < 6.5);
}

function advanceExpedition(dt, now) {
  const scene = state.expedition;
  scene.elapsed += dt;
  for (const spark of scene.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.left -= dt;
  }
  scene.sparks = scene.sparks.filter((spark) => spark.left > 0);
  for (const explosion of scene.explosions) explosion.age += dt;
  scene.explosions = scene.explosions.filter(({ age }) => age < 0.6);
  scene.previousX = scene.x;
  scene.previousY = scene.y;
  const dx = expeditionAxis(["KeyA", "ArrowLeft"], ["KeyD", "ArrowRight"]);
  const dy = expeditionAxis(["KeyW", "ArrowUp"], ["KeyS", "ArrowDown"]);
  if (scene.kind === "base") {
    scene.vx = approach(scene.vx, dx * 245, dt * 1100);
    scene.x = clamp(scene.x + scene.vx * dt, 85, W - 90);
    if (scene.x >= W - 125 && !scene.boarding) {
      scene.boarding = { start: scene.elapsed, x: scene.x };
      clearInputState();
      playSound("gate");
    }
    if (scene.boarding) {
      const progress = smooth01((scene.elapsed - scene.boarding.start) / 0.86);
      scene.x = scene.boarding.x + (W - 96 - scene.boarding.x) * progress;
      if (progress === 1) finishExpedition();
    }
    return;
  }
  if (scene.kind === "flight") {
    advanceFlight(scene, dx, dy, dt, now);
  } else {
    advanceDescent(scene, dx, dt, now);
  }
}

function advanceFlight(scene, dx, dy, dt, now) {
  if (scene.launch) {
    const p = smooth01(scene.elapsed / 1.55);
    scene.x = scene.launch.x + (W * 0.46 - scene.launch.x) * p;
    scene.y = scene.launch.y + (H * 0.42 - scene.launch.y) * p;
    if (p === 1) scene.launch = null;
    return;
  }
  if (scene.elapsed >= FLIGHT_LENGTH || scene.crash) {
    if (!scene.crash) {
      scene.crash = { at: scene.elapsed, x: scene.x, y: scene.y, struck: false };
      scene.bullets.length = 0;
      scene.enemies.length = scene.repairs.length = 0;
      clearInputState();
    }
    const crash = scene.crash;
    const age = scene.elapsed - crash.at;
    if (age >= CRATER_SHOT_TIME && !crash.struck) {
      crash.struck = true;
      playSound("bossFall");
      expeditionExplosion(scene, scene.x, scene.y, 1.8);
    }
    if (crash.struck) {
      const fall = age - CRATER_SHOT_TIME;
      scene.x = crash.x + fall * 94;
      scene.y = crash.y + fall * fall * 220;
    }
    if (age >= CRATER_ENTRY_TIME) {
      const { x, y } = craterParachute(crash, age);
      const visualOffset = scene.elapsed;
      startCampaignStage({ checkpoint: "descent", hp: player.hp }, now);
      state.expedition.x = x;
      state.expedition.y = y;
      state.expedition.entered = true;
      state.expedition.visualOffset = visualOffset;
    }
    return;
  }
  scene.vx = approach(scene.vx, dx * 266, dt * 1280);
  scene.vy = approach(scene.vy, dy * 280, dt * 1450);
  scene.x = clamp(scene.x + scene.vx * dt, 125, W - 125);
  scene.y = clamp(scene.y + scene.vy * dt, 103, mobileLandscapeQuery?.matches ? H * 0.66 : H - 92);
  scene.cooldown -= dt;
  if (keys.has("KeyJ")) fireExpeditionShot(scene);
  const wave = SPEEDER_WAVES[scene.nextWave];
  if (wave && scene.elapsed >= wave[0]) {
    const [, side, lane, attack] = wave;
    scene.enemies.push({ x: side < 0 ? -55 : W + 55, y: H * lane,
      side, born: scene.elapsed, hp: scene.elapsed >= 38 ? 3 : 2, nextShot: scene.elapsed + 1.15,
      shotsLeft: scene.elapsed >= 36 ? 3 : 2, attack });
    scene.nextWave++;
  }
  for (const enemy of scene.enemies) {
    const age = scene.elapsed - enemy.born;
    enemy.previousX = enemy.x;
    enemy.x += -enemy.side * (age < 1.05 ? 235 : age > 5.4 ? 235 : 92) * dt;
    if (enemy.hp <= 0 || enemy.x < 34 || enemy.x > W - 34) continue;
    if (Math.abs(scene.x - enemy.x) < 48 && Math.abs(scene.y - enemy.y) < 24) expeditionDamage(scene, 10);
    if (!enemy.shotsLeft || age >= 5.6) continue;
    const kind = enemy.shotsLeft === 2 ? enemy.attack : null;
    const vx = -enemy.side * (kind === "charge" ? 495 : scene.elapsed > 38 ? 359 : 310);
    if (enemy.nextShot - scene.elapsed < (kind === "charge" || kind === "bomb" ? 0.75 : 0.46) && enemy.shotVy === undefined) {
      const timeToPass = Math.max(0.27, (scene.x - enemy.x - vx * 0.19) / vx);
      const maxSlope = scene.elapsed >= 38 ? 162 : 124;
      enemy.shotVy = clamp((scene.y - enemy.y - 5) / timeToPass, -maxSlope, maxSlope);
      enemy.warning = kind;
    }
    if (scene.elapsed >= enemy.nextShot) {
      scene.bullets.push(kind === "bomb"
        ? { x: enemy.x, y: enemy.y + 14, vx: -enemy.side * 116, vy: 34, kind, age: 0 }
        : { x: enemy.x - enemy.side * SPEEDER_NOSE, y: enemy.y + 5, vx, vy: enemy.shotVy ?? 0, kind });
      enemy.shotsLeft--;
      enemy.nextShot += scene.elapsed > 38 ? 1.06 : 1.5;
      enemy.shotVy = undefined;
      enemy.warning = null;
    }
  }
  advanceExpeditionBullets(scene, dt);
  scene.enemies = scene.enemies.filter((enemy) => enemy.hp > 0 && scene.elapsed - enemy.born < 8);
  advanceRepairs(scene, dt);
}

function craterParachute(crash, age) {
  const { x, y } = craterCamera(crash, age);
  const p = smooth01((age - CRATER_SHOT_TIME) / 0.93);
  const intoShaft = smooth01((age - 2.12) / (CRATER_ENTRY_TIME - 2.12));
  const arc = Math.sin(p * Math.PI) * 55;
  return {
    x: crash.x + (x - crash.x) * p + (W * 0.46 - x) * intoShaft,
    y: crash.y + (y - crash.y) * p - arc + (H * 0.36 - y) * intoShaft,
  };
}

function expeditionExplosion(scene, x, y, power = 1, repair = false) {
  scene.explosions.push({ x, y, power, repair, age: 0 });
  expeditionSparks(scene, x, y, "#fff3ba", 12);
  expeditionSparks(scene, x, y, "#ff6d4d", 14);
}

function advanceDescent(scene, dx, dt, now) {
  scene.depth = Math.min(DIVE_LENGTH, scene.depth + dt * 112);
  if (scene.depth >= DIVE_LENGTH - 525) {
    if (!scene.landing) {
      scene.landing = { x: scene.x, boss: createBossState(now, "hound") };
      scene.vx = 0;
      scene.bullets.length = 0;
    }
    const p = descentLanding(scene);
    scene.x = scene.landing.x + (BOSS_HERO_X - scene.landing.x) * smooth01(p / 0.82);
    scene.y = H * 0.36 + (DIRECTOR_FLOOR - BEAVER_STANDING.h / 2 - H * 0.36) * p;
    if (p === 1) {
      startCampaignStage({ checkpoint: "hound", hp: player.hp }, now, { autoHound: true });
      state.boss.lavaOffset = (scene.visualOffset ?? 0) + scene.elapsed - now / 1000;
    }
    return;
  }
  scene.vx = approach(scene.vx, dx * 292, dt * 1170);
  scene.x = clamp(scene.x + scene.vx * dt, W * 0.23, W * 0.77);
  scene.y = H * 0.36;
  if (dx) scene.aim = dx;
  for (const hazard of scene.hazards) {
    const distance = hazard.z - scene.depth;
    if (hazard.kind === "gun" && distance < 286 && hazard.shotAt < 0) {
      hazard.shotAt = scene.elapsed + SNIPER_TRACK + SNIPER_LOCK;
      hazard.aimX = scene.x;
      playSound("gate");
    }
    if (hazard.kind === "gun" && hazard.shotAt > 0 && scene.elapsed < hazard.shotAt - SNIPER_LOCK) {
      hazard.aimX = scene.x;
    }
    if (hazard.kind === "gun" && hazard.shotAt > 0 && scene.elapsed >= hazard.shotAt && !hazard.fired) {
      const muzzle = sniperMuzzle(hazard);
      const dx = hazard.aimX - muzzle;
      const dy = 1 - distance;
      const length = Math.hypot(dx, dy) || 1;
      scene.bullets.push({ x: muzzle, y: scene.y + distance - 1, vx: dx * 580 / length, vy: dy * 580 / length, kind: "sniper" });
      hazard.fired = true;
      playSound("revolver");
    }
    if (hazard.kind === "ledge" && Math.abs(distance) < 28 && Math.abs(scene.x - hazard.x) < hazard.gap * W / 2 + 11) {
      expeditionDamage(scene, 14);
    }
    if ((hazard.kind === "beam" || hazard.kind === "sweep") && distance <= 12 && distance >= -23) {
      const [left, right] = descentGap(hazard, distance);
      if (scene.x - 13 < left || scene.x + 13 > right) expeditionDamage(scene, 18);
    }
  }
  advanceExpeditionBullets(scene, dt);
}

function descentLanding(scene) {
  return smooth01((scene.depth - DIVE_LENGTH + 525) / 525);
}

function sniperMuzzle(hazard) {
  return hazard.x + (hazard.x < W / 2 ? 31 : -31);
}

function descentGap(hazard, distance) {
  const sweep = hazard.kind === "sweep";
  const center = hazard.gap * W + (sweep ? 62 * Math.sin(distance / 110 + hazard.z * 0.06) : 0);
  const half = sweep ? 67 : 80;
  return [center - half, center + half];
}

function sweptExpeditionHit(x, y, nextX, nextY, [left, top, right, bottom], pad = 0) {
  let start = 0;
  let end = 1;
  for (const [from, to, min, max] of [[x, nextX, left - pad, right + pad], [y, nextY, top - pad, bottom + pad]]) {
    const delta = to - from;
    if (!delta) {
      if (from < min || from > max) return false;
      continue;
    }
    const first = (min - from) / delta;
    const last = (max - from) / delta;
    start = Math.max(start, Math.min(first, last));
    end = Math.min(end, Math.max(first, last));
    if (start > end) return false;
  }
  return true;
}

function advanceExpeditionBullets(scene, dt) {
  for (const shot of scene.bullets) {
    const beforeX = shot.x;
    const beforeY = shot.y;
    if (shot.kind === "bomb") {
      shot.age += dt;
      shot.vy += 420 * dt;
    }
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.friendly) {
      const { halfWidth, halfHeight } = SPEEDER_HIT;
      const target = [-halfWidth, -halfHeight, halfWidth, halfHeight];
      const enemy = scene.enemies.find((e) => e.hp > 0 && sweptExpeditionHit(beforeX - (e.previousX ?? e.x),
        beforeY - e.y, shot.x - e.x, shot.y - e.y, target, 2));
      if (enemy) {
        enemy.hp--;
        shot.spent = true;
        if (enemy.hp) expeditionSparks(scene, enemy.x, enemy.y, "#ffdf9a", 5);
        else {
          const repair = enemy.attack === "repair";
          expeditionExplosion(scene, enemy.x, enemy.y, 1, repair);
          if (repair) scene.repairs.push({ x: enemy.x, y: enemy.y + 6, age: 0 });
          tone(100, 0.16, { endFrequency: 38, volume: 0.031, type: "triangle" });
        }
      }
    } else {
      const bounds = scene.kind === "flight" ? AIRFRAME : [[-15, -15, 15, 20]];
      const radius = shot.kind === "bomb" ? 10 : shot.kind === "charge" ? 8 : 3;
      const hit = bounds.some((box) => sweptExpeditionHit(beforeX - (scene.previousX ?? scene.x),
        beforeY - (scene.previousY ?? scene.y), shot.x - scene.x, shot.y - scene.y, box, radius));
      const bomb = shot.kind === "bomb";
      if (hit || bomb && shot.age >= 0.84) {
        shot.spent = true;
        if (bomb) expeditionExplosion(scene, shot.x, shot.y, 1.15);
        const blast = bomb && bounds.some(([left, top, right, bottom]) => {
          const x = shot.x - scene.x;
          const y = shot.y - scene.y;
          return Math.hypot(x - clamp(x, left, right), y - clamp(y, top, bottom)) < BOMB_BLAST;
        });
        if (hit || blast) {
          expeditionDamage(scene, bomb ? 24 : shot.kind === "charge" ? 20 : shot.kind === "sniper" ? 17 : 10);
        }
      }
    }
  }
  scene.bullets = scene.bullets.filter(({ x, y, spent }) => !spent && x > -45 && x < W + 45 && y > -35 && y < H + 35);
}

function finishExpedition() {
  state.running = false;
  clearInputState();
  writeCampaignProgress({ ...state.campaign, volcanoCompleted: true });
  document.getElementById("victoryTitle").textContent = "База найдена";
  document.getElementById("victoryText").textContent = "Бобёр добрался до базы внутри вулкана.";
  document.getElementById("victoryRestartButton").textContent = "Повторить главу";
  playSound("checkpoint");
  ui.victory.showModal();
}

function playExpeditionStep(at) {
  const scene = state.expedition;
  const index = soundtrack.step;
  const tick = index % 16;
  const [root, third] = CHASE_HARMONY[Math.floor(index / 16) % CHASE_HARMONY.length];
  if (scene.kind === "flight") {
    const section = flightRoute(scene.elapsed);
    playRoofBeat(tick, at, root, third, section === 1 || section >= 3, section !== 2);
    const accent = [1, 5, 11, 13].indexOf(tick);
    if (accent !== -1 && section !== 2) {
      musicNote(root + 24 + [0, third, 7, 12][accent], at, 0.095, 0.032, "triangle");
    }
    if (section === 1 && tick % 4 === 3) musicNoise(at, 0.071, 0.059, soundtrack.hatFilter);
  } else {
    if (tick === 0 || tick === 8) musicKick(at, 0.11);
    if (tick === 0 || tick === 6 || tick === 12) musicNote(root - 12, at, 0.28, 0.105);
    if (tick === 0) playMusicPad(root - 7, at, 1.1);
    if (tick === 4 || tick === 11) musicNote(root + 12 + third, at, 0.17, 0.045);
    if (scene.kind === "descent" && scene.depth > 1500 && tick % 4 === 2) musicNoise(at, 0.055, 0.04, soundtrack.hatFilter);
  }
}

function playHoundBacking(score, phrase, tick, at, root) {
  if (tick % 4 === 0) musicKick(at, tick === 0 ? 0.13 : 0.088);
  if (tick === 4 || tick === 12) musicSnare(at, 0.06);
  if ([0, 6, 8, 14].includes(tick)) musicNote(root - 12, at, 0.20, 0.10);
  const call = phrase >= 0 && score.chart.find((note) => note.callStep === phrase % score.steps);
  if (call) playHoundBark(call, at, 0.17, soundtrack.bus);
}

function playHoundBark(note, at, duration, output) {
  const frequency = midiFrequency(note.midi - 12);
  tone(frequency, duration, { at, type: "square", endFrequency: frequency * 0.64,
    volume: [0.105, 0.092, 0.086][note.head], attack: 0.007, output });
  tone(frequency * (note.head === 1 ? 2 : 1.5), duration * 0.74, { at, type: "triangle",
    endFrequency: frequency * 0.87, volume: 0.044, attack: 0.005, output });
}

function houndTiming(boss, now) {
  const step = (now - boss.startedAt) / boss.score.stepMs - BOSS_INTRO_STEPS;
  const phase = ((step % HOUND_PHRASE_STEPS) + HOUND_PHRASE_STEPS) % HOUND_PHRASE_STEPS;
  const phrase = Math.floor(step / HOUND_PHRASE_STEPS);
  const pattern = HOUND_LINES[((phrase % HOUND_LINES.length) + HOUND_LINES.length) % HOUND_LINES.length][2];
  const last = pattern.at(-1)[0];
  const answering = step >= 0 && phase >= HOUND_ANSWER_STEP - HOUND_RING_LEAD / boss.score.stepMs &&
    phase <= HOUND_ANSWER_STEP + last + 1.8;
  return { step, answering, call: step >= 0 && phase <= last + 1.7 };
}

function flightRoute(elapsed) {
  return FLIGHT_ROUTES.findLastIndex(({ at }) => elapsed >= at);
}

function volcanoBlock(ink, x, y, w, h) {
  sceneryRect(ctx, ink, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function volcanoShape(ink, points, x = 0, y = 0, pixel = 1) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  for (const [i, [px, py]] of points.entries()) {
    ctx[i ? "lineTo" : "moveTo"](Math.round(x + px * pixel), Math.round(y + py * pixel));
  }
  ctx.closePath();
  ctx.fill();
}

function drawCockpit(block) {
  const rows = ["..####..", ".#bbbb#.", "########", ".#oh#oo#", ".#ohot##", "..#oo##."];
  const palette = { "#": "#25212b", b: "#c08753", o: "#bb633c", h: "#efa467", t: "#fff1bd" };
  block("#2b3544", 40, -74, 32, 24);
  rows.forEach((row, y) => Array.from(row).forEach((ink, x) => {
    if (palette[ink]) block(palette[ink], 40 + x * 4, -74 + y * 4, 4, 4);
  }));
  block("#a7c3bb", 41, -74, 28, 2);
}

function drawHelicopterGuns(block, aim, firing) {
  for (const [dy, tone] of [[-49, "#627983"], [-29, "#8ea1a0"]]) {
    block("#273745", -19, dy - 7, 42, 9);
    block("#19232e", -10, dy - 4, 20, 9);
    block(tone, aim > 0 ? 8 : -45, dy - 3, 37, 5);
    block("#bac3b4", aim > 0 ? 43 : -49, dy - 4, 8, 8);
    if (firing) {
      block("#ff9a54", aim > 0 ? 48 : -64, dy - 5, 16, 11);
      block("#fff0ad", aim > 0 ? 49 : -61, dy - 2, 12, 5);
    }
  }
}

function drawHelicopterDamage(block, integrity) {
  if (integrity <= 75) {
    for (const [x, y] of [[-50, -67], [-44, -62], [-38, -57], [72, -45]]) block("#23303a", x, y, 7, 4);
  }
  if (integrity <= 50) {
    block("#282633", -104, -59, 32, 11);
    block("#c28363", -99, -61, 18, 3);
    block("#272c39", -66, -75, 35, 18);
    block("#a0a698", -57, -75, 4, 14);
    block("#a0a698", -45, -72, 4, 12);
  }
  if (integrity <= 25) {
    block("#463542", -158, -64, 68, 11);
    block("#211f2a", 61, -76, 11, 23);
    block("#6f4948", -49, -42, 56, 10);
    block("#ef7551", -54, -79, 10, 9);
    block("#fac171", -54, -83, 6, 8);
  }
}

function flightTiles(distance, speed, span, draw) {
  const offset = distance * speed;
  const from = Math.floor(offset / span);
  for (let i = from - 2; i < from + W / span + 2; i++) {
    const seed = ((i * 193 + 4800) % 137 + 137) % 137;
    draw(i * span - offset, seed, i * span);
  }
}

function flightTerrainRoute(worldX, pace, seed) {
  const meters = (worldX - W * 0.46) / pace + (seed - 68) * 2;
  return flightRoute(Math.max(0, meters / 130));
}

function flightSkyInk(distance, band) {
  const seconds = distance / 130;
  const i = flightRoute(seconds + 1.4);
  const next = FLIGHT_ROUTES[i].sky[band];
  if (!i) return next;
  const p = smooth01((seconds - FLIGHT_ROUTES[i].at + 1.4) / 2.8);
  const before = parseInt(FLIGHT_ROUTES[i - 1].sky[band].slice(1), 16);
  const after = parseInt(next.slice(1), 16);
  const rgb = [16, 8, 0].map((shift) => {
    const from = (before >> shift) & 255;
    return Math.round(from + (((after >> shift) & 255) - from) * p);
  });
  return `rgb(${rgb.join(",")})`;
}

function drawDistrict(distance) {
  const road = 500;
  const pace = 0.81;
  const end = W * 0.46 + (FLIGHT_ROUTES[2].at * 130 - distance) * pace;
  const edge = clamp(end + 24, 0, W);
  flightTiles(distance, pace, 133, (x, seed, worldX) => {
    const index = flightTerrainRoute(worldX, pace, seed);
    if (index >= 2 || x > edge + 24) return;
    const industry = index === 1;
    const route = FLIGHT_ROUTES[index];
    const w = 56 + seed % 42;
    const y = road - (industry ? 48 : 67) - seed % (industry ? 44 : 112);
    volcanoBlock("#202232", x, y, w, road - y);
    volcanoBlock("#373647", x + 3, y + 8, w - 24, road - y - 9);
    volcanoBlock("#525166", x - 4, y - 3, w + 8, 4);
    volcanoBlock("#262839", x + 9, y - 12, w / 2, 9);
    for (let row = y + 17; row < road - 9; row += 18) {
      volcanoBlock("#272a3b", x + 6, row - 4, w - 14, 11);
      for (let col = 9; col < w - 9; col += 12) {
        const lit = (row + col + seed) % 9 < 6;
        volcanoBlock(lit ? route.lights : "#44465a", x + col, row, industry ? 6 : 4, 4);
        if (lit && col % 3 === 0) volcanoBlock("#9e7468", x + col, row + 4, 4, 2);
      }
    }
    if (industry) {
      volcanoBlock("#393041", x + w - 15, y - 45, 13, 70);
      volcanoBlock("#6c5862", x + w - 13, y - 43, 3, 58);
      volcanoBlock("#a16766", x + w - 15, y - 31, 13, 4);
      volcanoBlock("#645463", x + w - 29 - distance % 71 * 0.27, y - 54 - distance % 71 * 0.14, 31, 4);
    } else {
      volcanoBlock("#4a4659", x + w - 23, y - 25, 2, 22);
      volcanoBlock("#dd8a82", x + w - 25, y - 27, 5, 2);
    }
  });
  if (!edge) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, road - 4);
  ctx.lineTo(Math.max(0, end - 72), road - 4);
  ctx.lineTo(Math.max(0, end - 42), road + 4);
  ctx.lineTo(Math.max(0, end - 17), road + 17);
  ctx.lineTo(Math.max(0, end + 19), H + 2);
  ctx.lineTo(0, H + 2);
  ctx.closePath();
  ctx.clip();
  volcanoBlock("#2d2b37", 0, road, edge, H - road);
  volcanoBlock("#5c4d59", 0, road, edge, 3);
  for (let x = -(distance % 48); x < edge; x += 48) volcanoBlock("#a18a77", x, road + 18, 22, 2);
  for (const [lane, speed, offset] of [[10, 0.5, 34], [29, 1.24, 132]]) {
    flightTiles(distance + offset, speed, 190, (x, seed) => {
      const length = 18 + seed % 11;
      volcanoBlock("#172331", x, road + lane, length, 8);
      volcanoBlock(seed % 2 ? "#b16968" : "#7c98a0", x + 4, road + lane - 3, length - 10, 5);
      volcanoBlock("#ff8b76", x, road + lane + 2, 4, 3);
      volcanoBlock("#fff0b7", x + length - 2, road + lane + 1, 5, 4);
      volcanoBlock("rgba(254,218,156,.22)", x + length + 4, road + lane + 1, 18, 5);
    });
  }
  ctx.restore();
}

function drawForestLimits(distance, foreground = false) {
  const pace = foreground ? 1.09 : 0.56;
  const span = foreground ? 108 : 71;
  const boundary = W * 0.46 + (FLIGHT_ROUTES[2].at * 130 - distance) * pace;
  ctx.save();
  ctx.beginPath();
  ctx.rect(Math.max(0, boundary - 18), 0, Math.max(0, W - boundary + 18), H);
  ctx.clip();
  flightTiles(distance, pace, 248, (x, seed) => {
    const height = 11 + seed % 16;
    const y = H - (foreground ? 8 : 45);
    volcanoShape(foreground ? "#243139" : "#36474b", [[-10, y + height], [19, y + height * 0.45], [59, y],
      [113, y + 5], [162, y + 1], [214, y + 11], [260, y + height], [260, H + 32], [-10, H + 32]], x);
  });
  ctx.restore();
  flightTiles(distance, pace, span, (x, seed, worldX) => {
    const index = flightTerrainRoute(worldX, pace, seed);
    if (index < 2 || index === 3 && seed % 3 === 0 || index === 4 && seed % 3 !== 0) return;
    const scale = (foreground ? 0.91 : 0.66) + seed % 20 / 110;
    const floor = (foreground ? H + 31 : H - 31) - seed % (index === 2 ? 27 : 16);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(floor));
    ctx.scale(scale * SCENERY_PIXEL, scale * SCENERY_PIXEL);
    paintParkTree(ctx, 0, 0, 1, !foreground);
    ctx.restore();
  });
}

function volcanoVista(distance) {
  const seconds = distance / 130;
  const approach = smooth01((seconds - 49) / 11);
  const x = W * (0.89 - approach * 0.40) + Math.max(0, 49 - seconds) * 112;
  const y = 340 - approach * 92;
  const scale = 0.58 + approach * 1.34;
  return { x, y, scale, mouthY: y - 24 * scale, sniperX: x + 58 * scale, sniperY: y - 19 * scale - 12 };
}

function drawCrater(distance) {
  const { x, y, scale, sniperX, sniperY } = volcanoVista(distance);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  volcanoShape("#302938", [[-320, 204], [-186, 120], [-121, 57], [-64, -28], [-45, -35], [35, -35], [57, -23],
    [107, 57], [183, 135], [300, 204]]);
  volcanoShape("#503644", [[-261, 176], [-133, 87], [-77, 12], [-52, -26], [-26, -30], [-22, -9], [-55, 43],
    [-79, 56], [-128, 128], [-164, 146]]);
  volcanoShape("#784a49", [[-42, -31], [29, -31], [48, -22], [28, -10], [-31, -10], [-52, -20]]);
  volcanoShape("#331f2f", [[-34, -29], [29, -29], [40, -22], [25, -16], [-35, -16], [-44, -22]]);
  volcanoBlock("#f07759", -32, -19, 53, 5);
  volcanoBlock("#ffc379", -18, -19, 31, 3);
  volcanoShape("#ae4d49", [[-22, -16], [-3, -15], [-3, 6], [12, 28], [0, 45], [-5, 83], [-21, 100],
    [-16, 54], [-20, 38], [-11, 25], [-19, 11]]);
  volcanoShape("#ff9061", [[-12, -16], [-7, -15], [-10, 8], [5, 27], [-7, 45], [-12, 77], [-17, 81],
    [-12, 42], [-3, 26], [-15, 8]]);
  for (let i = 0; i < 13; i++) {
    const rise = (distance * 0.21 + i * 18) % 183;
    volcanoBlock(i % 3 ? "#875763" : "#bd7672", -12 - rise * 0.47, -38 - rise, 6 + rise * 0.18, 3 + rise * 0.04);
  }
  ctx.restore();
  volcanoBlock("#524757", sniperX - 20, sniperY + 9, 40, 4);
  volcanoBlock("#333443", sniperX - 17, sniperY - 8, 32, 17);
  volcanoBlock("#7e7276", sniperX - 19, sniperY - 12, 36, 4);
  volcanoBlock("#514958", sniperX - 14, sniperY - 6, 24, 13);
  volcanoBlock("#211f2a", sniperX - 12, sniperY - 4, 17, 7);
  volcanoBlock("#c08c69", sniperX - 10, sniperY, 8, 2);
  volcanoBlock("#514958", sniperX + 10, sniperY - 19, 3, 8);
}

function drawFlightLandscape(distance) {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  sky.addColorStop(0, flightSkyInk(distance, 0));
  sky.addColorStop(1, flightSkyInk(distance, 1));
  volcanoBlock(sky, 0, 0, W, H);
  for (let i = 0; i < 29; i++) {
    const x = ((i * 97 - distance * 0.008) % W + W) % W;
    volcanoBlock(i % 5 === 0 ? "#dfc1af" : "#877d9b", x, 47 + (i * 63 % 129), i % 5 ? 2 : 3, 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = ((i * 162 - distance * 0.045) % 1260 + 1260) % 1260 - 165;
    volcanoBlock("#817690", x, 121 + (i * 43 % 126), 29 + i % 4 * 19, 3);
    volcanoBlock("#62566f", x - 23, 126 + (i * 43 % 126), 87, 5);
  }
  for (const [layer, pace, span] of [[0, 0.24, 156], [1, 0.53, 128]]) {
    const ground = H * (layer ? 0.875 : 0.756);
    flightTiles(distance, pace, span, (x, s, worldX) => {
      const index = flightTerrainRoute(worldX, pace, s);
      const route = FLIGHT_ROUTES[index];
      const ink = layer ? route.near : route.far;
      volcanoBlock(ink, x, ground, span + 1, H - ground + 1);
      if (index <= 1) {
        const height = 45 + s * (layer ? 0.93 : 0.61);
        const width = index === 0 ? 50 + s % 56 : 80 + s % 24;
        volcanoBlock(ink, x, ground - height, width, height + 1);
        volcanoBlock(ink, x + width * 0.27, ground - height - (index ? 55 : 11), index ? 12 : width / 2, index ? 61 : 18);
        if (index === 1 && s % 3 < 2) {
          volcanoBlock("#7d666f", x + width * 0.27 - 12, ground - height - 71, 57, 6);
          volcanoBlock("#594951", x + width * 0.27 - 29, ground - height - 77, 42, 4);
        }
        for (let row = ground - height + 13; row < ground; row += 19) {
          for (let col = 9; col < width - 8; col += 16) {
            if ((row + col + s) % 5 < 3) volcanoBlock(route.lights, x + col, row, index ? 6 : 3, 3);
          }
        }
      } else {
        const height = index === 2 ? 31 + s * 0.21 : 47 + s * (layer ? 0.85 : 1.05);
        volcanoShape(ink, [[0, 1], [21, -height * 0.34], [48, -height * 0.49], [span * 0.46, -height],
          [span * 0.63, -height * 0.75], [span * 0.79, -height * 0.42], [span + 14, 0]], x, ground);
        if (index === 2 && layer && s % 3 === 0) volcanoBlock(route.lights, x + 36, ground - 7, 5, 3);
        if (index === 3 && !layer) volcanoShape("#a291a0", [[0, 0], [23, -height * 0.52], [49, -height * 0.27], [28, -height * 0.2]], x + span * 0.46 - 23, ground - height * 0.48);
      }
    });
  }
  drawDistrict(distance);
  if (distance > 42 * 130) drawCrater(distance);
  drawForestLimits(distance);
  drawForestLimits(distance, true);
}

const SPEEDER_INK = {
  d: "#394450", m: "#607482", l: "#b1c2b9", r: "#823c53", o: "#cd5c60", a: "#ffa077",
  g: "#5ba2a5", f: "#a6f0dc",
};
const SPEEDER_ROWS = [
  ".......###........",
  "......#dmf#.......",
  "...####ddg#.......",
  "..#rro#dr###......",
  "....##orr#dm##....",
  "..##moooor###l##..",
  ".#gdrrroammmmaaad#",
  "#fd#ddrdddmmomdm#.",
  "##.#g###dd###md#..",
  "...#fg#.....#fg#..",
  "....##.......##...",
];
let speederArt;

function drawSpeeder(enemy, elapsed) {
  const bob = reducedMotionQuery?.matches ? 0 : Math.round(Math.sin(elapsed * 8 + enemy.born) * 3);
  const x = Math.round(enemy.x);
  const y = Math.round(enemy.y + bob);
  const flip = enemy.side > 0;
  const thrust = flip ? 1 : -1;
  const sprite = speederArt ??= pixelSprite(SPEEDER_INK, { idle: SPEEDER_ROWS });
  volcanoBlock("#477d86", x + (flip ? 33 : -45), y + 6, 12, 8);
  volcanoBlock("#99e9d8", x + thrust * 43 - 2, y + 10, 4, 4);
  if (!reducedMotionQuery?.matches && Math.floor(elapsed * 24) % 2) {
    volcanoBlock("#62a4a4", x + thrust * 49 - 2, y + 10, 4, 4);
  }
  drawPixelSprite(sprite, "idle", x - sprite.w / 2, y - 24, flip);
  if (enemy.shotVy !== undefined) {
    const muzzleX = x - thrust * SPEEDER_NOSE;
    if (enemy.warning === "bomb") {
      for (let i = 0; i < 5; i++) volcanoBlock("#ffd387", x - thrust * i * 6, y + 21 + i * i * 3, 5, 4);
    } else {
      const heavy = enemy.warning === "charge";
      volcanoBlock(heavy ? "#ff9cf5" : "#ffe6a2", muzzleX - (heavy ? 7 : 4), enemy.y + (heavy ? -2 : 1), heavy ? 14 : 8, heavy ? 14 : 8);
      for (let i = 1; i < 5; i++) {
        volcanoBlock(heavy ? "#d58de7" : "#f2a76e", muzzleX - thrust * i * 16, enemy.y + 3 + enemy.shotVy * i * 0.051, 4, 4);
      }
    }
  }
}

function drawFlightCraft(scene, x, y, scale, crashed) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (crashed) ctx.rotate((scene.elapsed - scene.crash.at - CRATER_SHOT_TIME) * 0.54);
  const hitAge = scene.elapsed - scene.hitAt;
  if (hitAge < 0.55 && (reducedMotionQuery?.matches || Math.floor(hitAge * 14) % 2 === 0)) ctx.globalAlpha *= 0.78;
  ctx.scale(scale, scale);
  drawHelicopter(scene.elapsed * 1000, 23, 52, {
    aim: scene.aim, cooldown: scene.cooldown, integrity: crashed ? 0 : player.hp,
  });
  ctx.restore();
  if (player.hp <= 50 || crashed) {
    for (let i = 0; i < (player.hp <= 25 || crashed ? 8 : 5); i++) {
      const p = (scene.elapsed * 24 + i * 7) % 62;
      volcanoBlock(i % 3 || !crashed && player.hp > 25 ? "#71616b" : "#f78958", x - 24 - p * 1.7, y - 18 - p * 0.36, 4 + p * 0.18, 4 + p * 0.1);
    }
  }
}

function drawFlightLaunch(scene) {
  const { viewX, roofY } = scene.launch;
  const rise = smooth01(scene.elapsed / 1.55);
  const pan = roofY + rise * (H + 118 - GROUND - roofY);
  ctx.save();
  ctx.translate(-viewX, pan);
  for (const deck of ROOF_STAGE.platforms) {
    if (deck.x + deck.w > viewX && deck.x < viewX + W) drawRoofDeck(deck, viewX, viewX + W);
  }
  volcanoBlock("#444651", ROOF_EXIT - 250, GROUND + 4, 490, 34);
  for (let x = ROOF_EXIT - 241; x < ROOF_EXIT + 224; x += 29) volcanoBlock("#f3ce78", x, GROUND + 7, 16, 4);
  ctx.restore();
}

function craterCamera(crash, age) {
  const vista = volcanoVista(crash.at * 130);
  const down = smooth01((age - 1.65) / (CRATER_ENTRY_TIME - 1.65));
  return {
    vista, down, zoom: 1 + down * 2.9,
    x: vista.x + (W * 0.5 - vista.x) * down,
    y: vista.mouthY + (H * 0.32 - vista.mouthY) * down,
  };
}

function drawCraterEntry(camera, time) {
  const { x, y, down, vista, zoom } = camera;
  if (!down) return;
  const half = 44 * vista.scale * zoom + down * W * 0.31;
  const left = x - half;
  const right = x + half;
  const top = y - 13 - (y + 90) * down;
  const bottom = y + 13 + (H - y + 124) * down;
  const step = (value) => Math.round(value / 4) * 4;
  const bevel = 16 + down * 33;
  const opening = [
    [left, y - 8], [left + bevel * 0.41, top + (y - top) * 0.57], [left + bevel, top + 11],
    [x - half * 0.62, top], [x - half * 0.26, top + 14 * down], [x - half * 0.07, top + 5],
    [x + half * 0.38, top + 7], [right - bevel, top + 12], [right - bevel * 0.34, top + (y - top) * 0.56],
    [right, y - 5], [right - bevel * 0.27, y + (bottom - y) * 0.62], [right - bevel, bottom - 7],
    [x + half * 0.52, bottom - 15 * down], [x + half * 0.28, bottom + 7], [x - half * 0.41, bottom],
    [x - half * 0.64, bottom - 18 * down], [left + bevel, bottom - 11], [left + bevel * 0.36, y + (bottom - y) * 0.48],
  ];
  ctx.save();
  ctx.beginPath();
  for (const [i, [px, py]] of opening.entries()) ctx[i ? "lineTo" : "moveTo"](step(px), step(py));
  ctx.closePath();
  ctx.clip();
  drawMagmaWalls(0, time);
  ctx.restore();
  for (const [width, ink] of [[24, "#342b39"], [13, "#4e3540"], [4, "#70464a"]]) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  for (let i = 0; i < opening.length; i++) {
    const [ax, ay] = opening[i];
    const [bx, by] = opening[(i + 1) % opening.length];
    const chips = Math.floor(Math.hypot(ax - bx, ay - by) / 22);
    for (let j = 1; j <= chips; j++) {
      const p = j / (chips + 1);
      volcanoBlock(i % 3 ? "#80524e" : "#493241", step(ax + (bx - ax) * p - 5), step(ay + (by - ay) * p + 3),
        4 + j % 3 * 4, 4);
    }
  }
}

function drawFlight(scene) {
  const index = flightRoute(scene.elapsed);
  const route = FLIGHT_ROUTES[index];
  const distance = (scene.crash?.at ?? scene.elapsed) * 130;
  const launch = scene.launch ? smooth01(scene.elapsed / 1.55) : 1;
  const age = scene.crash ? scene.elapsed - scene.crash.at : 0;
  const camera = scene.crash ? craterCamera(scene.crash, age) : null;
  ctx.save();
  if (camera) {
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.vista.x, -camera.vista.mouthY);
  }
  drawFlightLandscape(distance);
  if (scene.launch) drawFlightLaunch(scene);
  const next = SPEEDER_WAVES[scene.nextWave];
  if (next && next[0] - scene.elapsed < 0.85) {
    const x = next[1] < 0 ? 30 : W - 30;
    const y = H * next[2];
    volcanoShape("#ffd287", [[0, 0], [-9, 7], [0, 14]], x, y - 7, next[1]);
    volcanoBlock("#fff0be", x - 1, y - 2, 3, 4);
  }
  for (const enemy of scene.enemies) drawSpeeder(enemy, scene.elapsed);
  const x = Math.round(scene.x);
  const y = Math.round(scene.y);
  const crashed = scene.crash?.struck;
  if (!scene.crash) {
    drawFlightCraft(scene, x, y, 1 - 0.4 * launch, false);
  } else {
    if (camera.down < 0.99) drawFlightCraft(scene, x, y, 0.60, crashed);
    if (!crashed) {
      const { sniperX, sniperY } = camera.vista;
      volcanoBlock("#121923", sniperX - 10, sniperY - 5, 8, 8);
      volcanoBlock("#ff8b67", sniperX - 12, sniperY - 3, 5, 2);
      ctx.strokeStyle = "rgba(255,157,122,.73)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sniperX - 12, sniperY);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (age < CRATER_SHOT_TIME + 0.15) {
      const { sniperX, sniperY } = camera.vista;
      volcanoBlock("#ffb776", sniperX - 16, sniperY - 3, 11, 6);
    }
  }
  ctx.restore();
  if (camera && crashed) {
    drawCraterEntry(camera, scene.elapsed);
    const chute = craterParachute(scene.crash, age);
    const open = smooth01((age - CRATER_SHOT_TIME - 0.27) / 0.71);
    drawParachute(chute.x, chute.y, scene.elapsed, open, 0, 1);
  }
  const labelAge = scene.elapsed - route.at;
  if (labelAge < 3.2 && !scene.crash) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (3.2 - labelAge) / 0.6);
    volcanoText(route.name.toUpperCase(), W / 2, 85, 17);
    ctx.restore();
  }
}

function volcanoText(text, x, y, size, ink = "#ffe4ac") {
  ctx.textAlign = "center";
  ctx.font = `bold ${size}px monospace`;
  ctx.fillStyle = "#1a1424";
  ctx.fillText(text, x, y + 2);
  ctx.fillStyle = ink;
  ctx.fillText(text, x, y);
}

function drawLavaFall(center, width, depth, time, bright = false) {
  const stride = 20;
  const track = depth * 0.21;
  const flow = time * 107;
  const inks = bright ? ["#a13e4e", "#d15048", "#fa754f", "#ffad57", "#ffe394"]
    : ["#743046", "#a6444e", "#cb5750", "#ed8159", "#ffc470"];
  for (let row = Math.floor(track / stride) - 1; row <= Math.floor((track + H) / stride) + 1; row++) {
    const y = row * stride - track;
    const twist = 13 * Math.sin(row * 0.17) + 6 * Math.sin(row * 0.7);
    const x = center - width / 2 + twist;
    volcanoBlock(inks[0], x - 10, y, width + 20, stride);
    volcanoBlock(inks[1], x, y, width, stride);
    volcanoBlock(inks[2], x + width * 0.15, y, width * 0.65, stride);
    volcanoBlock(inks[3], x + width * 0.24, y, width * 0.35, stride);
    for (let i = 0; i < 4; i++) {
      const thread = (row * 47 + i * 19) % 83 / 83;
      const moving = ((row * stride - flow + i * 31) % 103 + 103) % 103;
      if (moving < 58) volcanoBlock(inks[4 - i % 2], x + width * (0.18 + 0.62 * thread), y, 3 + i % 2 * 4, stride - i * 3);
    }
  }
}

function drawMagmaWalls(depth, time = 0) {
  volcanoBlock("#282232", 0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const x = 130 + (i * 73 % 705);
    const y = ((i * 97 - depth * 0.31) % 540 + 540) % 540;
    volcanoBlock("#422c3a", x, y, 23 + i * 3, 10);
    volcanoBlock("#352936", x + 7, y + 10, 52 + i * 3, 12);
  }
  drawLavaFall(W * 0.33, 75, depth, time);
  drawLavaFall(W * 0.66, 116, depth + 94, time * 0.84, true);
  drawLavaFall(W * 0.87, 30, depth + 188, time * 0.7);
  const row = Math.floor(depth / 52);
  const track = depth % 52;
  for (let i = -1; i < H / 52 + 1; i++) {
    const y = i * 52 - track;
    const seed = (((row + i) * 79 + 1130) % 91 + 91) % 91;
    const inset = 122 + seed % 42;
    const edge = W - inset;
    volcanoBlock("#4c3746", 0, y, inset, 52);
    volcanoBlock("#4c3746", edge, y, inset, 52);
    volcanoBlock("#6b3b44", 0, y + 3, inset, 4);
    volcanoBlock("#6b3b44", edge, y + 3, inset, 4);
    volcanoBlock("#51333e", 25 + seed, y + 12, 61, 31);
    volcanoBlock("#51333e", edge + 14 + seed * 0.4, y + 12, 57, 31);
    volcanoBlock("#af5149", inset - 8, y + 7, 4, 25);
    volcanoBlock("#92534e", edge + 3, y + 18, 5, 27);
    for (let chip = 0; chip < 5; chip++) {
      const x = (seed * 11 + chip * 29) % (inset - 15);
      volcanoBlock(chip % 2 ? "#66434b" : "#583749", x, y + 8 + chip * 8, 12 + chip, 3);
      volcanoBlock("#68424a", W - x - 18, y + 13 + chip * 7, 13, 3);
    }
    if (i % 3 === 0) {
      volcanoBlock("#6a4048", W * 0.37 + seed, y + 31, 22, 4);
      volcanoBlock("#a6534c", W * 0.61 + seed, y + 15, 5, 3);
    }
  }
}

function drawLaserSectors(scene) {
  for (const [index, [start, end]] of LASER_SECTORS.entries()) {
    const top = scene.y + start - scene.depth;
    const bottom = scene.y + end - scene.depth;
    if (bottom < 0 || top > H) continue;
    const y = Math.max(0, top);
    const length = Math.min(H, bottom) - y;
    for (const x of [W * 0.18, W * 0.82]) {
      volcanoBlock("#292939", x - 11, y, 22, length);
      volcanoBlock("#524c65", x - 6, y, 12, length);
      volcanoBlock(index ? "#9a7cb0" : "#b37073", x - 2, y, 4, length);
      for (let joint = top + 32; joint < bottom; joint += 51) {
        if (joint >= 0 && joint < H) volcanoBlock("#6d6277", x - 11, joint, 22, 4);
      }
      if (top >= 0) {
        volcanoBlock("#737084", x - 18, top, 36, 24);
        volcanoBlock("#302c3b", x - 15, top + 3, 30, 18);
        volcanoText(["I", "II", "III"][index], x, top + 17, 13);
      }
    }
  }
}

function drawDescent(scene) {
  const visualTime = (scene.visualOffset ?? 0) + scene.elapsed;
  drawMagmaWalls(scene.depth, visualTime);
  if (scene.landing) {
    const progress = descentLanding(scene);
    ctx.save();
    ctx.translate(0, Math.round((1 - progress) * H));
    drawVolcanoRoom(false, 0, visualTime);
    drawHound(scene.landing.boss, scene.landing.boss.startedAt);
    ctx.restore();
    drawParachute(scene.x, scene.y, visualTime, 1 - smooth01((progress - 0.46) / 0.46), 0, progress > 0.94 ? 1 : scene.aim,
      0.62 + 0.38 * progress, progress < 0.99 ? "air" : "idle");
    return;
  }
  drawLaserSectors(scene);
  for (const hazard of scene.hazards) {
    const distance = hazard.z - scene.depth;
    const { x } = hazard;
    const y = scene.y + distance;
    if (y < -28 || y > H + 32) continue;
    if (hazard.kind === "ledge") {
      const w = hazard.gap * W;
      volcanoShape("#683e4b", [[-w / 2, -12], [-w * 0.12, -18], [w / 2, -11],
        [w / 2, 4], [w * 0.13, 19], [-w / 2, 15]], x, y);
      volcanoBlock("#cd775d", x - w / 2 + 5, y - 12, w - 10, 3);
      for (let i = 0; i < 9; i++) volcanoBlock("#875051", x - w / 2 + 6 + i * (w - 12) / 9, y - 7 + i % 5 * 4, 11, 3);
    } else if (hazard.kind === "gun") {
      const open = hazard.shotAt !== -1 && scene.elapsed < hazard.shotAt + 0.42;
      const locked = !hazard.fired && scene.elapsed >= hazard.shotAt - SNIPER_LOCK;
      const left = hazard.x < W / 2;
      volcanoBlock("#81707b", x - 46, y - 23, 92, 48);
      volcanoBlock("#1b202e", x - 40, y - 17, 80, 36);
      volcanoBlock("#48566a", x - 43, y + 13, 86, 8);
      if (open) {
        volcanoBlock("#273146", x - 22, y - 13, 25, 26);
        volcanoBlock("#97c7be", x + (left ? -1 : -21), y - 9, 8, 3);
        volcanoBlock("#ab9987", x + (left ? -10 : -37), y - 2, 45, 5);
        volcanoBlock(hazard.fired ? "#ffd491" : locked ? "#ff725d" : "#f1a08a", sniperMuzzle(hazard) - 4, y - 3, 8, 6);
        if (!hazard.fired) {
          ctx.beginPath();
          ctx.strokeStyle = locked ? "#ff7866" : "rgba(255,209,146,.63)";
          ctx.lineWidth = locked ? 2 : 1;
          ctx.moveTo(sniperMuzzle(hazard), y - 1);
          ctx.lineTo(hazard.aimX, scene.y);
          ctx.stroke();
          volcanoBlock(locked ? "#ff7866" : "#ffd6a2", hazard.aimX - 10, scene.y - 1, 21, 2);
        }
      } else {
        for (let i = 0; i < 5; i++) volcanoBlock("#4e5161", x - 35, y - 13 + i * 6, 70, 3);
      }
    } else {
      const [left, right] = descentGap(hazard, distance);
      const active = distance <= 12 && distance >= -23;
      if (!active && (distance < 12 || distance > 243)) continue;
      const sweep = hazard.kind === "sweep";
      for (const [from, to] of [[W * 0.18, left], [right, W * 0.82]]) {
        if (to <= from) continue;
        if (active) {
          volcanoBlock(sweep ? "#6561b6" : "#ae374e", from, y - 7, to - from, 14);
          volcanoBlock(sweep ? "#d7d4ff" : "#ffe1bf", from, y - 2, to - from, 4);
        } else {
          for (let px = from; px < to; px += 17) {
            volcanoBlock(sweep ? "#b3a5ef" : "#f6a58c", px, y - 1, Math.min(7, to - px), 2);
          }
        }
      }
      for (const edge of [W * 0.18, W * 0.82]) {
        volcanoBlock("#313447", edge - 10, y - 13, 20, 26);
        volcanoBlock(sweep ? "#b3a5ef" : "#ffad94", edge - 4, y - 6, 8, 12);
      }
    }
  }
  drawParachute(scene.x, scene.y, visualTime, scene.entered ? 1 : smooth01(scene.elapsed / 0.62),
    scene.vx, scene.aim, 0.62, "air", scene.elapsed - scene.hitAt < 0.18);
}

function drawParachute(x, y, elapsed, open, vx, aim, scale = 0.62, pose = "air", hurt = false) {
  const sway = reducedMotionQuery?.matches ? 0 : Math.round(Math.sin(elapsed * 4) * open * 3);
  const canopy = x - Math.round(vx * 0.09);
  const attach = y - 55 + sway;
  ctx.save();
  if (hurt) ctx.globalAlpha = 0.66;
  ctx.save();
  ctx.globalAlpha *= open;
  for (const offset of [-47, -20, 20, 47]) {
    ctx.beginPath();
    ctx.strokeStyle = "#ddc9aa";
    ctx.lineWidth = 2;
    ctx.moveTo(canopy + offset * open, attach - 19 * open);
    ctx.lineTo(x + offset * 0.18, y - 6);
    ctx.stroke();
  }
  volcanoShape("#22212e", [[-54, 2], [-54, -13], [-44, -25], [-28, -34], [27, -34], [44, -25],
    [54, -13], [54, 2], [33, 2], [21, -2], [-20, -2], [-33, 2]], canopy, attach - 15, open);
  volcanoShape("#cb625c", [[-50, 0], [-50, -12], [-41, -21], [-25, -29], [25, -29],
    [41, -21], [50, -12], [50, 0], [31, 0], [19, -4], [-19, -4], [-31, 0]], canopy, attach - 15, open);
  volcanoBlock("#ffb17a", canopy - 17 * open, attach - 43 * open, 34 * open, 23 * open);
  ctx.restore();
  ctx.translate(Math.round(x), Math.round(y + sway));
  ctx.scale(scale, scale);
  const w = BEAVER_STANDING.w;
  const h = BEAVER_STANDING.h;
  drawBeaver({ x: -w / 2, y: -h / 2, w, h, facing: aim }, pose, true);
  ctx.restore();
}

function drawVolcanoRoom(base = false, open = 0, elapsed = 0) {
  drawMagmaWalls(0, elapsed);
  volcanoBlock(base ? "#322735" : "rgba(37,27,42,.62)", 132, 0, W - 264, DIRECTOR_FLOOR);
  if (!base) {
    drawLavaFall(W * 0.36, 104, 0, elapsed, true);
    drawLavaFall(W * 0.72, 39, 37, elapsed);
    volcanoBlock("#683640", 259, DIRECTOR_FLOOR - 23, 181, 23);
    volcanoBlock("#dd6650", 276, DIRECTOR_FLOOR - 21, 148, 6);
    volcanoBlock("#ffbe6c", 318, DIRECTOR_FLOOR - 20, 71, 3);
  }
  for (let x = 160; x < W - 140; x += 74) {
    volcanoBlock("#40303e", x, 0, 2, DIRECTOR_FLOOR);
    volcanoBlock("#684451", x, 91, 6, 116);
    if (x % 3 === 1) volcanoBlock(base ? "#8de1d6" : "#f59465", x + 10, 125, 3, 20);
  }
  volcanoBlock("#171823", 0, DIRECTOR_FLOOR, W, H - DIRECTOR_FLOOR);
  volcanoBlock("#76606c", 0, DIRECTOR_FLOOR, W, 4);
  volcanoBlock("#942f43", 0, H - 19, W, 19);
  for (let i = -1; i < 12; i++) volcanoBlock("#e47259", i * 97 + (elapsed * 27 % 97), H - 15, 68, 4);
  drawVolcanoDoor(W - 95, base ? 112 : 96, open);
  if (base) {
    drawVolcanoDoor(114, 94, 1);
    volcanoBlock("#171e29", 325, 128, 335, 94);
    volcanoBlock("#63878a", 329, 132, 327, 6);
    for (let i = 0; i < 5; i++) {
      volcanoBlock(i % 2 ? "#b77767" : "#75b5a9", 354 + i * 60, 161, 41, 5);
      volcanoBlock("#3a545b", 354 + i * 60, 177, 41, 22);
    }
  }
}

function drawVolcanoDoor(x, width, open) {
  const top = DIRECTOR_FLOOR - 143;
  volcanoBlock("#836d77", x - width / 2, top, width, 143);
  volcanoBlock("#141724", x - width / 2 + 7, top + 8, width - 14, 135);
  const shutter = Math.round(134 * (1 - open));
  volcanoBlock("#4c495c", x - width / 2 + 9, top + 9, width - 18, shutter);
  for (let y = top + 22; y < top + 9 + shutter - 3; y += 14) volcanoBlock("#797081", x - width / 2 + 12, y, width - 24, 2);
  volcanoBlock(open > 0.7 ? "#8fe2bb" : "#ff997b", x - 12, top - 8, 24, 4);
}

function drawExpedition() {
  const scene = state.expedition;
  if (scene.kind === "base") {
    const progress = scene.boarding ? smooth01((scene.elapsed - scene.boarding.start) / 0.86) : 0;
    drawVolcanoRoom(true, progress, scene.elapsed);
    volcanoText("ВНУТРЕННЯЯ БАЗА", W / 2, 113, 19, "#a9e3d5");
    ctx.save();
    ctx.globalAlpha = 1 - smooth01((progress - 0.7) / 0.3);
    const { w, h } = BEAVER_STANDING;
    drawBeaver({ x: scene.x - w / 2, y: DIRECTOR_FLOOR - h, w, h,
      facing: scene.vx < -5 ? -1 : 1 }, Math.abs(scene.vx) < 10 ? "idle" : Math.floor(scene.elapsed * 8) % 2 ? "stepA" : "stepB", true);
    ctx.restore();
    return;
  }
  if (scene.kind === "flight") drawFlight(scene);
  else drawDescent(scene);
  for (const { x, y, power, repair, age } of scene.explosions) {
    const radius = (17 + age * 103) * power;
    ctx.save();
    ctx.globalAlpha = (1 - age / 0.6) * 0.82;
    volcanoShape(repair ? "#91e1b5" : "#ff704e", [[-radius, 0], [-radius * 0.47, -radius * 0.42],
      [-3, -radius], [radius * 0.42, -radius * 0.44], [radius, 0], [radius * 0.42, radius * 0.42], [0, radius],
      [-radius * 0.39, radius * 0.42]], x, y);
    volcanoBlock("#fff7c0", x - radius * 0.32, y - radius * 0.24, radius * 0.64, radius * 0.48);
    ctx.restore();
  }
  for (const { x, y } of scene.repairs) {
    volcanoBlock("rgba(159,247,209,.30)", x - 18, y - 14, 36, 30);
    volcanoBlock("#203c41", x - 12, y - 8, 24, 17);
    volcanoBlock("#5ac0a6", x - 11, y - 8, 22, 4);
    volcanoBlock("#dbf4ba", x - 9, y - 2, 17, 3);
    volcanoBlock("#dbf4ba", x - 2, y - 5, 3, 11);
  }
  for (const shot of scene.bullets) {
    if (shot.kind === "bomb") {
      volcanoBlock("#1c182a", shot.x - 9, shot.y - 7, 18, 14);
      volcanoBlock("#ffad6e", shot.x - 2, shot.y - 6, 5, 12);
      if (shot.age > 0.61) {
        ctx.beginPath();
        ctx.arc(shot.x, shot.y, BOMB_BLAST, 0, 2 * Math.PI);
        ctx.strokeStyle = "rgba(255,194,111,.54)";
        ctx.stroke();
      }
      continue;
    }
    const heavy = shot.kind === "charge";
    const sniper = shot.kind === "sniper";
    volcanoBlock(heavy ? "#5d3d8b" : "rgba(15,21,32,.64)", shot.x - 13, shot.y - (heavy ? 8 : 5), 26, heavy ? 16 : 10);
    volcanoBlock(shot.friendly ? "#b2ffda" : heavy ? "#ffbfff" : sniper ? "#fff2af" : "#ffb18e",
      shot.x - 9, shot.y - (heavy ? 4 : 2), 18, heavy ? 8 : 4);
  }
  for (const spark of scene.sparks) volcanoBlock(spark.color, spark.x, spark.y, 4, 4);
  if (state.knockout?.loser === "player") drawSceneFade(state.knockout.elapsed / 850 * 0.72);
}

const HOUND_INK = {
  s: "#38282f", d: "#533539", b: "#765047", m: "#9b684e", l: "#c0875c", p: "#e5aa73",
  r: "#733d42", v: "#9e5151", n: "#292530", k: "#454752", j: "#637481", h: "#a2b3ad",
  t: "#f7e3b6", w: "#fff3cb",
};
const HOUND_FACE_ROWS = [
  "....................##............",
  "...................#pl#...........",
  "..................#lrm#....##.....",
  ".................#lmrr#...#ll#....",
  "................#lmvrm#..#lrm#....",
  "...............#llmbmm#.#lmrm#....",
  ".............##lmmmmmb##lmbmb#....",
  "...........##llmmlmmmmblmmbdd#....",
  ".........##llpmlmmmmmmmbmbddd#....",
  "........#mlpmlmmmllmmmbmmbdd#.....",
  "......##lmlmmpllmmbmmmbbmbdd##....",
  ".....#llmmmmllm##dd#mbmbbddbmd#...",
  "...##lmmmmmmm##eee##mbbdddbmbd#...",
  "..#nhnmmllml#eweex#mmmbddmmbdd#...",
  ".#njkkbmmmmmb#nn##mbmbmbbbddbd#...",
  "#knnn#bbmmbmbmmddmmmmmbbddbdbd#...",
  "#nnn#mbmbbbbmmbmmmmmmbbdbbddbd#...",
  ".##nvmmmmmbmmmbmmllmmmbbddddbd#...",
  "..#rnmmbmmbbbmmbmbmmmbdddbddbd#...",
  "...##t####tt######nmmmbdbdbbdd#...",
  "....#tnnnntnnntnnnmbbbdddbbbd#....",
  "....##mbdttdttdmbmbmmbddbddbd#....",
  ".....##mmllmblmbmmbmmbddbbdd#.....",
  "......#mmmmmbmbmbmbmbddbdddd#.....",
  ".......#####bmmbbmbdbddbddb#......",
  "...........#mmbbdbdmbdddddb#......",
  "............#bbdbdbdddsddd#.......",
  "............#bdbdbddddsddd#.......",
  "............#jjjjkkkkknkk#........",
  "............#hjheejjjjknk#........",
  "............#kjjeejkkkkkk#........",
  ".............############.........",
];
const HOUND_BARK_ROWS = [
  "...##t####tt######nmmmbdbdbbdd#...",
  "....#tnnsstntnnnnnmbbbdddbbbd#....",
  ".....#nssnnnnnrrrn#mbddbddbd#.....",
  ".....#nrrnnnrrvvrn#mmddbbddd#.....",
  "......#tvvvvvrvvnnmbdbddbdd#......",
  "......##mbtbbnnnbmbmbddbdd#.......",
  ".......##mmbblmbmmbmbddddb#.......",
  ".........####bbmbdbdddsddd#.......",
  "............#bmbdbddddsddd#.......",
];
let houndArt;

function houndBodyRows(shapes) {
  const rows = Array.from({ length: 40 }, () => Array(96).fill("."));
  for (const [ink, outline] of shapes) {
    for (let y = 0; y < rows.length; y++) {
      const scanY = y + 0.5;
      const edges = [];
      outline.forEach(([x, py], i) => {
        const [otherX, otherY] = outline[(i + 1) % outline.length];
        if ((py > scanY) !== (otherY > scanY)) edges.push(x + (scanY - py) * (otherX - x) / (otherY - py));
      });
      edges.sort((a, b) => a - b);
      for (let i = 0; i < edges.length; i += 2) {
        rows[y].fill(ink, Math.max(0, Math.ceil(edges[i] - 0.5)), Math.min(96, Math.ceil(edges[i + 1] - 0.5)));
      }
    }
  }
  return rows.map((row) => row.join(""));
}

function makeHoundArt() {
  const body = houndBodyRows([
    ["#", [[30, 18], [77, 17], [82, 24], [77, 31], [79, 33], [91, 33], [93, 38], [71, 38],
      [69, 33], [65, 26], [43, 26], [38, 31], [39, 35], [44, 35], [45, 39], [25, 39], [26, 34], [30, 29]]],
    ["s", [[32, 20], [78, 19], [80, 23], [75, 30], [77, 34], [90, 34], [91, 37], [73, 37],
      [71, 32], [68, 24], [42, 24], [36, 30], [37, 36], [43, 36], [43, 38], [27, 38], [28, 35], [32, 29]]],
    ["#", [[4, 40], [4, 37], [8, 34], [14, 34], [15, 27], [12, 20], [13, 15], [20, 10], [34, 7],
      [49, 3], [59, 4], [69, 7], [79, 6], [84, 9], [88, 12], [92, 10], [95, 5], [96, 10], [94, 16],
      [88, 20], [82, 20], [81, 26], [76, 32], [77, 34], [84, 36], [85, 40], [64, 40], [63, 36], [68, 32],
      [65, 27], [63, 22], [56, 23], [44, 28], [35, 29], [29, 27], [27, 34], [31, 37], [30, 40]]],
    ["s", [[6, 39], [7, 37], [10, 35], [16, 35], [17, 27], [14, 19], [15, 16], [22, 11], [36, 8],
      [50, 4], [59, 5], [69, 8], [79, 7], [83, 10], [88, 14], [93, 11], [95, 8], [95, 12], [92, 16],
      [87, 19], [80, 18], [79, 25], [74, 32], [75, 35], [83, 37], [83, 39], [66, 39], [65, 37], [70, 32],
      [67, 27], [65, 21], [56, 21], [43, 26], [35, 27], [28, 25], [25, 35], [28, 37], [28, 39]]],
    ["d", [[16, 18], [23, 12], [38, 8], [52, 5], [60, 6], [69, 9], [78, 8], [82, 12], [79, 20],
      [77, 23], [71, 28], [67, 23], [65, 19], [58, 18], [47, 21], [43, 25], [35, 27], [29, 23], [21, 24]]],
    ["b", [[21, 15], [29, 10], [44, 8], [53, 6], [62, 8], [68, 11], [62, 13], [55, 10], [46, 13],
      [39, 13], [35, 16], [30, 17], [29, 20], [22, 22], [19, 20]]],
    ["m", [[23, 14], [30, 11], [44, 9], [53, 7], [60, 8], [54, 9], [44, 11], [38, 12], [32, 12], [27, 15]]],
    ["b", [[32, 20], [38, 16], [45, 15], [51, 13], [57, 14], [50, 16], [44, 17], [42, 19], [36, 21]]],
    ["b", [[33, 24], [38, 22], [45, 21], [49, 19], [53, 19], [46, 23], [41, 24], [37, 26]]],
    ["d", [[9, 38], [12, 36], [17, 36], [19, 28], [17, 23], [23, 19], [28, 19], [30, 22], [26, 26], [24, 34],
      [26, 37], [25, 39], [11, 39]]],
    ["b", [[21, 23], [25, 21], [28, 21], [26, 24], [24, 26], [22, 32], [20, 35], [19, 34], [20, 27]]],
    ["m", [[22, 24], [25, 22], [27, 22], [24, 25], [22, 29], [21, 29]]],
    ["k", [[17, 33], [23, 32], [25, 33], [24, 35], [17, 36]]],
    ["j", [[18, 33], [21, 33], [24, 32], [24, 34], [18, 35]]],
    ["b", [[66, 16], [69, 11], [74, 9], [79, 9], [81, 13], [79, 19], [75, 22], [73, 26], [70, 26],
      [68, 23], [71, 21], [73, 18], [69, 19]]],
    ["m", [[68, 15], [72, 11], [76, 10], [79, 11], [77, 14], [74, 16], [70, 17]]],
    ["b", [[69, 30], [73, 26], [76, 25], [75, 29], [73, 33], [74, 35], [69, 36], [67, 37]]],
    ["k", [[69, 33], [74, 31], [75, 34], [70, 36], [67, 36]]],
    ["j", [[70, 33], [74, 32], [74, 34], [68, 35]]],
    ["l", [[8, 37], [12, 36], [13, 37], [12, 39], [8, 39]]],
    ["l", [[15, 37], [19, 37], [19, 39], [15, 39]]],
    ["l", [[67, 37], [71, 36], [72, 37], [71, 39], [67, 39]]],
    ["l", [[74, 37], [77, 37], [78, 39], [73, 39]]],
  ]);
  const fallen = houndBodyRows([
    ["#", [[0, 40], [0, 37], [7, 30], [16, 25], [25, 20], [51, 21], [72, 23], [84, 26], [88, 33],
      [95, 34], [96, 38], [93, 40]]],
    ["s", [[2, 39], [3, 37], [11, 30], [25, 22], [49, 22], [71, 24], [83, 28], [87, 35], [93, 35],
      [94, 38], [91, 39]]],
    ["d", [[10, 36], [12, 31], [28, 23], [52, 23], [69, 25], [81, 29], [83, 34], [72, 33], [63, 37], [20, 38]]],
    ["b", [[17, 33], [26, 26], [31, 24], [51, 24], [67, 26], [74, 28], [68, 31], [56, 30], [44, 34], [32, 31]]],
    ["m", [[32, 26], [48, 25], [61, 26], [57, 28], [44, 28], [37, 29]]],
    ["k", [[5, 36], [13, 34], [18, 35], [15, 38], [5, 39]]],
    ["k", [[69, 36], [77, 34], [87, 36], [86, 39], [69, 39]]],
    ["l", [[3, 38], [9, 37], [9, 39], [3, 39]]],
    ["l", [[67, 37], [72, 37], [71, 39], [66, 39]]],
  ]);
  const neck = [
    "#bbmmmbbbds#", "#bmmbmbbdds#", "#bmbmbbdbds#", "#bmbbdbbdds#", "#mbbdbbdbds#",
    "#bbdbbddbds#", "#bdbbddbdds#", "#bbddbdddds#", ".#bdbddds#.", "..##ds##...",
  ];
  return {
    torso: pixelSprite(HOUND_INK, { body, fallen }),
    neck: pixelSprite(HOUND_INK, { idle: neck }),
    faces: HOUND_HEADS.map(({ ink, dark }) => pixelSprite({ ...HOUND_INK, e: ink, x: dark }, {
      idle: HOUND_FACE_ROWS, bark: withPixelRows(HOUND_FACE_ROWS, 19, HOUND_BARK_ROWS),
    })),
  };
}

function drawHoundHead(head, sprite, x, y, alert, hurt, damage, defeated) {
  const left = Math.round(x - 64);
  const top = Math.round(y - 60);
  drawPixelSprite(sprite, alert ? "bark" : "idle", left, top, false,
    hurt ? HOUND_INK.m : alert ? head.ink : undefined);
  if (damage > 0.5) {
    volcanoBlock("#7e3c48", left + 91, top + 64, 12, 4);
    volcanoBlock("#9e5151", left + 95, top + 68, 8, 4);
  }
  if (damage > 0.74) {
    volcanoBlock("#9e5151", left + 31, top + 84, 12, 4);
    volcanoBlock("#62323b", left + 35, top + 88, 8, 4);
  }
  if (defeated) volcanoBlock(HOUND_INK.n, left + 52, top + 49, 24, 8);
}

function drawHoundKey(x, y) {
  const touch = mobileLandscapeQuery?.matches;
  const label = touch ? "В такт" : "J";
  const width = touch ? 48 : 22;
  const height = 19;
  volcanoBlock("#25212c", x - width / 2 - 2, y - height / 2 - 2, width + 4, height + 4);
  volcanoBlock("#f4ecd5", x - width / 2, y - height / 2, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#282130";
  ctx.font = `bold ${touch ? 12 : 16}px monospace`;
  ctx.fillText(label, x, y + 5);
}

function drawHound(boss, now) {
  const { torso, neck, faces } = houndArt ??= makeHoundArt();
  const fall = state.knockout?.loser === "boss" ? state.knockout.elapsed : boss.exit ? 2360 : 0;
  const down = smooth01((fall - 100) / 580);
  const damage = 1 - boss.hp / boss.maxHp;
  const beat = danceBeat(boss, now);
  const lift = reducedMotionQuery?.matches ? 0 : Math.round(beat.pulse * 5);
  const timing = houndTiming(boss, now);
  const cue = timing.step >= 0 && !boss.defeated && boss.score.chart.find((note) => {
    const step = (timing.step % boss.score.steps);
    return step >= note.callStep && step < note.callStep + 1.25;
  });
  const nextNotes = boss.notes.filter((note) => !note.missed && !note.hit &&
    note.hitAt - now < HOUND_RING_LEAD && note.hitAt >= now - note.window);
  const positions = HOUND_HEADS.map((head, i) => ({
    x: head.x + down * (i - 1) * 36,
    y: head.y - lift + down * (DIRECTOR_FLOOR - head.y - 48) - (cue?.head === i ? 7 : 0),
  }));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, DIRECTOR_FLOOR + 1);
  ctx.clip();
  drawPixelSprite(torso, down > 0.48 ? "fallen" : "body", 416, DIRECTOR_FLOOR - torso.h, false);
  for (const i of [2, 1, 0]) {
    const { x, y } = positions[i];
    const hot = !boss.defeated && now - (boss.lastHitAt ?? -Infinity) < 170 && boss.hitHead === i;
    const headX = x + (hot ? 8 : 0);
    const collarX = Math.round(headX - 18);
    drawPixelSprite(neck, "idle", collarX, y + 54, false);
    drawHoundHead(HOUND_HEADS[i], faces[i], headX, y, cue?.head === i, hot, damage, down > 0.7);
  }
  ctx.restore();
  if (boss.defeated) return;
  if (cue) {
    const { x, y } = positions[cue.head];
    volcanoBlock(HOUND_HEADS[cue.head].ink, x - 92, y + 3, 13, 4);
    volcanoBlock(HOUND_HEADS[cue.head].ink, x - 98, y + 16, 12, 4);
    volcanoBlock(HOUND_HEADS[cue.head].ink, x - 87, y + 27, 8, 3);
  }
  // Show the next answer for each head so a double tap cannot stack two rings in the same spot.
  for (const [i, { x, y }] of positions.entries()) {
    const note = nextNotes.find((candidate) => candidate.head === i);
    if (!note) continue;
    const delta = note.hitAt - now;
    const ready = Math.abs(delta) <= note.window;
    const base = mobileLandscapeQuery?.matches ? 25 : 19;
    const radius = base + 26 * clamp(delta / HOUND_RING_LEAD, 0, 1);
    ctx.beginPath();
    ctx.arc(x - 22, y - 4, base, 0, 2 * Math.PI);
    ctx.strokeStyle = ready ? "#fff4d5" : "#2a2029";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - 22, y - 4, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = HOUND_HEADS[i].ink;
    ctx.lineWidth = ready ? 6 : 3;
    ctx.stroke();
    if (ready) drawHoundKey(x - 22, y - 4);
  }
}
