const VOLCANO_NAMES = { flight: "Погоня", descent: "Жерло вулкана", hound: "Трёхглавый пёс" };
const FLIGHT_LENGTH = 60;
const DIVE_LENGTH = 6390;
const DIVE_SPEED = 112;
const DIVE_LANDING = 535;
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
const HOUND_RESPONSE_LEAD = 1020;
const FLIGHT_ROUTES = [
  { at: 0, name: "Город", sky: ["#17182e", "#494064"], far: "#393652", near: "#292940", lights: "#e5aa77" },
  { at: 12, name: "Промзона", sky: ["#17242f", "#594355"], far: "#41374a", near: "#2b2838", lights: "#f0ac71" },
  { at: 25, name: "Окраина", sky: ["#172a38", "#405b62"], far: "#344955", near: "#243b45", lights: "#e9c384" },
  { at: 38, name: "Горы", sky: ["#161e36", "#4b5369"], far: "#373f5b", near: "#252d43", lights: "#c5d5e0" },
  { at: 52, name: "Вулкан", sky: ["#291c2b", "#67404c"], far: "#513b4e", near: "#342638", lights: "#f5945e" },
];
const SPEEDER_WAVES = [
  [7.6, -1, 0.46], [10.5, 1, 0.33], [13.5, -1, 0.65, "charge"], [16, 1, 0.41], [19, 1, 0.58], [22, -1, 0.27, "bomb"],
  [26, -1, 0.62, "charge"], [29, 1, 0.43], [33, 1, 0.28, "bomb"], [36, -1, 0.55], [39, -1, 0.33, "charge"],
  [41, 1, 0.64], [43, 1, 0.37], [45, -1, 0.25, "bomb"], [47, 1, 0.29, "charge"],
  [49, -1, 0.62], [51, 1, 0.44, "charge"], [54, -1, 0.34, "bomb"],
];
const SPEEDER_REPAIRS = new Set([1, 3, 6, 8, 11, 14, 16]);
const DIVE_HAZARDS = [
  [440, "ledge", 0.27, 0.22],
  [690, "beam", 0.23, 0.63], [890, "beam", 0.77, 0.49], [1090, "sweep", 0.23, 0.35],
  [1510, "gun", 0.20], [1880, "gun", 0.81], [2240, "gun", 0.20],
  [2690, "beam", 0.23, 0.63], [2950, "mill", 0.47, 0.72], [3270, "sweep", 0.77, 0.38],
  [3740, "gun", 0.81], [4090, "gun", 0.20], [4450, "gun", 0.81],
  [4840, "beam", 0.77, 0.37], [5130, "mill", 0.55, 0.26], [5400, "sweep", 0.23, 0.56],
  [5630, "beam", 0.77, 0.42],
];
const LASER_SECTORS = [[585, 1160], [2580, 3340], [4740, 5690]];
const DIVE_MEDKITS = [[548, 0.54], [1280, 0.49], [2440, 0.51], [3485, 0.51], [4610, 0.51], [5750, 0.50]];
const DIVE_TAIL = 0.21;
const MILL_RADIUS = 180;
const LASER_INK = { on: "#cb76c2", core: "#ffe2f2", ready: "#ad9ad1", dead: "#624e67" };
const FLIGHT_MOVE_HINT = { title: "Набери высоту", keys: ["↑", "↓"], touchKeys: ["↑", "↓"] };
const FLIGHT_FIRE_HINT = { title: "Огонь", keys: ["J"], touchKeys: ["Удар хвостом"] };
const DIVE_MOVE_HINT = { title: "Маневрируй", keys: ["←", "→"] };
const DIVE_AIM_HINT = { title: "Закрой бойницу", keys: ["K"], touchKeys: ["Бросок"] };
const DIVE_LASER_HINT = { title: "Стреляй по излучателю", keys: ["L"], touchKeys: ["Выстрел"] };
const DIVE_MILL_HINT = { title: "Шляпой по зелёному выключателю", keys: ["K"], touchKeys: ["Бросок"] };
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
    kind: checkpoint, elapsed: 0, depth: 0, x: W * 0.46,
    y: checkpoint === "flight" ? H * 0.42 : H * 0.35,
    vx: 0, vy: 0, aim: 1, cooldown: 0, hitAt: -10, crash: null, nextWave: 0,
    enemies: [], bullets: [], sparks: [], repairs: [], explosions: [],
    hat: null, action: null, actionUntil: 0, tailHit: false,
    medkits: checkpoint === "descent" ? DIVE_MEDKITS.map(([z, x]) => ({ z, x: x * W })) : [],
    hazards: DIVE_HAZARDS.map(([z, kind, x, gap]) => ({
      z, kind, x: x * W, gap, shotAt: -1, disabledUntil: 0, angle: z * 0.031,
    })),
  };
}

function expeditionHint(scene) {
  if (!scene || scene.crash || scene.landing) return null;
  if (scene.kind === "flight" && !scene.launch && scene.elapsed < 7.5) {
    return scene.elapsed < 3.9 ? FLIGHT_MOVE_HINT : FLIGHT_FIRE_HINT;
  }
  if (scene.kind === "descent" && scene.elapsed < 3.1) return DIVE_MOVE_HINT;
  if (scene.kind === "descent" && scene.depth > 520 && scene.depth < 720 && player.ammo > 0) return DIVE_LASER_HINT;
  if (scene.kind === "descent" && scene.hazards.some((h) => h.kind === "gun" && h.shotAt > scene.elapsed && !h.blocked)) return DIVE_AIM_HINT;
  if (scene.kind === "descent" && scene.hazards.some((h) => h.kind === "mill" &&
      h.z - scene.depth > -40 && h.z - scene.depth < 243 && !h.everDisabled)) return DIVE_MILL_HINT;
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
  if (!state.running || scene.crash || scene.launch) return;
  if (scene.kind === "descent") {
    startDiveAction(scene, code);
    return;
  }
  if (scene.kind !== "flight") return;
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
  playExpeditionSound("cannon");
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
      playExpeditionSound("sniper");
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
      shotsLeft: scene.elapsed >= 36 ? 3 : 2, attack, dropsRepair: SPEEDER_REPAIRS.has(scene.nextWave) });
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
      playExpeditionSound(kind === "charge" ? "charge" : kind === "bomb" ? "drop" : "speederShot");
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
  playExpeditionSound("explosion", power);
  scene.explosions.push({ x, y, power, repair, age: 0 });
  expeditionSparks(scene, x, y, "#fff3ba", 12);
  expeditionSparks(scene, x, y, "#ff6d4d", 14);
}

