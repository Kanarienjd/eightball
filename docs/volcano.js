const VOLCANO_NAMES = { flight: "Погоня", descent: "Жерло вулкана", hound: "Трёхглавый пёс", base: "База в вулкане" };
const FLIGHT_LENGTH = 60;
const DIVE_LENGTH = 4060;
const SPEEDER_NOSE = 30;
const SPEEDER_HIT = { halfWidth: 29, halfHeight: 18 };
const FLIGHT_ROUTES = [
  { at: 0, name: "Город", sky: ["#17182e", "#494064"], far: "#393652", near: "#292940", lights: "#e5aa77" },
  { at: 12, name: "Промзона", sky: ["#17242f", "#594355"], far: "#41374a", near: "#2b2838", lights: "#f0ac71" },
  { at: 25, name: "Окраина", sky: ["#172a38", "#405b62"], far: "#344955", near: "#243b45", lights: "#e9c384" },
  { at: 38, name: "Горы", sky: ["#161e36", "#4b5369"], far: "#373f5b", near: "#252d43", lights: "#c5d5e0" },
  { at: 52, name: "Вулкан", sky: ["#291c2b", "#67404c"], far: "#513b4e", near: "#342638", lights: "#f5945e" },
];
const SPEEDER_WAVES = [
  [4, -1, 0.53], [9, 1, 0.33], [14, -1, 0.70], [16, 1, 0.41], [20, 1, 0.61], [22.5, -1, 0.29],
  [29, -1, 0.61], [34, 1, 0.46], [38, -1, 0.32], [40, 1, 0.64], [42.5, 1, 0.38],
  [45, -1, 0.57], [47, 1, 0.25], [48.5, -1, 0.70], [51, 1, 0.47], [53.5, -1, 0.38],
];
const DIVE_HAZARDS = [
  [460, "ledge", 0.29, 0.21], [750, "ledge", 0.72, 0.22], [1030, "gun", 0.20], [1260, "ledge", 0.34, 0.29],
  [1530, "beam", 0.18, 0.51], [1780, "ledge", 0.74, 0.18], [1980, "gun", 0.81], [2180, "beam", 0.82, 0.50],
  [2430, "ledge", 0.30, 0.21], [2440, "ledge", 0.75, 0.17], [2710, "gun", 0.20], [2970, "beam", 0.18, 0.52],
  [3220, "ledge", 0.72, 0.20], [3440, "gun", 0.81], [3680, "beam", 0.82, 0.51],
];
const HOUND_LINES = [
  [43, 3, [[0, 0, 55], [8, 1, 58]]],
  [39, 4, [[0, 1, 58], [4, 2, 63], [10, 0, 55]]],
  [46, 4, [[0, 2, 65], [4, 0, 58], [8, 1, 62], [12, 2, 65]]],
  [41, 4, [[0, 0, 53], [2, 1, 60], [6, 2, 65], [10, 1, 60], [12, 0, 53]]],
];
const HOUND_HEADS = [
  { x: 502, y: 223, ink: "#ff976f", dark: "#8a473e" },
  { x: 620, y: 164, ink: "#ffd080", dark: "#815344" },
  { x: 724, y: 204, ink: "#9ce5df", dark: "#537874" },
];

function makeHoundScore() {
  const score = makeBossScore(HOUND_LINES.map(([root, third, line]) =>
    [root, third, line.map(([step, , midi]) => [16 + step, midi])]), 500, 94);
  HOUND_LINES.flatMap(([, , line]) => line).forEach(([step, head], i) => {
    score.chart[i].head = head;
    score.chart[i].callStep = score.chart[i].step - 16;
    score.chart[i].window = Math.min(score.chart[i].window, 150);
  });
  return score;
}

