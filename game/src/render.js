// Rendering: everything the player sees, drawn on one canvas. A camera follows
// the ship through the world; the HUD, the ship's log and the minimap are drawn
// in screen space on top, so a screenshot always shows the ship, the planets,
// the resources and the log together.

import { FONT, PALETTE, SHIP, SHOP, STATION, VIEW, WORLD } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, surveyedCount } from './world.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : line + ' ' + word;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function panel(ctx, x, y, w, h, radius) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius || 10);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = frac < 0.25 ? PALETTE.warn : color;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(6, w * clamp(frac, 0, 1)), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 6, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

function drawBackground(ctx, world, cam, scale) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#070b1a');
  g.addColorStop(0.55, '#04060d');
  g.addColorStop(1, '#0a0616');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.translate(-cam.x * scale, -cam.y * scale);
  ctx.scale(scale, scale);
  for (const neb of world.nebulae) {
    const grad = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    grad.addColorStop(0, neb.color + '2e');
    grad.addColorStop(1, neb.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = world.clock;
  for (const s of world.stars) {
    const par = 0.25 + s.layer * 0.35;
    const sx = ((s.x * par) % WORLD.width + WORLD.width) % WORLD.width;
    const sy = ((s.y * par) % WORLD.height + WORLD.height) % WORLD.height;
    const a = 0.45 + 0.4 * Math.sin(t * 1.3 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawStorm(ctx, world, cam, scale) {
  const s = world.storm;
  ctx.save();
  ctx.translate((s.x - cam.x) * scale, (s.y - cam.y) * scale);
  const grad = ctx.createRadialGradient(0, 0, s.r * 0.2, 0, 0, s.r * scale);
  grad.addColorStop(0, 'rgba(168, 85, 247, 0.20)');
  grad.addColorStop(0.7, 'rgba(168, 85, 247, 0.08)');
  grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, s.r * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.5)';
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, s.r * scale, world.clock * 0.15, world.clock * 0.15 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e9d5ff';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('☢ RADIATION STORM', 0, -s.r * scale - 10);
  ctx.restore();
}

function drawStation(ctx, world, cam, scale) {
  const st = world.station;
  const x = (st.x - cam.x) * scale;
  const y = (st.y - cam.y) * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, STATION.radius * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.arc(0, 0, STATION.radius * 0.55 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(0, 0, STATION.radius * 0.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const a = world.clock * 0.4 + (i * Math.PI) / 2;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * STATION.radius * scale, Math.sin(a) * STATION.radius * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('ORION GATE', 0, -STATION.radius * scale - 12);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('dock here · refuel · repair · upgrades', 0, STATION.radius * scale + 20);
  ctx.restore();
}

function drawPlanets(ctx, world, cam, scale, input) {
  const ship = world.ship;
  for (const p of world.planets) {
    const x = (p.x - cam.x) * scale;
    const y = (p.y - cam.y) * scale;
    const r = p.radius * scale;
    const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.5);
    glow.addColorStop(0, p.color + '55');
    glow.addColorStop(1, p.color + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    body.addColorStop(0, p.accent);
    body.addColorStop(0.55, p.color);
    body.addColorStop(1, '#0b1020');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 3; i += 1) {
      const yy = y - r + ((i + 0.5) * 2 * r) / 3 + Math.sin(p.phase + i) * 4;
      ctx.beginPath();
      ctx.ellipse(x, yy, r * 1.05, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (p.ring) {
      ctx.strokeStyle = p.accent + 'aa';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.moons > 0) {
      const mx = x + Math.cos(p.phase) * (r + 26);
      const my = y + Math.sin(p.phase) * (r + 26) * 0.5;
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const edge = Math.hypot(ship.x - p.x, ship.y - p.y) - p.radius;
    const range = ship.scanner ? SHIP.scanRangeUpgraded : SHIP.scanRange;
    if (!p.surveyed && edge < range) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, (p.radius + range * 0.45) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (p.scan > 0) {
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, y, (p.radius + 14) * scale, -Math.PI / 2, -Math.PI / 2 + p.scan * Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#bbf7d0';
        ctx.font = `700 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('SCANNING ' + Math.floor(p.scan * 100) + '% — hold E', x, y - r - 30);
      } else {
        ctx.fillStyle = '#bbf7d0';
        ctx.font = `700 13px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('HOLD E TO SCAN', x, y - r - 30);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText((p.surveyed ? '✓ ' : '') + p.name.toUpperCase(), x, y + r + 20);
    ctx.fillStyle = p.surveyed ? PALETTE.good : PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(p.surveyed ? 'SURVEYED · +' + p.yield + ' data' : p.kind, x, y + r + 37);
  }
  void input;
}

function drawRelics(ctx, world, cam, scale) {
  for (const relic of world.relics) {
    if (relic.taken) continue;
    const x = (relic.x - cam.x) * scale;
    const y = (relic.y - cam.y) * scale;
    const pulse = 1 + 0.18 * Math.sin(world.clock * 3 + relic.phase);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 16;
    const s = 11 * pulse;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    ctx.fillStyle = '#fde68a';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('◆ ' + relic.name.toUpperCase(), x, y - 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText('relic — fly close to recover', x, y + 30);
  }
}

function drawNodes(ctx, world, cam, scale) {
  for (const node of world.nodes) {
    if (node.taken) continue;
    const x = (node.x - cam.x) * scale;
    const y = (node.y - cam.y) * scale + Math.sin(world.clock * 1.5 + node.phase) * 4;
    if (node.kind === 'crystal') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(world.clock * 0.8 + node.phase);
      ctx.fillStyle = '#67e8f9';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, 26);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.5)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('H2', x, y + 4);
    }
  }
}

function drawAsteroids(ctx, world, cam, scale) {
  for (const rock of world.asteroids) {
    const x = (rock.x - cam.x) * scale;
    const y = (rock.y - cam.y) * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#5b6472';
    ctx.strokeStyle = '#8a94a6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < rock.verts.length; i += 1) {
      const a = (i / rock.verts.length) * Math.PI * 2;
      const rr = rock.r * rock.verts[i] * scale;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, world, cam, scale) {
  const ship = world.ship;
  const x = (ship.x - cam.x) * scale;
  const y = (ship.y - cam.y) * scale;
  if (ship.invulnerable > 0 && Math.floor(world.clock * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 8;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.95)');
    grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ship.shield) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBeacon(ctx, world, cam, scale, beacon) {
  if (!beacon) return;
  const x = (beacon.x - cam.x) * scale;
  const y = (beacon.y - cam.y) * scale;
  const ship = world.ship;
  const sx = (ship.x - cam.x) * scale;
  const sy = (ship.y - cam.y) * scale;
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
  ctx.setLineDash([4, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 10 + 2 * Math.sin(world.clock * 4), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('NAV', x, y - 16);
}

function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function drawHud(ctx, world) {
  const ship = world.ship;
  panel(ctx, 0, 0, VIEW.width, 56, 0);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('◆ STARLIGHT SURVEY', 16, 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('SS Astraea · Veridia system', 16, 40);
  bar(ctx, 268, 14, 150, 15, ship.fuel / 100, PALETTE.fuel, 'FUEL', Math.floor(ship.fuel) + '%');
  bar(ctx, 268, 34, 150, 15, ship.hull / 100, PALETTE.hull, 'HULL', Math.floor(ship.hull) + '%');
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = PALETTE.credit;
  ctx.fillText('◈ ' + ship.credits + ' cr', 440, 29);
  ctx.fillStyle = PALETTE.data;
  ctx.fillText('◆ ' + ship.data + ' data', 540, 29);
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('◆ ' + ship.minerals + ' minerals', 660, 29);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('◆ ' + ship.relics + '/3 relics', 800, 29);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText('Surveyed ' + surveyedCount(world) + '/6', 1090, 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('T+' + formatClock(world.clock), 1090, 40);
  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('SCORE ' + world.score, 1252, 29);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawLog(ctx, world) {
  const x = 972;
  const y = 68;
  const w = 292;
  const h = 296;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText("SHIP'S LOG — WHAT WAS FOUND", x + 12, y + 20);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 30);
  ctx.lineTo(x + w - 12, y + 30);
  ctx.stroke();
  ctx.font = `12px ${FONT}`;
  let cy = y + 48;
  const tones = { info: '#cbd5e1', good: '#86efac', bad: '#fca5a5' };
  for (const entry of world.log) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('T+' + formatClock(entry.t), x + 12, cy);
    ctx.fillStyle = tones[entry.tone] || tones.info;
    const lines = wrapText(ctx, entry.text, w - 78);
    for (const line of lines.slice(0, 3)) {
      ctx.fillText(line, x + 64, cy);
      cy += 15;
    }
    cy += 4;
    if (cy > y + h - 12) break;
  }
  if (world.log.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('No discoveries yet. Fly out there.', x + 12, y + 52);
  }
}

function drawMinimap(ctx, world) {
  const x = 16;
  const y = 556;
  const w = 216;
  const h = 148;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x + 10, y + 18);
  const mx = x + 10;
  const my = y + 26;
  const mw = w - 20;
  const mh = h - 36;
  const px = (wx) => mx + (wx / WORLD.width) * mw;
  const py = (wy) => my + (wy / WORLD.height) * mh;
  ctx.fillStyle = 'rgba(125, 211, 252, 0.12)';
  ctx.beginPath();
  ctx.arc(px(world.storm.x), py(world.storm.y), 12, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#4ade80' : p.color;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.surveyed ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (p.surveyed) {
      ctx.strokeStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const relic of world.relics) {
    if (relic.taken) continue;
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px(relic.x) - 3, py(relic.y) - 3, 6, 6);
  }
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(px(world.station.x), py(world.station.y), 4, 0, Math.PI * 2);
  ctx.fill();
  const ship = world.ship;
  ctx.save();
  ctx.translate(px(ship.x), py(ship.y));
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -4);
  ctx.lineTo(-5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHints(ctx, world) {
  ctx.fillStyle = 'rgba(232, 241, 255, 0.75)';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  const hint = world.docked
    ? 'Docked at Orion Gate — press 1–5 to buy, or fly out to keep exploring'
    : 'W thrust · A/D steer · S brake · click to set a nav beacon · E hold to scan · P pause · M mute';
  ctx.fillText(hint, VIEW.width / 2, VIEW.height - 12);
}

function drawShop(ctx, world) {
  if (!world.docked) return;
  const x = 400;
  const y = 500;
  const w = 480;
  const h = 30 + SHOP.length * 26 + 12;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('ORION GATE — SUPPLY & UPGRADES   (credits: ' + world.ship.credits + ')', x + 14, y + 20);
  ctx.font = `13px ${FONT}`;
  for (let i = 0; i < SHOP.length; i += 1) {
    const item = SHOP[i];
    const owned = (item.key === 'engine' && world.ship.engine) ||
      (item.key === 'scanner' && world.ship.scanner) ||
      (item.key === 'shield' && world.ship.shield);
    const cy = y + 46 + i * 26;
    ctx.fillStyle = owned ? PALETTE.good : PALETTE.text;
    ctx.fillText('[' + (i + 1) + '] ' + item.name + ' — ' + item.desc, x + 14, cy);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? PALETTE.good : world.ship.credits >= item.price ? PALETTE.credit : PALETTE.warn;
    ctx.fillText(owned ? 'OWNED' : item.price + ' cr', x + w - 14, cy);
    ctx.textAlign = 'left';
  }
}

function centerBox(ctx, w, h) {
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 14);
  return { x, y };
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const box = centerBox(ctx, 640, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText('◆ STARLIGHT SURVEY', VIEW.width / 2, box.y + 66);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('Chart the uncharted Veridia system', VIEW.width / 2, box.y + 100);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  const lines = [
    'Survey all 6 planets — fly close and hold E to scan each one.',
    'Recover 3 lost relics, harvest crystals and gas, and mind your fuel and hull.',
    'Dock at Orion Gate to refuel, repair, and buy upgrades.',
    'Beware the asteroid belt and the drifting radiation storm.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, box.y + 140 + i * 24));
  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('W thrust · A/D steer · S brake · click = nav beacon · E scan · P pause', VIEW.width / 2, box.y + 258);
  const pulse = 0.65 + 0.35 * Math.sin(world.clock * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.good;
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText('— CLICK OR PRESS ENTER TO LAUNCH —', VIEW.width / 2, box.y + 306);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Best survey score: ' + (world.best || 0) + '  ·  a fresh seeded system every run  ·  plays offline', VIEW.width / 2, box.y + 348);
  ctx.textAlign = 'left';
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(2, 4, 12, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const box = centerBox(ctx, 420, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.width / 2, box.y + 62);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT}`;
  ctx.fillText('P or Esc to resume · R to restart', VIEW.width / 2, box.y + 100);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(4, 20, 10, 0.62)' : 'rgba(24, 4, 8, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const box = centerBox(ctx, 660, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.good : PALETTE.warn;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(won ? '★ SURVEY COMPLETE ★' : '× EXPEDITION LOST', VIEW.width / 2, box.y + 64);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${FONT}`;
  ctx.fillText(world.endReason, VIEW.width / 2, box.y + 98);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  const stats = [
    'Planets surveyed: ' + surveyedCount(world) + ' / 6      Relics: ' + world.ship.relics + ' / 3',
    'Survey data: ' + world.ship.data + '      Minerals: ' + world.ship.minerals + '      Credits: ' + world.ship.credits,
    'Hull: ' + Math.floor(world.ship.hull) + '%      Fuel: ' + Math.floor(world.ship.fuel) + '%      Time: T+' + formatClock(world.clock),
  ];
  stats.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, box.y + 140 + i * 26));
  ctx.fillStyle = '#fbbf24';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('FINAL SCORE: ' + world.score, VIEW.width / 2, box.y + 240);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Best survey score: ' + Math.max(world.best || 0, world.score), VIEW.width / 2, box.y + 272);
  const pulse = 0.65 + 0.35 * Math.sin(world.clock * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.good;
  ctx.font = `800 17px ${FONT}`;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW.width / 2, box.y + 316);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

/** The camera: centred on the ship, clamped so it never leaves the system. */
export function cameraFor(world, scale) {
  const vw = VIEW.width / scale;
  const vh = VIEW.height / scale;
  return {
    x: clamp(world.ship.x - vw / 2, 0, Math.max(0, WORLD.width - vw)),
    y: clamp(world.ship.y - vh / 2, 0, Math.max(0, WORLD.height - vh)),
  };
}

/** Draw one frame. `beacon` is the nav beacon in world coordinates, if any. */
export function render(ctx, world, beacon) {
  const scale = 1;
  const cam = cameraFor(world, scale);
  drawBackground(ctx, world, cam, scale);
  drawStorm(ctx, world, cam, scale);
  drawStation(ctx, world, cam, scale);
  drawPlanets(ctx, world, cam, scale);
  drawRelics(ctx, world, cam, scale);
  drawNodes(ctx, world, cam, scale);
  drawAsteroids(ctx, world, cam, scale);
  drawShip(ctx, world, cam, scale);
  drawBeacon(ctx, world, cam, scale, beacon);
  drawHud(ctx, world);
  drawLog(ctx, world);
  drawMinimap(ctx, world);
  drawHints(ctx, world);
  drawShop(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_PAUSE) drawPause(ctx);
  else if (world.screen === SCREEN_WIN) drawEnd(ctx, world, true);
  else if (world.screen === SCREEN_OVER) drawEnd(ctx, world, false);
  void SCREEN_PLAY;
}