function diveTargets(scene) {
  return scene.hazards.flatMap((hazard) => {
    const distance = hazard.z - scene.depth;
    if (distance < -150 || distance > 243 || hazard.kind === "ledge" || scene.elapsed < hazard.disabledUntil) return [];
    const y = scene.y + distance;
    if (hazard.kind === "gun") {
      return hazard.shotAt > 0 && !hazard.fired && !hazard.blocked
        ? [{ x: sniperMuzzle(hazard), y, hazard }] : [];
    }
    return [{ x: hazard.kind === "mill" ? hazard.gap * W : hazard.x, y, hazard }];
  });
}

function diveTailBox(scene) {
  return scene.actionFacing > 0 ? [-8, -39, 68, 34] : [-68, -39, 8, 34];
}

function startDiveAction(scene, code) {
  if (scene.landing || scene.elapsed < scene.actionUntil || !["KeyJ", "KeyL", "KeyK"].includes(code)) return;
  if (code === "KeyL" && player.ammo <= 0 || code === "KeyK" && scene.hat) return;
  const action = code === "KeyJ" ? "tail" : code === "KeyK" ? "hat" : "shot";
  scene.action = action;
  scene.actionFacing = scene.aim;
  scene.actionAt = scene.elapsed;
  scene.actionUntil = scene.elapsed + (action === "tail" ? DIVE_TAIL : 0.18);
  scene.tailHit = false;
  if (action === "tail") {
    playSound("tail");
    return;
  }
  const x = scene.x + scene.aim * (action === "hat" ? 28 : 18);
  const y = scene.y - BEAVER_STANDING.h / 2 + (action === "hat" ? 18 : 46);
  const targets = diveTargets(scene).filter((target) => Math.sign(target.x - scene.x) === scene.aim);
  const scored = ({ x, y }) => Math.abs(x - scene.x) + 1.7 * Math.abs(y - scene.y);
  const target = targets.reduce((best, item) => !best || scored(item) < scored(best) ? item : best, null);
  const speed = action === "hat" ? 525 : 780;
  const dx = target ? target.x - x : scene.aim * 150;
  const dy = target ? target.y - y - Math.abs(dx) * DIVE_SPEED / speed : action === "hat" ? -16 : 0;
  const length = Math.hypot(dx, dy) || 1;
  const shot = { x, y, vx: dx * speed / length, vy: dy * speed / length };
  if (action === "shot") {
    scene.shotAngle = Math.atan2(shot.vy, Math.abs(shot.vx));
    player.ammo--;
    scene.bullets.push({ ...shot, friendly: true, kind: "diveShot" });
    updateHud();
    playSound("revolver");
  } else {
    scene.hat = { ...shot, age: 0, tagged: false, direction: scene.aim };
    playSound("hat");
  }
}

function interruptDiveHazard(scene, target, action) {
  const { hazard, x, y } = target;
  if (hazard.kind === "gun") {
    hazard.blocked = true;
  } else if (hazard.kind === "mill") {
    hazard.everDisabled = true;
    hazard.disabledUntil = scene.elapsed + 4.1;
  } else {
    hazard.disabledUntil = scene.elapsed + (action === "shot" ? 2.45 : action === "hat" ? 1.65 : 1.22);
  }
  expeditionSparks(scene, x, y, "#a9fbe1");
  playExpeditionSound("interrupt");
}

function hitDiveTarget(scene, x, y, endX, endY, pad, action) {
  const target = diveTargets(scene).find(({ x: tx, y: ty }) =>
    sweptExpeditionHit(x, y, endX, endY, [tx - 19, ty - 20, tx + 19, ty + 20], pad));
  if (!target) return false;
  interruptDiveHazard(scene, target, action);
  return true;
}

function advanceDiveActions(scene, dt) {
  const tail = scene.action === "tail" && scene.elapsed < scene.actionUntil;
  if (tail && !scene.tailHit) {
    const [l, t, r, b] = diveTailBox(scene);
    const target = diveTargets(scene).find(({ x, y }) =>
      x > scene.x + l && x < scene.x + r && y > scene.y + t && y < scene.y + b);
    if (target) {
      interruptDiveHazard(scene, target, "tail");
      scene.tailHit = true;
    }
  }
  const hat = scene.hat;
  if (!hat) return;
  const oldX = hat.x;
  const oldY = hat.y;
  hat.age += dt;
  if (hat.age > 0.56 || hat.tagged) {
    const dx = scene.x - hat.x;
    const dy = scene.y - BEAVER_STANDING.h / 2 + 18 - hat.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 19 || hat.age > 2.1) {
      scene.hat = null;
      return;
    }
    hat.vx = dx * 650 / distance;
    hat.vy = dy * 650 / distance;
  }
  hat.x += hat.vx * dt;
  hat.y += hat.vy * dt;
  if (!hat.tagged && hitDiveTarget(scene, oldX, oldY, hat.x, hat.y, 10, "hat")) hat.tagged = true;
}

function advanceDiveMedkits(scene) {
  for (const kit of scene.medkits) {
    if (kit.used || Math.abs(kit.z - scene.depth) > 25 || Math.abs(kit.x - scene.x) > 32 ||
        player.hp === 100 && player.ammo === 3) continue;
    kit.used = true;
    player.hp = Math.min(100, player.hp + 21);
    player.ammo = Math.min(3, player.ammo + 1);
    playSound("pickup");
    updateHud();
  }
}

function millSpokes(hazard, distance) {
  return Array.from({ length: 3 }, (_, i) => {
    const angle = hazard.angle + i * Math.PI * 2 / 3;
    return [hazard.x + Math.cos(angle) * MILL_RADIUS, distance + Math.sin(angle) * MILL_RADIUS];
  });
}

function millCollision(scene, hazard, distance) {
  if (Math.abs(distance) > MILL_RADIUS + 20) return false;
  if (Math.abs(distance) < 70 && Math.abs(scene.x - hazard.x) > MILL_RADIUS - 12) return true;
  if (Math.hypot(scene.x - hazard.x, distance) < 29) return true;
  return millSpokes(hazard, distance).some(([x, y]) => {
    const dx = x - hazard.x;
    const dy = y - distance;
    const at = clamp(((scene.x - hazard.x) * dx - distance * dy) / (MILL_RADIUS ** 2), 0, 1);
    return Math.hypot(scene.x - hazard.x - dx * at, distance + dy * at) < 16;
  });
}