function makeExpedition(checkpoint) {
  if (!Object.hasOwn(VOLCANO_NAMES, checkpoint)) return null;
  return {
    kind: checkpoint, elapsed: 0, depth: 0, x: checkpoint === "base" ? 123 : W * 0.46,
    y: checkpoint === "flight" ? H * 0.42 : H * 0.35,
    vx: 0, vy: 0, aim: 1, cooldown: 0, hitAt: -10, crash: null, boarding: null, nextWave: 0,
    enemies: [], bullets: [], sparks: [], usedKits: new Set(),
    hazards: DIVE_HAZARDS.map(([z, kind, x, width]) => ({ z, kind, x: x * W, w: (width || 0) * W, nextShot: 0, shots: 0 })),
  };
}

function expeditionHint(scene) {
  if (!scene || scene.crash || scene.boarding) return null;
  if (scene.kind === "flight" && scene.elapsed < 8) {
    return scene.elapsed < 2.8
      ? { title: "Набери высоту", keys: ["↑", "↓"], touchKeys: ["Вверх", "Вниз"] }
      : { title: "Стреляй назад", keys: ["J", "L"], touchKeys: ["Разворот", "Выстрел"] };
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
    setTouchLabel("touchTail", "Разворот");
  }
}

function expeditionInput(scene, code) {
  if (!state.running || scene.crash || scene.kind !== "flight") return;
  if (code === "ArrowLeft" || code === "KeyA") scene.aim = -1;
  if (code === "ArrowRight" || code === "KeyD") scene.aim = 1;
  if (code === "KeyJ") scene.aim *= -1;
  if (code === "KeyL") fireExpeditionShot(scene);
}

function expeditionAxis(negative, positive) {
  return Number(positive.some((key) => keys.has(key))) - Number(negative.some((key) => keys.has(key)));
}

function fireExpeditionShot(scene) {
  if (scene.cooldown > 0) return;
  scene.cooldown = 0.23;
  for (const spread of [-21, 21]) {
    scene.bullets.push({ x: scene.x + scene.aim * 53, y: scene.y + 5, vx: scene.aim * 710, vy: spread, friendly: true });
  }
  tone(280, 0.075, { endFrequency: 108, volume: 0.027, type: "triangle" });
}

function expeditionSparks(scene, x, y, color, count = 9) {
  for (let i = 0; i < count; i++) {
    scene.sparks.push({ x, y, vx: random(-135, 135), vy: random(-95, 95), left: random(0.13, 0.35), color });
  }
}

