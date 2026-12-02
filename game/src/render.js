// Everything the player sees: the lagoon, the skiff, the pearls and
// urchins, the HUD (score top centre, lives top left, wave top right)
// and the title / pause / game-over screens. Canvas 2D only.
import { CONFIG, waveQuota } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = CONFIG.width;
  const H = CONFIG.height;
  const C = CONFIG.colors;

  // A pre-rendered lagoon floor: soft light rays and reef silhouettes
  // that never move, so the frame budget goes to the game itself.
  const floor = document.createElement('canvas');
  floor.width = W;
  floor.height = H;
  {
    const f = floor.getContext('2d');
    const g = f.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.lagoon);
    g.addColorStop(0.55, C.reef);
    g.addColorStop(1, C.deep);
    f.fillStyle = g;
    f.fillRect(0, 0, W, H);
    f.globalAlpha = 0.05;
    f.fillStyle = '#bffcf2';
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 210;
      f.beginPath();
      f.moveTo(x, 0);
      f.lineTo(x + 70, 0);
      f.lineTo(x - 60, H);
      f.lineTo(x - 130, H);
      f.closePath();
      f.fill();
    }
    f.globalAlpha = 0.16;
    f.fillStyle = '#04202c';
    for (let i = 0; i < 14; i++) {
      const x = ((i * 173) % W) + 20;
      const h = 40 + ((i * 37) % 90);
      f.beginPath();
      f.ellipse(x, H + 10, 70, h, 0, Math.PI, Math.PI * 2);
      f.fill();
    }
    f.globalAlpha = 1;
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPearl(p, time) {
    const bob = Math.sin(p.phase) * 3;
    const y = p.y + bob;
    const col = p.golden ? C.gold : p.danger ? C.coral : C.pearl;
    const glow = ctx.createRadialGradient(p.x, y, 2, p.x, y, 36);
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = p.golden ? 0.85 : 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(p.x, y, CONFIG.pearlRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(p.x - 4, y - 5, 4, 0, Math.PI * 2);
    ctx.fill();
    if (p.danger) {
      ctx.strokeStyle = C.coral;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, y, CONFIG.pearlRadius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.golden) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, y, CONFIG.pearlRadius + 7 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawUrchin(u) {
    const pulse = 1 + Math.sin(u.pulse) * 0.08;
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.rotate(u.rot);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = C.danger;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * u.r * 0.55, Math.sin(a) * u.r * 0.55);
      ctx.lineTo(Math.cos(a) * (u.r + 10), Math.sin(a) * (u.r + 10));
      ctx.stroke();
    }
    ctx.fillStyle = '#7a1220';
    ctx.beginPath();
    ctx.arc(0, 0, u.r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.danger;
    ctx.beginPath();
    ctx.arc(0, 0, u.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd7db';
    ctx.beginPath();
    ctx.arc(-u.r * 0.2, -u.r * 0.25, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(p, world, time) {
    // Wake trail, fading behind the skiff.
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      ctx.globalAlpha = 0.28 * (1 - i / p.trail.length);
      ctx.fillStyle = C.foam;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 12 * (1 - i / p.trail.length) + 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const blink = world.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(1.35, 1.35); // Paint the skiff larger than its hitbox: it must read at contact-sheet size.
    if (blink) ctx.globalAlpha = 0.35;
    // The Lumen Skiff: a dart hull with a glowing sail.
    ctx.fillStyle = '#0b3d4d';
    ctx.strokeStyle = C.foam;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-16, -14);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-16, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = C.pearl;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    if (world.dashTimer > 0) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function heart(x, y, s, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 16, s / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-11, -6, -6, -14, 0, -7);
    ctx.bezierCurveTo(6, -14, 11, -6, 0, 5);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5d6c' : 'rgba(255,93,108,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#ffd7db';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(world) {
    // Top bar: a dark glass strip so the score is readable over any reef.
    ctx.fillStyle = 'rgba(3, 18, 28, 0.72)';
    ctx.fillRect(0, 0, W, CONFIG.hudHeight);
    ctx.fillStyle = C.foam;
    ctx.fillRect(0, CONFIG.hudHeight, W, 2);

    // Lives, top left, as hearts.
    ctx.fillStyle = C.dim;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVES', 24, 22);
    for (let i = 0; i < CONFIG.startLives; i++) {
      heart(44 + i * 34, 44, 22, i < world.lives);
    }

    // Score, top centre, big and impossible to miss.
    ctx.textAlign = 'center';
    ctx.fillStyle = C.dim;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('SCORE', W / 2, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 44);

    // Combo, right under the score while a chain holds.
    if (world.combo > 1) {
      ctx.fillStyle = world.combo >= 5 ? C.gold : C.pearl;
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText(`COMBO x${world.combo}`, W / 2, 66);
      const frac = Math.max(0, world.comboTimer / CONFIG.comboWindow);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(W / 2 - 50, 76, 100, 4);
      ctx.fillStyle = world.combo >= 5 ? C.gold : C.pearl;
      ctx.fillRect(W / 2 - 50, 76, 100 * frac, 4);
    }

    // Wave, top right, with the quota progress under it.
    ctx.textAlign = 'right';
    ctx.fillStyle = C.dim;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('WAVE', W - 24, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(String(world.wave), W - 24, 44);
    ctx.fillStyle = C.dim;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`${world.waveCollected}/${waveQuota(world.wave)} pearls`, W - 32, 66);
    // Dash readiness, bottom left.
    const ready = world.dashCooldown <= 0;
    ctx.textAlign = 'left';
    ctx.fillStyle = ready ? C.gold : 'rgba(255,215,94,0.45)';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(ready ? 'DASH READY  [SPACE / CLICK]' : 'DASH…', 24, H - 22);
    if (!ready) {
      const frac = 1 - world.dashCooldown / CONFIG.dashCooldown;
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(24, H - 14, 120, 4);
      ctx.fillStyle = C.gold;
      ctx.fillRect(24, H - 14, 120 * frac, 4);
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(3, 18, 28, 0.82)';
    rr(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = C.foam;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(world, best) {
    ctx.textAlign = 'center';
    panel(W / 2 - 380, 130, 760, 430);
    ctx.fillStyle = C.gold;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('★  A R C A D E  H A R V E S T  ★', W / 2, 182);
    ctx.fillStyle = C.pearl;
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.fillText('NEON REEF', W / 2, 262);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText('Pilot the Lumen Skiff. Collect pearls. Dodge the urchins.', W / 2, 312);
    ctx.fillStyle = C.dim;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('Chain pearls for a combo up to x8 — pearls near urchins pay 3x.', W / 2, 344);
    ctx.fillText('SPACE / CLICK dashes through urchins and shatters them (+50).', W / 2, 372);
    ctx.fillStyle = C.foam;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('WASD / ARROWS to swim   •   ENTER or CLICK to start', W / 2, 424);
    if (best > 0) {
      ctx.fillStyle = C.gold;
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(`BEST  ${best.toLocaleString('en-US')}`, W / 2, 462);
    }
    ctx.fillStyle = C.dim;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('P pause   •   M mute   •   3 lives — clear the quota to ride the next wave', W / 2, 508);
  }

  function drawGameOver(world, best) {
    ctx.fillStyle = 'rgba(4, 10, 18, 0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    panel(W / 2 - 340, 150, 680, 400);
    ctx.fillStyle = C.danger;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText('GAME OVER', W / 2, 232);
    ctx.fillStyle = C.dim;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 282);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px system-ui, sans-serif';
    ctx.fillText(world.score.toLocaleString('en-US'), W / 2, 344);
    ctx.fillStyle = C.foam;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`WAVE ${world.wave}  •  ${world.pearlsCollected} pearls  •  ${world.urchinsShattered} urchins shattered`, W / 2, 392);
    if (world.score >= best && world.score > 0) {
      ctx.fillStyle = C.gold;
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText('★ NEW BEST SCORE ★', W / 2, 432);
    } else if (best > 0) {
      ctx.fillStyle = C.dim;
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(`BEST  ${best.toLocaleString('en-US')}`, W / 2, 432);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('Press ENTER or CLICK to dive again', W / 2, 492);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 10, 18, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 52px system-ui, sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 8);
    ctx.fillStyle = C.dim;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Press P to keep swimming', W / 2, H / 2 + 32);
  }

  function draw(world, mode, best, time) {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    ctx.drawImage(floor, 0, 0);
    // Caustic shimmer: slow drifting light bands over the floor.
    ctx.globalAlpha = 0.025;
    ctx.fillStyle = '#bffcf2';
    for (let i = 0; i < 5; i++) {
      const x = ((time * 24 + i * 260) % (W + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 60, 0);
      ctx.lineTo(x - 40, H);
      ctx.lineTo(x - 100, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const p of world.pearls) drawPearl(p, time);
    for (const u of world.urchins) drawUrchin(u);
    if (mode === 'play' || mode === 'pause') drawPlayer(world.player, world, time);

    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / 1.1);
      ctx.fillStyle = f.color;
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    if (mode === 'play' || mode === 'pause') drawHud(world);
    if (world.waveBanner > 0 && (mode === 'play' || mode === 'pause')) {
      ctx.globalAlpha = Math.min(1, world.waveBanner);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.fillText(world.waveBannerText, W / 2, 170);
      ctx.globalAlpha = 1;
    }
    if (mode === 'title') { drawHud(world); drawTitle(world, best); }
    if (mode === 'over') { drawHud(world); drawGameOver(world, best); }
    if (mode === 'pause') drawPaused();
    ctx.restore();
  }

  return { draw };
}