function advanceDescent(scene, dx, dt, now) {
  scene.depth = Math.min(DIVE_LENGTH, scene.depth + dt * DIVE_SPEED);
  if (scene.depth >= DIVE_LENGTH - DIVE_LANDING) {
    if (!scene.landing) {
      scene.landing = { x: scene.x, boss: createBossState(now, "hound") };
      scene.vx = 0;
      scene.bullets.length = 0;
      scene.hat = null;
    }
    const p = descentLanding(scene);
    scene.x = scene.landing.x + (BOSS_HERO_X - scene.landing.x) * smooth01(p / 0.86);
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
  advanceDiveActions(scene, dt);
  advanceDiveMedkits(scene);
  for (const hazard of scene.hazards) {
    const distance = hazard.z - scene.depth;
    if (hazard.kind === "mill") {
      if (scene.elapsed >= hazard.disabledUntil) hazard.angle += 1.12 * dt * (hazard.gap < 0.5 ? 1 : -1);
      if (scene.elapsed >= hazard.disabledUntil && millCollision(scene, hazard, distance)) expeditionDamage(scene, 19);
    }
    if (hazard.kind === "gun" && !hazard.blocked && distance < 286 && hazard.shotAt < 0) {
      hazard.shotAt = scene.elapsed + SNIPER_TRACK + SNIPER_LOCK;
      hazard.aimX = scene.x;
      playSound("gate");
    }
    if (hazard.kind === "gun" && !hazard.blocked && hazard.shotAt > 0 && scene.elapsed < hazard.shotAt - SNIPER_LOCK) {
      hazard.aimX = scene.x;
    }
    if (hazard.kind === "gun" && !hazard.blocked && hazard.shotAt > 0 && scene.elapsed >= hazard.shotAt && !hazard.fired) {
      const muzzle = sniperMuzzle(hazard);
      const dx = hazard.aimX - muzzle;
      const dy = 1 - distance;
      const length = Math.hypot(dx, dy) || 1;
      scene.bullets.push({ x: muzzle, y: scene.y + distance - 1, vx: dx * 580 / length, vy: dy * 580 / length, kind: "sniper" });
      hazard.fired = true;
      playExpeditionSound("sniper");
    }
    if (hazard.kind === "ledge" && Math.abs(distance) < 28 && Math.abs(scene.x - hazard.x) < hazard.gap * W / 2 + 11) {
      expeditionDamage(scene, 14);
    }
    if ((hazard.kind === "beam" || hazard.kind === "sweep") && scene.elapsed >= hazard.disabledUntil &&
        distance <= 12 && distance >= -23) {
      const [left, right] = descentGap(hazard, distance);
      if (scene.x - 13 < left || scene.x + 13 > right) expeditionDamage(scene, 18);
    }
  }
  advanceExpeditionBullets(scene, dt);
}

function descentLanding(scene) {
  return smooth01((scene.depth - DIVE_LENGTH + DIVE_LANDING) / DIVE_LANDING);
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
      if (shot.kind === "diveShot") {
        shot.spent = hitDiveTarget(scene, beforeX, beforeY, shot.x, shot.y, 3, "shot");
        continue;
      }
      const { halfWidth, halfHeight } = SPEEDER_HIT;
      const target = [-halfWidth, -halfHeight, halfWidth, halfHeight];
      const enemy = scene.enemies.find((e) => e.hp > 0 && sweptExpeditionHit(beforeX - (e.previousX ?? e.x),
        beforeY - e.y, shot.x - e.x, shot.y - e.y, target, 2));
      if (enemy) {
        enemy.hp--;
        shot.spent = true;
        if (enemy.hp) expeditionSparks(scene, enemy.x, enemy.y, "#ffdf9a", 5);
        else {
          const repair = enemy.dropsRepair;
          expeditionExplosion(scene, enemy.x, enemy.y, 1, repair);
          if (repair) scene.repairs.push({ x: enemy.x, y: enemy.y + 6, age: 0 });
        }
      }
    } else {
      if (scene.kind === "descent" && scene.action === "tail" && scene.elapsed < scene.actionUntil &&
          sweptExpeditionHit(beforeX - scene.x, beforeY - scene.y, shot.x - scene.x, shot.y - scene.y, diveTailBox(scene), 5)) {
        shot.spent = true;
        expeditionSparks(scene, shot.x, shot.y, "#f9d681");
        playExpeditionSound("interrupt");
        continue;
      }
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

const FLIGHT_SCORE_STEP = 0.083;
const DIVE_SCORE_STEP = 0.245;
// Four compound beats per bar. The fanfare is original; the gallop and orchestration are the reference.
const FLIGHT_FANFARE = [
  [48, 3, [[0, 67, 4], [4, 70, 2], [6, 72, 5], [12, 75, 4], [16, 74, 2], [18, 72, 4]]],
  [44, 4, [[0, 68, 5], [6, 72, 5], [12, 75, 3], [16, 77, 2], [18, 75, 5]]],
  [51, 4, [[0, 79, 5], [6, 77, 4], [10, 75, 2], [12, 70, 5], [18, 74, 4]]],
  [43, 4, [[0, 74, 4], [5, 75, 1], [6, 74, 4], [10, 71, 2], [12, 67, 4], [18, 71, 5]]],
  [48, 3, [[0, 72, 5], [6, 75, 4], [10, 77, 2], [12, 79, 6], [18, 82, 5]]],
  [41, 3, [[0, 80, 5], [6, 77, 5], [12, 72, 4], [16, 75, 2], [18, 77, 5]]],
  [44, 4, [[0, 84, 5], [6, 82, 4], [10, 80, 2], [12, 79, 4], [18, 77, 5]]],
  [43, 4, [[0, 74, 4], [4, 75, 2], [6, 77, 5], [12, 79, 4], [16, 74, 2], [18, 71, 5]]],
];
const DIVE_HARMONY = [[38, 45, 50], [34, 41, 53], [37, 44, 49], [33, 40, 48]];

function flightBrass(midi, at, duration, volume) {
  tone(midiFrequency(midi), duration, { at, type: "triangle", volume, attack: 0.024, output: soundtrack.bus });
  tone(midiFrequency(midi + 0.09), duration * 0.91, { at, type: "sawtooth", volume: volume * 0.26,
    attack: 0.033, output: soundtrack.bus });
}

function playFlightScore(index, at, elapsed) {
  const length = 24;
  const bar = Math.floor(index / length);
  const tick = index % length;
  const [root, third, line] = FLIGHT_FANFARE[bar % FLIGHT_FANFARE.length];
  const accent = tick % 6 === 0;
  const pulse = [0, 3, 5].includes(tick % 6);
  if (pulse) {
    const interval = tick % 12 < 6 ? 0 : 7;
    musicNote(root + interval, at, accent ? 0.20 : 0.10, accent ? 0.12 : 0.076);
    if (elapsed > 4 || accent) musicNote(root + interval + 12, at, 0.12, accent ? 0.067 : 0.042, "square");
  }
  if (tick % 2 === 0 && elapsed >= 4) {
    const string = [12, 19, 12 + third, 19, 24, 19][(tick / 2) % 6];
    musicNote(root + string, at, 0.10, accent ? 0.05 : 0.029, "triangle");
  }
  if (accent) musicKick(at, tick % 12 === 0 ? 0.17 : 0.105);
  if (tick === 6 || tick === 18) musicSnare(at, 0.089);
  if (tick === 21 || tick === 23 || tick === 11) musicNoise(at, 0.055, 0.049, soundtrack.hatFilter);
  if (tick === 0 || tick === 12) {
    flightBrass(root + 7, at, 0.42, 0.057);
    flightBrass(root + 12 + third, at, 0.39, 0.052);
  }
  for (const [step, midi, duration] of line) {
    if (step !== tick) continue;
    flightBrass(midi, at, duration * FLIGHT_SCORE_STEP, accent ? 0.15 : 0.095);
    if (bar % 8 >= 4 && accent) flightBrass(midi - 12, at, 0.29, 0.047);
  }
}

function flightStepDuration(step) {
  const pilotStep = PILOT_SCORE.beatMs / 6000;
  return pilotStep + (FLIGHT_SCORE_STEP - pilotStep) * smooth01((step - 12) / 58);
}

function playFlightPassage(index, at) {
  const intro = 72;
  if (index >= intro) {
    playFlightScore(index - intro, at, (index - intro) * FLIGHT_SCORE_STEP + 4);
    return;
  }
  const tick = index % 24;
  const bar = Math.floor(index / 24);
  const root = [state.roof?.departure?.scoreBridge.root ?? state.expedition?.launchRoot ?? 50, 43, 48][bar];
  const lift = smooth01(index / intro);
  const pulse = tick % 6;
  if (pulse === 0 || pulse === 3 || (bar > 0 && pulse === 5)) {
    musicNote(root + (tick >= 12 ? 7 : 0), at, pulse ? 0.10 : 0.31, 0.076 + lift * 0.04);
    if (!pulse) musicKick(at, 0.092 + lift * 0.06);
  }
  if (pulse === 0 || pulse === 3) {
    const pitch = root + [12, 19, 24, 19][Math.floor(tick / 6)];
    playPilotPluck(pitch, at, pulse ? 0.09 : 0.24, soundtrack.bus);
    if (index >= 24) flightBrass(pitch, at, pulse ? 0.13 : 0.36, lift * (pulse ? 0.025 : 0.105));
  }
  if (tick === 6 || tick === 18) musicNoise(at, 0.10, 0.038 + 0.031 * lift, soundtrack.hatFilter);
  if (tick === 0) flightBrass(root + (bar === 2 ? 15 : 7), at, 0.65, 0.048 + lift * 0.034);
}

function playDiveScore(index, at, depth) {
  const tick = index % 16;
  const bar = Math.floor(index / 16);
  const [root, fifth, color] = DIVE_HARMONY[bar % DIVE_HARMONY.length];
  if (tick === 0) {
    for (const [midi, level] of [[root - 12, 0.13], [root, 0.055], [fifth, 0.033], [color, 0.023]]) {
      tone(midiFrequency(midi), 3.65, { at, type: "sine", volume: level, attack: 0.73, output: soundtrack.bus });
    }
  }
  if (tick === 3 || tick === 10 || depth > 2200 && tick === 14) {
    const size = tick === 10 ? 1 : 0.64;
    const base = (bar % 2 ? 51 : 43) * size;
    tone(base * 1.67, 0.39, { at, type: "sine", endFrequency: base, volume: 0.13 * size,
      attack: 0.023, output: soundtrack.bus });
    tone(base * 2.35, 0.18, { at: at + 0.026, type: "triangle", endFrequency: base * 1.43,
      volume: 0.061 * size, output: soundtrack.bus });
    expeditionNoise(at + 0.021, 0.105, 0.049 * size, 340, soundtrack.bus);
  }
  if (tick === 7 || tick === 13 && bar % 2 === 1) {
    tone(midiFrequency(color + (tick === 7 ? 12 : 19)), 0.83, { at, type: "triangle", volume: 0.032,
      attack: 0.17, output: soundtrack.bus });
  }
}

let expeditionNoiseBuffer;
let rotorAt = -1;

function expeditionNoise(at, duration, volume, cutoff, output = audioContext.destination) {
  if (!expeditionNoiseBuffer) {
    expeditionNoiseBuffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * 0.8), audioContext.sampleRate);
    const data = expeditionNoiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const wave = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  wave.buffer = expeditionNoiseBuffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, at);
  envelope.gain.setValueAtTime(0.0001, at);
  envelope.gain.exponentialRampToValueAtTime(volume, at + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  wave.connect(filter);
  filter.connect(envelope);
  envelope.connect(output);
  wave.start(at, Math.random() * 0.12, duration);
}

function playExpeditionSound(kind, power = 1) {
  if (audioContext?.state !== "running" || document.hidden) return;
  const at = audioContext.currentTime + 0.007;
  if (kind === "cannon") {
    expeditionNoise(at, 0.071, 0.075, 1840);
    expeditionNoise(at + 0.037, 0.062, 0.048, 1260);
    tone(126, 0.080, { at, endFrequency: 63, volume: 0.046, type: "triangle" });
  } else if (kind === "explosion") {
    expeditionNoise(at, 0.49, Math.min(0.21, 0.13 * power), 920);
    tone(105, 0.37, { at, endFrequency: 34, volume: Math.min(0.17, 0.095 * power), type: "sine" });
    expeditionNoise(at + 0.075, 0.30, 0.050, 1850);
  } else if (kind === "sniper") {
    expeditionNoise(at, 0.16, 0.12, 2800);
    tone(190, 0.17, { at, endFrequency: 57, volume: 0.061, type: "triangle" });
  } else if (kind === "interrupt") {
    tone(420, 0.17, { at, endFrequency: 112, volume: 0.052, type: "triangle" });
    expeditionNoise(at + 0.02, 0.11, 0.055, 1950);
  } else {
    const heavy = kind === "charge";
    tone(heavy ? 420 : kind === "drop" ? 205 : 302, heavy ? 0.25 : 0.12, { at,
      endFrequency: heavy ? 70 : 123, volume: heavy ? 0.067 : 0.034, type: "sawtooth" });
    if (heavy) expeditionNoise(at, 0.14, 0.051, 1700);
  }
}

function updateExpeditionAmbience() {
  if (audioContext?.state !== "running" || !state.running || document.hidden) return;
  if (!state.roof?.departure && (state.expedition?.kind !== "flight" || state.expedition.crash?.struck)) return;
  const now = audioContext.currentTime;
  if (now < rotorAt) return;
  const damaged = player.hp < 50;
  const at = now + 0.008;
  expeditionNoise(at, 0.136, damaged ? 0.067 : 0.046, damaged ? 540 : 390);
  tone(damaged ? 83 : 102, 0.109, { at, type: "sine", endFrequency: 56, volume: 0.030 });
  rotorAt = now + (damaged ? 0.139 + (Math.sin(now * 12) + 1) * 0.012 : 0.110);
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
  const answering = step >= 0 && phase >= HOUND_ANSWER_STEP - HOUND_RESPONSE_LEAD / boss.score.stepMs &&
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
  const second = (worldX - W * 0.46) / (pace * 130);
  return flightRoute(Math.max(0, second + (seed - 68) * 0.076));
}

function flightDistrictMix(worldX, pace) {
  const second = (worldX - W * 0.46) / (pace * 130);
  return smooth01((second - 19) / 13);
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
  const end = W * 0.46 + (32 * 130 - distance) * pace;
  const edge = clamp(end + 24, 0, W);
  flightTiles(distance, pace, 133, (x, seed, worldX) => {
    const index = flightTerrainRoute(worldX, pace, seed);
    const rural = flightDistrictMix(worldX, pace);
    if (rural > 0.99) return;
    if (seed % 89 < rural * 117) {
      if (seed % 3 === 0) drawSuburbanLot(x, road, seed);
      return;
    }
    const industry = index === 1;
    const route = FLIGHT_ROUTES[index];
    const w = 56 + seed % 42;
    const y = road - ((industry ? 48 : 67) + seed % (industry ? 44 : 112)) * (1 - 0.6 * rural);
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

function drawSuburbanLot(x, road, seed) {
  volcanoShape("#262e39", [[-5, 0], [8, -20], [48, -20], [63, 0]], x, road - 23);
  volcanoBlock("#3f424b", x, road - 27, 56, 27);
  volcanoBlock("#6c6269", x + 7, road - 23, 39, 3);
  volcanoBlock("#dcad84", x + 10, road - 18, 8, 6);
  volcanoBlock("#b68e78", x + 37, road - 18, 8, 6);
  volcanoBlock("#695963", x + 24, road - 15, 11, 15);
  for (let i = 0; i < 4; i++) {
    volcanoBlock("#2d4144", x + 69 + i * 11, road - 12 - (seed + i * 5) % 8, 8, 26);
    volcanoBlock("#687265", x + 69 + i * 11, road - 7, 7, 2);
  }
}

function drawForestLimits(distance, foreground = false) {
  const pace = foreground ? 1.32 : 0.67;
  const span = foreground ? 128 : 76;
  flightTiles(distance, pace, 248, (x, seed, worldX) => {
    const rural = flightDistrictMix(worldX, pace);
    if (rural < 0.08) return;
    const height = 11 + seed % 16;
    const y = H + 10 - (foreground ? 27 : 52) * rural;
    volcanoShape(foreground ? "#243139" : "#36474b", [[-10, y + height], [19, y + height * 0.45], [59, y],
      [113, y + 5], [162, y + 1], [214, y + 11], [260, y + height], [260, H + 32], [-10, H + 32]], x);
  });
  flightTiles(distance, pace, span, (x, seed, worldX) => {
    const index = flightTerrainRoute(worldX, pace, seed);
    const rural = flightDistrictMix(worldX, pace);
    if (rural < 0.25 && foreground && seed % 5 === 0) {
      const base = H + 7;
      volcanoBlock("#202331", x, base - 75, 4, 75);
      volcanoBlock("#474557", x + 4, base - 75, 20, 3);
      volcanoBlock("#f2c583", x + 17, base - 72, 10, 4);
      volcanoBlock("rgba(240,190,126,.19)", x + 12, base - 69, 20, 6);
    }
    if (rural * 120 < seed % 97 || index === 3 && seed % 3 === 0 || index === 4 && seed % 3 !== 0) return;
    const scale = (foreground ? 1.24 : 0.77) + seed % 20 / 130;
    const floor = (foreground ? H + 34 : H - 21) - seed % (index === 2 ? 32 : 16);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(floor));
    ctx.scale(scale * SCENERY_PIXEL, scale * SCENERY_PIXEL);
    paintParkTree(ctx, 0, 0, 1, !foreground);
    ctx.restore();
  });
}

function drawFlightClouds(distance) {
  for (const [layer, speed, span] of [[0, 0.035, 275], [1, 0.11, 330]]) {
    flightTiles(distance, speed, span, (x, seed) => {
      const y = 52 + seed % (layer ? 211 : 166);
      const w = 115 + seed % 71;
      const t = layer ? 4 : 3;
      const step = (value) => Math.round(value / t) * t;
      x = step(x);
      volcanoShape(layer ? "#494257" : "#4d4765", [[0, 5], [21, 5], [21, -1], [51, -1], [51, -9], [80, -9],
        [80, -15], [105, -15], [105, -8], [w - 12, -8], [w - 12, -2], [w + 10, -2],
        [w + 10, 5], [w + 38, 5], [w + 38, 10], [w + 9, 10], [w + 9, 16], [27, 16], [27, 12], [0, 12]], x, y);
      volcanoBlock(layer ? "#6b5569" : "#71637e", x + 52, y - 9, 48, 3);
      volcanoBlock(layer ? "#64526a" : "#665975", x + 33, y - 2, w * 0.65, 4);
      volcanoBlock(layer ? "#564861" : "#5c5271", x + 15, y + 6, w + 12, 3);
      volcanoBlock(layer ? "#443a54" : "#4b4665", x - 24, y + 20, w * 0.57, 2);
    });
  }
}

function volcanoVista(distance) {
  const seconds = distance / 130;
  const approach = smooth01((seconds - 49) / 11);
  const x = W * (0.89 - approach * 0.40) + Math.max(0, 49 - seconds) * 112;
  const y = 340 - approach * 92;
  const scale = 0.58 + approach * 1.34;
  return { x, y, scale, mouthY: y - 24 * scale, sniperX: x + 58 * scale, sniperY: y - 19 * scale - 12 };
}

const SAMURAI_INK = {
  s: "#302b3e", m: "#4b5364", h: "#7a8a91", p: "#b1bcad", g: "#93e6d9", r: "#783b52",
  o: "#bb6b63", a: "#ebb787", k: "#252936",
};
const SAMURAI_ROWS = [
  "..##............##......",
  "..#a#..........#a#......",
  "...#a#..####..#aa#......",
  "....#a##mmmm##aa#.......",
  ".....##mhhhmm###........",
  "....#mhmmhhmmmms#.......",
  "...#hmmhmmmmmmms##......",
  "...#mmmmms#####mss#.....",
  "...#mms##gggghp#ss#.....",
  "...#ms#kmmkgggk#s#......",
  "....#s#kphhmmm#k#.......",
  "...#sr##mmhmp#k#........",
  "..#srroo#mmk##..........",
  ".#mrrorss###s###........",
  "#hrrrssmhhm#mhhs###.....",
  "#mrrsmm#hmmhhhpmkk###...",
  "#srsmh#hmphhhmpkmhpk####",
  "#ssmhh#mmmhpkmmkhmmhpmg#",
  ".#smhm#hmksmsmmk########",
  "..#smms#sr##sks#........",
  "...#srsr####sr#.........",
  "....##########..........",
];
let samuraiArt;

function drawSniperSamurai(x, y, facing, recoil = false, size = 1) {
  const sprite = samuraiArt ??= pixelSprite(SAMURAI_INK, { aim: SAMURAI_ROWS });
  ctx.save();
  ctx.translate(Math.round(x - (recoil ? facing * 4 : 0)), Math.round(y));
  ctx.scale(size, size);
  drawPixelSprite(sprite, "aim", -sprite.w / 2, -40, facing < 0);
  ctx.restore();
}

function drawCrater(distance) {
  const { x, y, scale, sniperX, sniperY } = volcanoVista(distance);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  volcanoShape("#302938", [[-324, 204], [-278, 178], [-260, 164], [-217, 153], [-186, 120], [-153, 94],
    [-121, 57], [-96, 33], [-94, 21], [-64, -28], [-45, -35], [35, -35], [57, -23],
    [72, 0], [87, 10], [108, 57], [151, 92], [182, 136], [229, 153], [262, 177], [300, 204]]);
  volcanoShape("#503644", [[-269, 176], [-227, 151], [-190, 130], [-156, 95], [-133, 87], [-102, 43],
    [-77, 12], [-52, -26], [-26, -30], [-22, -9], [-55, 43], [-79, 56], [-99, 87], [-128, 128], [-174, 151]]);
  volcanoShape("#422f3d", [[-114, 132], [-68, 87], [-49, 72], [-41, 48], [-21, 28], [0, -6], [18, 5],
    [10, 28], [-7, 42], [-22, 79], [-53, 105], [-68, 127]]);
  volcanoShape("#412d3c", [[30, -14], [59, -17], [77, 10], [87, 15], [111, 58], [149, 95], [176, 135],
    [147, 131], [119, 111], [105, 78], [67, 55], [51, 24]]);
  for (const [px, py, w] of [[-98, 38, 21], [-146, 97, 30], [-124, 112, 38], [-211, 151, 45],
    [-71, 66, 23], [-170, 144, 52], [-101, 135, 32], [72, 39, 20], [91, 73, 24], [123, 108, 35], [165, 139, 34]]) {
    volcanoBlock("#6b4850", px, py, w, 2);
    volcanoBlock("#3b2b38", px + 6, py + 2, w - 4, 4);
    volcanoBlock("#64424a", px + w * 0.51, py + 6, w * 0.46, 2);
  }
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
    const sx = -12 - rise * 0.47;
    const sy = -38 - rise;
    const sw = 6 + rise * 0.18;
    volcanoBlock(i % 3 ? "#664959" : "#8c5c65", sx - 4, sy + 3, sw + 7, 3 + rise * 0.04);
    volcanoBlock(i % 3 ? "#875763" : "#b77a76", sx, sy, sw - 1, 3 + rise * 0.025);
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
  drawFlightClouds(distance);
  for (const [layer, pace, span] of [[0, 0.24, 156], [1, 0.53, 128]]) {
    const ground = H * (layer ? 0.875 : 0.756);
    flightTiles(distance, pace, span, (x, s, worldX) => {
      const index = flightTerrainRoute(worldX, pace, s);
      const route = FLIGHT_ROUTES[index];
      const ink = layer ? route.near : route.far;
      volcanoBlock(ink, x, ground, span + 1, H - ground + 1);
      const rural = flightDistrictMix(worldX, pace);
      if (index <= 2 && s % 89 > rural * 89) {
        const height = (45 + s * (layer ? 0.93 : 0.61)) * (1 - rural * 0.57);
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
      ctx.save();
      ctx.beginPath();
      ctx.rect(sniperX - 23, sniperY - 17, 40, 25);
      ctx.clip();
      drawSniperSamurai(sniperX - 3, sniperY - 5, -1, false, 0.43);
      ctx.restore();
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
  if (!camera && !scene.launch) drawForestLimits(distance, true);
  ctx.restore();
  if (camera && crashed) {
    drawCraterEntry(camera, scene.elapsed);
    const chute = craterParachute(scene.crash, age);
    const open = smooth01((age - CRATER_SHOT_TIME - 0.27) / 0.71);
    drawParachute(chute.x, chute.y, scene.elapsed, open, 0, 1);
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

let magmaRelief;

function makeMagmaRelief(near) {
  const tile = document.createElement("canvas");
  tile.width = Math.ceil(W / SCENERY_PIXEL);
  tile.height = Math.ceil(H / SCENERY_PIXEL);
  const paint = tile.getContext("2d");
  const next = sceneryRandom(near ? 6209 : 1986);
  const primary = near ? "#402d3c" : "#342a3b";
  const light = near ? "#694048" : "#4c3345";
  for (let i = 0; i < (near ? 17 : 27); i++) {
    const x = Math.floor(next() * tile.width);
    const y = Math.floor(next() * tile.height);
    const height = 8 + Math.floor(next() * (near ? 25 : 16));
    const width = 8 + Math.floor(next() * 20);
    for (let dy = 0; dy < height; dy++) {
      const step = Math.floor(dy / (near ? 3 : 2));
      const span = Math.max(2, width - step);
      const row = (y + dy) % tile.height;
      sceneryRect(paint, primary, x + step, row, span, 1);
      if (dy % 4 !== 3) sceneryRect(paint, light, x + step, row, dy % 4 ? 1 : Math.max(2, span / 3), 1);
    }
  }
  return tile;
}

function drawMagmaWalls(depth, time = 0) {
  volcanoBlock("#282232", 0, 0, W, H);
  if (!magmaRelief) magmaRelief = [makeMagmaRelief(false), makeMagmaRelief(true)];
  for (const [i, layer] of magmaRelief.entries()) {
    const height = layer.height * SCENERY_PIXEL;
    const y = (depth * (i ? 0.58 : 0.25)) % height;
    ctx.drawImage(layer, 0, -Math.round(y), W, height);
    ctx.drawImage(layer, 0, height - Math.round(y), W, height);
  }
  drawLavaFall(W * 0.33, 75, depth, time);
  drawLavaFall(W * 0.66, 116, depth + 94, time * 0.84, true);
  drawLavaFall(W * 0.87, 30, depth + 188, time * 0.7);
  const row = Math.floor(depth / 52);
  const track = depth % 52;
  for (let i = -1; i < H / 52 + 1; i++) {
    const y = i * 52 - track;
    const seed = (((row + i) * 79 + 1130) % 91 + 91) % 91;
    const inset = 112 + seed % 51;
    const edge = W - inset;
    volcanoBlock("#4c3746", 0, y, inset, 52);
    volcanoBlock("#4c3746", edge, y, inset, 52);
    volcanoBlock("#6b3b44", 0, y + 3, inset, 4);
    volcanoBlock("#6b3b44", edge, y + 3, inset, 4);
    volcanoBlock("#51333e", 25 + seed, y + 12, 61, 31);
    volcanoBlock("#51333e", edge + 14 + seed * 0.4, y + 12, 57, 31);
    volcanoBlock("#392838", inset - 16, y + 11, 16, 36);
    volcanoBlock("#664450", inset - 10, y + 5, 6, 14);
    volcanoBlock("#322735", edge, y + 24, 13, 27);
    volcanoBlock("#775054", edge + 7, y + 21, 13, 4);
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

function drawLaserMill(scene, hazard, distance) {
  const { x } = hazard;
  const y = scene.y + distance;
  const disabled = scene.elapsed < hazard.disabledUntil;
  const armor = disabled ? "#594052" : "#7f535c";
  const motor = hazard.gap * W;
  const safe = MILL_RADIUS - 12;
  for (const [left, right] of [[W * 0.18, x - safe], [x + safe, W * 0.82]]) {
    volcanoBlock("#312a3b", left, y - 70, right - left, 140);
    volcanoBlock(armor, left, y - 70, right - left, 5);
    volcanoBlock(armor, left, y + 65, right - left, 5);
    for (let dx = left + 6; dx < right - 4; dx += 14) {
      volcanoBlock(disabled ? "#57465c" : "#c18474", dx, y - 4, 9, 8);
    }
  }
  for (const [ax, end] of millSpokes(hazard, distance)) {
    const ay = scene.y + end;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ax, ay);
    ctx.strokeStyle = "#28253a";
    ctx.lineWidth = 19;
    ctx.stroke();
    ctx.strokeStyle = disabled ? LASER_INK.dead : LASER_INK.on;
    ctx.lineWidth = 9;
    ctx.stroke();
    if (!disabled) {
      ctx.strokeStyle = LASER_INK.core;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    volcanoBlock("#332d41", ax - 8, ay - 8, 16, 16);
    volcanoBlock(disabled ? LASER_INK.dead : LASER_INK.ready, ax - 4, ay - 4, 8, 8);
  }
  volcanoShape("#302b3e", [[-20, -12], [-12, -20], [12, -20], [20, -12], [20, 12], [12, 20], [-12, 20], [-20, 12]], x, y);
  volcanoBlock("#8a747d", x - 11, y - 11, 22, 22);
  volcanoBlock(disabled ? "#523f53" : "#f3b4e1", x - 7, y - 7, 14, 14);
  drawLaserSwitch(motor, y, disabled);
}

function drawLaserSwitch(x, y, disabled) {
  volcanoBlock("#212936", x - 12, y - 13, 24, 26);
  volcanoBlock("#537177", x - 8, y - 10, 16, 20);
  volcanoBlock(disabled ? "#546371" : "#99e1c4", x - 6, y - 4, 12, 8);
}

function drawExpeditionKit(x, y) {
  volcanoBlock("rgba(159,247,209,.30)", x - 18, y - 14, 36, 30);
  volcanoBlock("#203c41", x - 12, y - 8, 24, 17);
  volcanoBlock("#5ac0a6", x - 11, y - 8, 22, 4);
  volcanoBlock("#dbf4ba", x - 9, y - 2, 17, 3);
  volcanoBlock("#dbf4ba", x - 2, y - 5, 3, 11);
}

function drawDescent(scene) {
  const visualTime = (scene.visualOffset ?? 0) + scene.elapsed;
  drawMagmaWalls(scene.depth, visualTime);
  if (scene.landing) {
    const progress = descentLanding(scene);
    ctx.save();
    ctx.translate(0, Math.round((1 - progress) * H));
    drawVolcanoRoom(false, 0, visualTime, true);
    drawHound(scene.landing.boss, scene.landing.boss.startedAt);
    ctx.restore();
    drawParachute(scene.x, scene.y, visualTime, 1 - smooth01((progress - 0.46) / 0.46), 0, progress > 0.9 ? 1 : scene.aim,
      progress < 0.98 ? "air" : "idle");
    return;
  }
  drawLaserSectors(scene);
  for (const hazard of scene.hazards) {
    const distance = hazard.z - scene.depth;
    const { x } = hazard;
    const y = scene.y + distance;
    if (hazard.kind === "mill") {
      if (y + MILL_RADIUS > 0 && y - MILL_RADIUS < H) drawLaserMill(scene, hazard, distance);
      continue;
    }
    if (y < -28 || y > H + 32) continue;
    if (hazard.kind === "ledge") {
      const w = hazard.gap * W;
      volcanoShape("#683e4b", [[-w / 2, -12], [-w * 0.12, -18], [w / 2, -11],
        [w / 2, 4], [w * 0.13, 19], [-w / 2, 15]], x, y);
      volcanoBlock("#cd775d", x - w / 2 + 5, y - 12, w - 10, 3);
      for (let i = 0; i < 9; i++) volcanoBlock("#875051", x - w / 2 + 6 + i * (w - 12) / 9, y - 7 + i % 5 * 4, 11, 3);
    } else if (hazard.kind === "gun") {
      const open = !hazard.blocked && hazard.shotAt !== -1 && scene.elapsed < hazard.shotAt + 0.42;
      const locked = !hazard.fired && scene.elapsed >= hazard.shotAt - SNIPER_LOCK;
      const left = hazard.x < W / 2;
      volcanoBlock("#745f67", x - 52, y - 33, 104, 64);
      volcanoBlock("#1b202e", x - 45, y - 27, 90, 51);
      volcanoBlock("#997a74", x - 51, y - 33, 102, 4);
      if (open) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 47, y - 33, 94, 58);
        ctx.clip();
        drawSniperSamurai(x + (left ? -8 : 8), y - 9, left ? 1 : -1, !!hazard.fired);
        ctx.restore();
        volcanoBlock("#b19083", x + (left ? 16 : -37), y - 3, 21, 4);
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
        for (let i = 0; i < 8; i++) volcanoBlock("#4e5161", x - 40, y - 22 + i * 6, 80, 3);
        if (hazard.blocked) volcanoBlock("#86d3b6", x - 8, y - 4, 16, 4);
      }
      volcanoBlock("#48566a", x - 50, y + 19, 100, 8);
    } else {
      const [left, right] = descentGap(hazard, distance);
      const disabled = scene.elapsed < hazard.disabledUntil;
      const active = !disabled && distance <= 12 && distance >= -23;
      if (distance < -55 || distance > 243) continue;
      for (const [from, to] of [[W * 0.18, left], [right, W * 0.82]]) {
        if (to <= from) continue;
        if (active) {
          volcanoBlock("#28253a", from, y - 9, to - from, 18);
          volcanoBlock(LASER_INK.on, from, y - 5, to - from, 10);
          volcanoBlock(LASER_INK.core, from, y - 1, to - from, 3);
        } else if (!disabled && distance > 12) {
          for (let px = from; px < to; px += 17) {
            volcanoBlock(LASER_INK.ready, px, y - 1, Math.min(7, to - px), 2);
          }
        }
      }
      for (const edge of [W * 0.18, W * 0.82]) {
        volcanoBlock("#313447", edge - 10, y - 13, 20, 26);
        volcanoBlock(disabled ? LASER_INK.dead : LASER_INK.ready, edge - 4, y - 6, 8, 12);
      }
      drawLaserSwitch(hazard.x, y, disabled);
    }
  }
  for (const kit of scene.medkits) {
    if (!kit.used) {
      const y = scene.y + kit.z - scene.depth;
      if (y > -18 && y < H + 18) drawExpeditionKit(kit.x, y);
    }
  }
  const action = scene.elapsed < scene.actionUntil ? scene.action : null;
  const pose = action === "shot" ? "fire" : action === "hat" ? "throw" : "air";
  const age = (scene.elapsed - scene.actionAt) * 1000;
  drawParachute(scene.x, scene.y, visualTime, scene.entered ? 1 : smooth01(scene.elapsed / 0.62),
    scene.vx, action ? scene.actionFacing : scene.aim, pose, scene.elapsed - scene.hitAt < 0.18, !scene.hat,
    action === "tail" ? age : null);
  if (action === "shot" && age < 145) {
    drawRevolver(scene.x + scene.actionFacing * 18, scene.y - BEAVER_STANDING.h / 2 + 46,
      scene.actionFacing, scene.shotAngle, age);
  }
  if (scene.hat) drawFlyingHat(scene.hat, visualTime * 1000);
}

function drawParachute(x, y, elapsed, open, vx, aim, pose = "air", hurt = false, hatOn = true, tailAge = null) {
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
  const w = BEAVER_STANDING.w;
  const h = BEAVER_STANDING.h;
  const actor = { x: Math.round(x - w / 2), y: Math.round(y - h / 2), w, h, facing: aim };
  if (tailAge !== null) {
    const attack = { direction: aim, age: tailAge * TAIL_ATTACK_DURATION / (DIVE_TAIL * 1000), duration: TAIL_ATTACK_DURATION };
    const strike = tailStrike(actor, attack, false);
    drawBeaverTailAttack(actor, attack, hatOn, false, { ...strike, reach: strike.reach * 0.57 });
  } else drawBeaver(actor, pose, hatOn);
  ctx.restore();
}

function drawVolcanoRoom(base = false, open = 0, elapsed = 0, sharedBackdrop = false) {
  if (!sharedBackdrop) drawMagmaWalls(base ? 0 : DIVE_LENGTH, elapsed);
  const archShade = ctx.createLinearGradient(0, 0, 0, 208);
  archShade.addColorStop(0, "rgba(37,27,42,0)");
  archShade.addColorStop(1, "rgba(37,27,42,.62)");
  volcanoBlock(base ? "#322735" : archShade, 132, 0, W - 264, DIRECTOR_FLOOR);
  if (!base) {
    volcanoBlock("#683640", 259, DIRECTOR_FLOOR - 23, 181, 23);
    volcanoBlock("#dd6650", 276, DIRECTOR_FLOOR - 21, 148, 6);
    volcanoBlock("#ffbe6c", 318, DIRECTOR_FLOOR - 20, 71, 3);
  }
  for (let x = 160; x < W - 140; x += 74) {
    volcanoBlock("#40303e", x, 0, 2, DIRECTOR_FLOOR);
    volcanoBlock("#684451", x, 91, 6, 116);
    if (x % 3 === 1) volcanoBlock(base ? "#8de1d6" : "#f59465", x + 10, 125, 3, 20);
  }
  if (base) {
    const windows = [[205, 143, 102, 151], [651, 143, 98, 151]];
    for (const [x, y, w, h] of windows) {
      volcanoBlock("#685561", x - 4, y - 4, w + 8, h + 8);
      volcanoBlock("#342638", x, y, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 4, y + 4, w - 8, h - 8);
      ctx.clip();
      drawLavaFall(x + w * 0.63, 24, x % 38, elapsed * 0.68);
      ctx.restore();
      for (let seam = y + 18; seam < y + h; seam += 26) volcanoBlock("#413443", x + 4, seam, w - 8, 3);
      volcanoBlock("#a78979", x, y + h - 4, w, 4);
    }
    for (const [x, w] of [[145, 95], [278, 411], [708, 108]]) {
      volcanoBlock("#776877", x, 114, w, 4);
      volcanoBlock("#554857", x, 118, w, 8);
      volcanoBlock("#80616a", x, 336, w, 6);
    }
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
      for (let row = 182; row < 198; row += 4) {
        volcanoBlock(i % 2 ? "#ac7067" : "#6fa799", 358 + i * 60, row, 12 + (row * i) % 22, 2);
      }
    }
    for (let x = 14; x < W; x += 83) {
      volcanoBlock("#302d3e", x, DIRECTOR_FLOOR + 14, 67, 8);
      volcanoBlock("#5e4d59", x + 5, DIRECTOR_FLOOR + 15, 54, 2);
      volcanoBlock("#3e3a4b", x + 40, DIRECTOR_FLOOR + 32, 4, 51);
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
  for (const { x, y } of scene.repairs) drawExpeditionKit(x, y);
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
}
