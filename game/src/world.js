// The reef itself: pearls to collect, urchins to dodge, waves that
// escalate, and the combo that pays for risk. No drawing here —
// render.js paints whatever this module reports.
import { CONFIG, waveQuota, urchinCount, urchinSpeed } from './config.js';

export function createWorld(random) {
  const W = CONFIG.width;
  const H = CONFIG.height;
  const top = CONFIG.hudHeight + 8;

  const world = {
    player: { x: W / 2, y: H / 2 + 60, vx: 0, vy: 0, angle: -Math.PI / 2, trail: [] },
    pearls: [],
    urchins: [],
    particles: [],
    floats: [],
    wave: 1,
    waveCollected: 0,
    score: 0,
    lives: CONFIG.startLives,
    combo: 0,
    comboTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: { x: 0, y: -1 },
    invuln: 0,
    shake: 0,
    waveBanner: 0,
    waveBannerText: '',
    goldenUp: false,
    pearlsCollected: 0,
    urchinsShattered: 0,
    time: 0,
    over: false,
  };

  function farFromPlayer(x, y, min) {
    const dx = x - world.player.x;
    const dy = y - world.player.y;
    return Math.hypot(dx, dy) > min;
  }

  function spawnPearl(danger) {
    for (let tries = 0; tries < 24; tries++) {
      const x = random.range(40, W - 40);
      const y = random.range(top + 30, H - 40);
      if (!farFromPlayer(x, y, 90)) continue;
      let nearUrchin = false;
      for (const u of world.urchins) {
        if (Math.hypot(u.x - x, u.y - y) < 110) { nearUrchin = true; break; }
      }
      // Danger pearls only count when they really sit near a threat:
      // the risk is visible, so the bonus is earned, not free.
      if (danger && !nearUrchin) continue;
      if (!danger && nearUrchin && random.next() < 0.7) continue;
      world.pearls.push({
        x, y,
        golden: false,
        danger,
        phase: random.range(0, Math.PI * 2),
        bob: random.range(0.6, 1.4),
        value: danger ? CONFIG.pearlBase * CONFIG.dangerBonus : CONFIG.pearlBase,
      });
      return;
    }
  }

  function spawnUrchin() {
    const edge = Math.floor(random.next() * 4);
    let x, y;
    if (edge === 0) { x = random.range(40, W - 40); y = top + 20; }
    else if (edge === 1) { x = random.range(40, W - 40); y = H - 20; }
    else if (edge === 2) { x = 30; y = random.range(top + 20, H - 20); }
    else { x = W - 30; y = random.range(top + 20, H - 20); }
    const speed = urchinSpeed(world.wave) * random.range(0.75, 1.25);
    const angle = random.range(0, Math.PI * 2);
    world.urchins.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: CONFIG.urchinRadius * random.range(0.85, 1.25),
      spin: random.range(-2.4, 2.4),
      rot: random.range(0, Math.PI * 2),
      pulse: random.range(0, Math.PI * 2),
    });
  }

  function spawnGolden() {
    const x = random.range(120, W - 120);
    const y = random.range(top + 60, H - 120);
    world.pearls.push({
      x, y, golden: true, danger: false,
      phase: 0, bob: 1, value: CONFIG.goldenValue,
    });
    world.goldenUp = true;
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = random.range(0, Math.PI * 2);
      const s = random.range(speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: random.range(0.35, 0.8), max: 0.8,
        size: random.range(2, 5), color,
      });
    }
  }

  function floatText(x, y, text, color) {
    world.floats.push({ x, y, text, color, life: 1.1 });
  }

  function startWave(wave) {
    world.wave = wave;
    world.waveCollected = 0;
    world.pearls = [];
    world.urchins = [];
    world.goldenUp = false;
    const n = urchinCount(wave);
    for (let i = 0; i < n; i++) spawnUrchin();
    for (let i = 0; i < CONFIG.pearlTarget; i++) spawnPearl(false);
    if (wave % 5 === 0) spawnGolden();
    world.waveBanner = 2.2;
    world.waveBannerText = wave % 5 === 0 ? `WAVE ${wave} — SURGE!` : `WAVE ${wave}`;
  }

  function reset() {
    world.player.x = W / 2;
    world.player.y = H / 2 + 60;
    world.player.vx = 0;
    world.player.vy = 0;
    world.player.trail = [];
    world.particles = [];
    world.floats = [];
    world.score = 0;
    world.lives = CONFIG.startLives;
    world.combo = 0;
    world.comboTimer = 0;
    world.dashTimer = 0;
    world.dashCooldown = 0;
    world.invuln = 0;
    world.shake = 0;
    world.time = 0;
    world.over = false;
    world.pearlsCollected = 0;
    world.urchinsShattered = 0;
    startWave(1);
    world.waveBannerText = 'WAVE 1 — COLLECT THE PEARLS';
  }

  function loseLife(events) {
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.invuln = CONFIG.hitInvuln;
    world.shake = 14;
    burst(world.player.x, world.player.y, CONFIG.danger, 26, 260);
    events.push('hit');
    if (world.lives <= 0) {
      world.over = true;
      events.push('over');
    }
  }

  // One fixed step. Returns event names the loop turns into sound.
  function update(dt, axis, wantDash) {
    const events = [];
    world.time += dt;
    if (world.waveBanner > 0) world.waveBanner -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
    if (world.invuln > 0) world.invuln -= dt;
    if (world.dashCooldown > 0) world.dashCooldown -= dt;
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }

    const p = world.player;
    if (world.dashTimer > 0) {
      world.dashTimer -= dt;
      p.vx = world.dashDir.x * CONFIG.dashSpeed;
      p.vy = world.dashDir.y * CONFIG.dashSpeed;
    } else {
      p.vx += axis.x * CONFIG.playerAccel * dt;
      p.vy += axis.y * CONFIG.playerAccel * dt;
      const damp = Math.exp(-CONFIG.playerFriction * dt);
      p.vx *= damp;
      p.vy *= damp;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > CONFIG.playerSpeed) {
        p.vx = (p.vx / sp) * CONFIG.playerSpeed;
        p.vy = (p.vy / sp) * CONFIG.playerSpeed;
      }
    }
    if (wantDash && world.dashCooldown <= 0 && world.dashTimer <= 0) {
      let dx = axis.x;
      let dy = axis.y;
      if (!axis.active) { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
      const len = Math.hypot(dx, dy) || 1;
      world.dashDir = { x: dx / len, y: dy / len };
      world.dashTimer = CONFIG.dashTime;
      world.dashCooldown = CONFIG.dashCooldown;
      world.invuln = Math.max(world.invuln, CONFIG.dashInvuln);
      burst(p.x, p.y, CONFIG.foam, 10, 180);
      events.push('dash');
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(24, Math.min(W - 24, p.x));
    p.y = Math.max(top + 14, Math.min(H - 24, p.y));
    if (Math.hypot(p.vx, p.vy) > 40) p.angle = Math.atan2(p.vy, p.vx);
    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.pop();

    // Pearls bob and drift slowly; urchins bounce off the reef walls.
    for (const pearl of world.pearls) pearl.phase += dt * pearl.bob * 2;
    for (const u of world.urchins) {
      u.x += u.vx * dt;
      u.y += u.vy * dt;
      u.rot += u.spin * dt;
      u.pulse += dt * 3;
      if (u.x < 26 + u.r) { u.x = 26 + u.r; u.vx = Math.abs(u.vx); }
      if (u.x > W - 26 - u.r) { u.x = W - 26 - u.r; u.vx = -Math.abs(u.vx); }
      if (u.y < top + 16 + u.r) { u.y = top + 16 + u.r; u.vy = Math.abs(u.vy); }
      if (u.y > H - 26 - u.r) { u.y = H - 26 - u.r; u.vy = -Math.abs(u.vy); }
    }

    // Collect pearls: the combo climbs while the chain holds, and the
    // multiplier is what turns a good run into a great score.
    for (let i = world.pearls.length - 1; i >= 0; i--) {
      const pearl = world.pearls[i];
      const d = Math.hypot(pearl.x - p.x, pearl.y - p.y);
      if (d < CONFIG.playerRadius + CONFIG.pearlRadius + 4) {
        world.pearls.splice(i, 1);
        world.combo = Math.min(CONFIG.comboMax, world.combo + 1);
        world.comboTimer = CONFIG.comboWindow;
        const gained = pearl.value * world.combo;
        world.score += gained;
        world.pearlsCollected += 1;
        world.waveCollected += 1;
        burst(pearl.x, pearl.y, pearl.golden ? CONFIG.gold : CONFIG.pearl, pearl.golden ? 30 : 14, 220);
        floatText(pearl.x, pearl.y - 18, `+${gained}`, pearl.golden ? CONFIG.gold : CONFIG.pearl);
        events.push(pearl.golden ? 'golden' : 'collect');
        if (pearl.golden) world.goldenUp = false;
        // Keep the reef stocked; a few fresh pearls are always danger
        // pearls, sitting close to urchins for the brave.
        spawnPearl(false);
        if (random.next() < 0.35) spawnPearl(true);
        if (world.waveCollected >= waveQuota(world.wave)) {
          const cleared = world.wave;
          events.push('waveclear');
          world.score += 100 * cleared;
          startWave(cleared + 1);
          break; // startWave replaced the pearl list; stop this pass here.
        }
      }
    }

    // Urchins: a dash shatters them, a touch costs a life.
    for (let i = world.urchins.length - 1; i >= 0; i--) {
      const u = world.urchins[i];
      const d = Math.hypot(u.x - p.x, u.y - p.y);
      if (d < CONFIG.playerRadius + u.r - 4) {
        if (world.dashTimer > 0) {
          world.urchins.splice(i, 1);
          world.score += 50;
          world.urchinsShattered += 1;
          burst(u.x, u.y, CONFIG.coral, 22, 300);
          floatText(u.x, u.y - 16, '+50 SHATTER', CONFIG.coral);
          events.push('shatter');
          spawnUrchin();
        } else if (world.invuln <= 0) {
          loseLife(events);
          if (world.over) return events;
        }
      }
    }

    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      if (pt.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.floats.length - 1; i >= 0; i--) {
      const f = world.floats[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) world.floats.splice(i, 1);
    }
    return events;
  }

  reset();
  return { world, reset, update, startWave };
}