function expeditionDamage(scene, amount) {
  if (scene.elapsed - scene.hitAt < 0.92 || state.knockout) return;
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

function expeditionKit(scene, id, x, y) {
  if (scene.usedKits.has(id) || y < 55 || y > H + 20) return;
  if (Math.abs(scene.x - x) < 33 && Math.abs(scene.y - y) < 32 && player.hp < 100) {
    player.hp = Math.min(100, player.hp + 25);
    scene.usedKits.add(id);
    playSound("pickup");
    updateHud();
    return;
  }
  return { x, y };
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
  if (scene.elapsed >= FLIGHT_LENGTH || scene.crash) {
    if (!scene.crash) {
      scene.crash = { at: scene.elapsed, x: scene.x, y: scene.y, struck: false };
      scene.bullets.length = 0;
      scene.enemies.length = 0;
      clearInputState();
    }
    const crash = scene.crash;
    const age = scene.elapsed - crash.at;
    if (age >= 0.83 && !crash.struck) {
      crash.struck = true;
      playSound("bossFall");
      expeditionSparks(scene, scene.x, scene.y, "#ffc091", 26);
    }
    if (crash.struck) {
      const fall = age - 0.83;
      scene.x = crash.x + fall * 84;
      scene.y = crash.y + fall * fall * 194;
    }
    if (age >= 2.1) startCampaignStage({ checkpoint: "descent", hp: player.hp }, now);
    return;
  }
  scene.vx = approach(scene.vx, dx * 266, dt * 1280);
  scene.vy = approach(scene.vy, dy * 248, dt * 1220);
  scene.x = clamp(scene.x + scene.vx * dt, 125, W - 125);
  scene.y = clamp(scene.y + scene.vy * dt, 103, mobileLandscapeQuery?.matches ? H * 0.66 : H - 92);
  scene.cooldown -= dt;
  if (keys.has("KeyL")) fireExpeditionShot(scene);
  const wave = SPEEDER_WAVES[scene.nextWave];
  if (wave && scene.elapsed >= wave[0]) {
    const [, side, lane] = wave;
    scene.enemies.push({ x: side < 0 ? -55 : W + 55, y: H * lane,
      side, born: scene.elapsed, hp: scene.elapsed >= 38 ? 3 : 2, nextShot: scene.elapsed + 1.15,
      shotsLeft: scene.elapsed >= 38 ? 3 : 2 });
    scene.nextWave++;
  }
  for (const enemy of scene.enemies) {
    const age = scene.elapsed - enemy.born;
    enemy.x += -enemy.side * (age < 1.05 ? 235 : age > 5.4 ? 235 : 92) * dt;
    if (enemy.hp <= 0 || enemy.x < 34 || enemy.x > W - 34) continue;
    if (Math.abs(scene.x - enemy.x) < 48 && Math.abs(scene.y - enemy.y) < 24) expeditionDamage(scene, 10);
    if (!enemy.shotsLeft || age >= 5.6) continue;
    const vx = -enemy.side * (scene.elapsed > 38 ? 340 : 295);
    if (enemy.nextShot - scene.elapsed < 0.54 && enemy.shotVy === undefined) {
      const timeToPass = Math.max(0.27, (scene.x - enemy.x - vx * 0.19) / vx);
      const maxSlope = scene.elapsed >= 38 ? 162 : 124;
      enemy.shotVy = clamp((scene.y - enemy.y - 5) / timeToPass, -maxSlope, maxSlope);
    }
    if (scene.elapsed >= enemy.nextShot) {
      scene.bullets.push({ x: enemy.x - enemy.side * SPEEDER_NOSE, y: enemy.y + 5, vx, vy: enemy.shotVy ?? 0 });
      enemy.shotsLeft--;
      enemy.nextShot += scene.elapsed > 38 ? 1.06 : 1.5;
      enemy.shotVy = undefined;
    }
  }
  advanceExpeditionBullets(scene, dt);
  scene.enemies = scene.enemies.filter((enemy) => enemy.hp > 0 && scene.elapsed - enemy.born < 8);
  scene.kit = scene.elapsed >= 27 && scene.elapsed <= 32
    ? expeditionKit(scene, 0, W * 0.63 - (scene.elapsed - 28.5) * 92, H * 0.42) : null;
}

function advanceDescent(scene, dx, dt, now) {
  scene.depth = Math.min(DIVE_LENGTH, scene.depth + dt * 112);
  scene.vx = approach(scene.vx, dx * 292, dt * 1170);
  scene.x = clamp(scene.x + scene.vx * dt, W * 0.23, W * 0.77);
  scene.y = H * 0.36;
  if (dx) scene.aim = dx;
  for (const hazard of scene.hazards) {
    const distance = hazard.z - scene.depth;
    if (hazard.kind === "gun" && distance < 235 && distance > 59 && hazard.shots < 2 && scene.elapsed >= hazard.nextShot) {
      scene.bullets.push({ x: hazard.x, y: scene.y + distance, vx: hazard.x < W / 2 ? 132 : -132, vy: -200 });
      hazard.shots++;
      hazard.nextShot = scene.elapsed + 0.68;
    }
    if (hazard.kind === "ledge" && Math.abs(distance) < 28 && Math.abs(scene.x - hazard.x) < hazard.w / 2 + 11) {
      expeditionDamage(scene, 14);
    }
    if (hazard.kind === "beam" && distance <= 9 && distance >= -25) {
      const edge = hazard.x < W / 2 ? hazard.x : hazard.x - hazard.w;
      if (scene.x + 12 > edge && scene.x - 12 < edge + hazard.w) expeditionDamage(scene, 16);
    }
  }
  scene.kit = scene.depth < 620
    ? expeditionKit(scene, 1, W * 0.5, scene.y + 210 - scene.depth)
    : expeditionKit(scene, 2, W * 0.58, scene.y + 2840 - scene.depth);
  advanceExpeditionBullets(scene, dt);
  if (!state.knockout && scene.depth === DIVE_LENGTH) startCampaignStage({ checkpoint: "hound", hp: player.hp }, now);
}

function advanceExpeditionBullets(scene, dt) {
  for (const shot of scene.bullets) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.friendly) {
      const enemy = scene.enemies.find((e) => e.hp > 0 && Math.abs(shot.x - e.x) < SPEEDER_HIT.halfWidth &&
        Math.abs(shot.y - e.y) < SPEEDER_HIT.halfHeight);
      if (enemy) {
        enemy.hp--;
        shot.spent = true;
        expeditionSparks(scene, enemy.x, enemy.y, enemy.hp ? "#ffdf9a" : "#fc846c", enemy.hp ? 5 : 17);
      }
    } else if (Math.abs(shot.x - scene.x) < (scene.kind === "flight" ? 48 : 17) && Math.abs(shot.y - scene.y) < 22) {
      shot.spent = true;
      expeditionDamage(scene, scene.kind === "flight" ? 8 : 11);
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
  const phase = ((step % BOSS_PHRASE_STEPS) + BOSS_PHRASE_STEPS) % BOSS_PHRASE_STEPS;
  return { step, phase, call: step >= 0 && phase < 16 - 150 / boss.score.stepMs };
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

function drawFlightLandscape(index, distance) {
  const route = FLIGHT_ROUTES[index];
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  sky.addColorStop(0, route.sky[0]);
  sky.addColorStop(1, route.sky[1]);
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
  for (const [layer, speed, ink] of [[0, 0.19, route.far], [1, 0.54, route.near]]) {
    const span = index === 3 ? 194 : index === 4 ? 198 : 108;
    const offset = distance * speed;
    const first = Math.floor(offset / span);
    const ground = layer ? H * 0.87 : H * 0.76;
    volcanoBlock(ink, 0, ground, W, H - ground);
    for (let i = first - 2; i < first + W / span + 3; i++) {
      const x = i * span - offset;
      const s = ((i * 193 + 4800) % 137 + 137) % 137;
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
        volcanoShape(ink, [[0, 0], [28, -height * 0.34], [57, -height * 0.49], [span * 0.46, -height],
          [span * 0.63, -height * 0.75], [span * 0.79, -height * 0.42], [span + 14, 0]], x, ground);
        if (index === 2 && layer && s % 3 === 0) volcanoBlock(route.lights, x + 36, ground - 7, 5, 3);
        if (index === 3 && !layer) volcanoShape("#a291a0", [[0, 0], [23, -height * 0.52], [49, -height * 0.27], [28, -height * 0.2]], x + span * 0.46 - 23, ground - height * 0.48);
      }
    }
  }
  if (index === 4) {
    const x = W * 0.70 - Math.min(140, Math.max(0, distance - 52 * 130) * 0.1);
    volcanoShape("#31232f", [[-278, 158], [-153, 82], [-67, -42], [-43, -78], [31, -78], [75, -24],
      [98, 36], [184, 104], [300, 158]], x, 314);
    volcanoShape("#50333a", [[-115, 144], [-62, 16], [-44, -68], [-25, -40], [-22, 24], [7, 62]], x, 314);
    volcanoBlock("#ff986b", x - 39, 233, 68, 6);
    volcanoBlock("#e66b61", x - 15, 225, 28, 4);
    for (let i = 0; i < 9; i++) {
      const climb = (distance * 0.17 + i * 22) % 159;
      volcanoBlock(i % 3 ? "#875763" : "#ad6b6d", x + climb * 0.39 - 20, 224 - climb, 18 + climb * 0.22, 4 + climb * 0.045);
    }
  }
}

const SPEEDER_INK = {
  d: "#394450", m: "#607482", l: "#b1c2b9", r: "#823c53", o: "#cd5c60", a: "#ffa077",
  g: "#5ba2a5", f: "#a6f0dc",
};
const SPEEDER_ROWS = [
  ".......###........",
  "......#mgf#.......",
  "......#ddg#.......",
  "......#or###......",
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
    volcanoBlock("#ffe6a2", muzzleX - 4, enemy.y + 1, 8, 8);
    for (let i = 1; i < 4; i++) {
      volcanoBlock("#f2a76e", muzzleX - thrust * i * 16, enemy.y + 3 + enemy.shotVy * i * 0.051, 4, 4);
    }
  }
}

function drawFlight(scene) {
  const index = flightRoute(scene.elapsed);
  const route = FLIGHT_ROUTES[index];
  const distance = scene.elapsed * 130;
  const blend = index ? smooth01((scene.elapsed - route.at) / 2.6) : 1;
  if (blend < 1) drawFlightLandscape(index - 1, distance);
  ctx.save();
  ctx.globalAlpha = blend;
  drawFlightLandscape(index, distance);
  ctx.restore();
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
  ctx.save();
  ctx.translate(x, y);
  if (crashed) ctx.rotate((scene.elapsed - scene.crash.at - 0.83) * 0.54);
  if (scene.elapsed - scene.hitAt < 0.20) ctx.globalAlpha = 0.64;
  ctx.scale(0.60, 0.60);
  drawHelicopter(scene.elapsed * 1000, 23, 52);
  ctx.restore();
  if (!scene.crash) {
    const side = scene.aim;
    volcanoShape("#f6d79d", [[0, 0], [-9, -5], [-9, 5]], x + side * 68, y + 5, side);
    if (scene.cooldown > 0.16) volcanoBlock("#fff5c3", x + side * 53 - 6, y + 2, 12, 6);
  } else {
    const age = scene.elapsed - scene.crash.at;
    if (!crashed) {
      volcanoBlock("#23212d", W - 149, 239, 76, 8);
      volcanoBlock("#292331", W - 126, 223, 15, 17);
      volcanoBlock("#c95761", W - 126, 227, 7, 3);
      ctx.strokeStyle = "#ff907c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W - 126, 238);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      for (let i = 0; i < 8; i++) volcanoBlock(i % 2 ? "#ec8d67" : "#665167", x - i * 14, y - 14 - i * 11, 12 + i, 8 + i);
    }
    drawSceneFade(smooth01((age - 1.57) / 0.55));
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

function drawMagmaWalls(depth) {
  volcanoBlock("#231c2b", 0, 0, W, H);
  const row = Math.floor(depth / 52);
  const track = depth % 52;
  for (let i = -1; i < H / 52 + 1; i++) {
    const y = i * 52 - track;
    const seed = ((row + i) * 79 + 1130) % 91;
    const inset = 122 + seed % 42;
    const edge = W - inset;
    volcanoBlock("#452d3b", 0, y, inset, 52);
    volcanoBlock("#452d3b", edge, y, inset, 52);
    volcanoBlock("#6b3b44", 0, y + 3, inset, 4);
    volcanoBlock("#6b3b44", edge, y + 3, inset, 4);
    volcanoBlock("#51333e", 25 + seed, y + 12, 61, 31);
    volcanoBlock("#51333e", edge + 14 + seed * 0.4, y + 12, 57, 31);
    volcanoBlock("#af5149", inset - 8, y + 7, 4, 25);
    volcanoBlock("#92534e", edge + 3, y + 18, 5, 27);
    if (i % 3 === 0) {
      volcanoBlock("#6a4048", W * 0.37 + seed, y + 31, 22, 4);
      volcanoBlock("#a6534c", W * 0.61 + seed, y + 15, 5, 3);
    }
  }
}

function drawDescent(scene) {
  drawMagmaWalls(scene.depth);
  for (const hazard of scene.hazards) {
    const distance = hazard.z - scene.depth;
    const { x, w } = hazard;
    const y = scene.y + distance;
    if (y < -28 || y > H + 32) continue;
    if (hazard.kind === "ledge") {
      volcanoShape("#6b3f4a", [[-w / 2, -12], [-w * 0.12, -18], [w / 2, -11],
        [w / 2, 4], [w * 0.13, 19], [-w / 2, 15]], x, y);
      volcanoBlock("#cd775d", x - w / 2 + 5, y - 12, w - 10, 3);
    } else if (hazard.kind === "gun") {
      volcanoBlock("#171720", x - 17, y - 14, 34, 27);
      volcanoBlock("#626377", x - 12, y - 11, 25, 16);
      volcanoBlock(hazard.shots < 2 && distance < 275 ? "#ffc098" : "#984f59", x - 5, y - 19, 10, 15);
    } else {
      const from = x < W / 2 ? x : x - w;
      volcanoBlock("#814658", x - 13, y - 14, 26, 28);
      volcanoBlock("#ff958c", x - 6, y - 7, 12, 14);
      if (distance <= 9 && distance >= -25) {
        volcanoBlock("rgba(251,77,109,.42)", from, y - 7, w, 14);
        volcanoBlock("#ffc9b2", from, y - 2, w, 4);
      } else if (distance > 9 && distance < 195) {
        for (let px = from; px < from + w; px += 19) volcanoBlock("#f99097", px, y - 1, 8, 2);
      }
    }
  }
  const x = Math.round(scene.x);
  const y = Math.round(scene.y);
  const open = smooth01(scene.elapsed / 0.62);
  const sway = reducedMotionQuery?.matches ? 0 : Math.round(Math.sin(scene.elapsed * 4) * 3);
  const canopy = x - Math.round(scene.vx * 0.09);
  const attach = y - 55 + sway;
  ctx.save();
  if (scene.elapsed - scene.hitAt < 0.18) ctx.globalAlpha = 0.66;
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
  ctx.translate(x, y + sway);
  ctx.scale(0.62, 0.62);
  const w = BEAVER_STANDING.w;
  const h = BEAVER_STANDING.h;
  drawBeaver({ x: -w / 2, y: -h * 0.48, w, h, facing: scene.aim }, "air", true);
  ctx.restore();
  if (scene.depth > 3900) drawSceneFade(smooth01((scene.depth - 3900) / 160));
}

function drawVolcanoRoom(base = false, open = 0, elapsed = 0) {
  drawMagmaWalls(0);
  volcanoBlock("#322735", 132, 0, W - 264, DIRECTOR_FLOOR);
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
  if (scene.kit) {
    const { x, y } = scene.kit;
    volcanoBlock("#2b605d", x - 13, y - 10, 26, 20);
    volcanoBlock("#a8ebc7", x - 8, y - 2, 16, 4);
    volcanoBlock("#a8ebc7", x - 2, y - 8, 4, 16);
  }
  for (const shot of scene.bullets) {
    volcanoBlock(shot.friendly ? "rgba(151,252,205,.36)" : "rgba(253,105,129,.45)", shot.x - 12, shot.y - 5, 24, 10);
    volcanoBlock(shot.friendly ? "#b2ffda" : "#ffb18e", shot.x - 7, shot.y - 2, 14, 4);
  }
  for (const spark of scene.sparks) volcanoBlock(spark.color, spark.x, spark.y, 4, 4);
  if (scene.elapsed < 0.28) drawSceneFade(1 - scene.elapsed / 0.28);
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
  const nextNotes = boss.notes.filter((note) => !note.missed && !note.hit && note.hitAt - now < 640 && note.hitAt >= now - note.window);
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
    const radius = 19 + 26 * clamp(delta / 640, 0, 1);
    ctx.beginPath();
    ctx.arc(x - 22, y - 4, 19, 0, 2 * Math.PI);
    ctx.strokeStyle = ready ? "#fff4d5" : "#2a2029";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - 22, y - 4, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = HOUND_HEADS[i].ink;
    ctx.lineWidth = ready ? 6 : 3;
    ctx.stroke();
    if (ready) volcanoText("♪", x - 22, y + 3, 20, "#fff4d5");
  }
}
