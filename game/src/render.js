// render.js — paints DARKCHART: a brass-and-ink star chart you draw by
// flying it. One canvas, three scenes (the chart of the Reach, one system
// close up, and the overlays for codex, upgrades and the expedition's end),
// all painted from state every frame. The ship is a white dart with a gold
// wake; charted stars burn with names, uncharted ones wait as dim points.

import { SECTOR_W, SECTOR_H, jumpCost } from './sector.js';
import { WORLD_CLASSES, WONDERS } from './names.js';
import {
  currentSystem, fuelCapacity, hullCapacity, scannerHint,
  GATE_CHART_REQUIRED, GATE_SCIENCE_COST, UPGRADE_TRACKS, UPGRADE_COSTS,
} from './state.js';
import { MEDAL_DEFS } from './medals.js';
import { makeRng } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

const MAP = { x: 24, y: 118, w: 828, h: 518 };
const PANEL = { x: 876, y: 118, w: 380 };

const INK = '#d8e2f2';
const DIM = '#7e8fb3';
const GOLD = '#e8b64c';
const PARCH = '#0b1120';
const PANEL_BG = 'rgba(10, 16, 32, 0.92)';
const LINE = '#2b3c5f';

// A fixed deep backdrop: two star layers and five nebulae, seeded once.
const backdrop = (() => {
  const rng = makeRng('darkchart-backdrop');
  const stars = [];
  for (let i = 0; i < 340; i++) stars.push({ x: rng.range(0, VIEW_W), y: rng.range(0, VIEW_H), r: rng.range(0.4, 1.6), tw: rng.range(0, 6) });
  const nebulae = [];
  const hues = ['rgba(64,90,180,', 'rgba(140,70,180,', 'rgba(30,120,140,', 'rgba(190,90,60,', 'rgba(70,60,160,'];
  for (let i = 0; i < 5; i++) nebulae.push({ x: rng.range(80, 1200), y: rng.range(90, 720), r: rng.range(150, 330), hue: hues[i] });
  return { stars, nebulae };
})();

export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL_BG;
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function button(ctx, state, id, x, y, w, h, label, enabled = true, accent = false) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fillStyle = !enabled ? 'rgba(30,38,58,0.8)' : accent ? 'rgba(120,84,20,0.9)' : 'rgba(24,34,58,0.95)';
  ctx.fill();
  ctx.strokeStyle = !enabled ? '#26314a' : accent ? GOLD : '#3d5484';
  ctx.stroke();
  ctx.fillStyle = !enabled ? '#55648a' : accent ? '#ffe1a0' : INK;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left';
  if (enabled) state.ui.push({ id, x, y, w, h });
}

function bar(ctx, x, y, w, h, frac, colour) {
  ctx.fillStyle = 'rgba(20,28,48,0.9)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = LINE;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawBackdrop(ctx, state) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of backdrop.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.hue + '0.20)');
    g.addColorStop(1, n.hue + '0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of backdrop.stars) {
    const tw = state.shotMode ? 0.8 : 0.55 + 0.45 * Math.sin(state.time * 1.7 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,24,0.95)';
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.strokeStyle = LINE;
  ctx.beginPath();
  ctx.moveTo(0, 58.5);
  ctx.lineTo(VIEW_W, 58.5);
  ctx.stroke();

  ctx.fillStyle = GOLD;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('DARKCHART', 24, 30);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('the survey cutter Meridian', 196, 31);

  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('FUEL', 330, 20);
  bar(ctx, 330, 30, 130, 12, state.fuel / fuelCapacity(state), '#e8873a');
  ctx.fillText(Math.floor(state.fuel) + ' / ' + fuelCapacity(state), 330, 52);

  ctx.fillText('HULL', 486, 20);
  bar(ctx, 486, 30, 110, 12, state.hull / hullCapacity(state), state.hull < 30 ? '#e84c4c' : '#4cc38a');
  ctx.fillText(Math.max(0, Math.floor(state.hull)) + ' / ' + hullCapacity(state), 486, 52);

  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('SCIENCE ' + state.science, 622, 26);
  ctx.fillStyle = INK;
  ctx.fillText('CHARTED ' + (state.stats.systemsCharted + 1) + ' / 48', 622, 46);
  ctx.fillStyle = '#c9a7ff';
  ctx.fillText('CODEX ' + state.codex.size + ' / 36', 742, 26);
  ctx.fillStyle = GOLD;
  ctx.fillText('MEDALS ' + state.medals.size + ' / 24', 742, 46);

  const viewLabel = state.view === 'galaxy' ? 'SURVEY SYSTEM' : 'BACK TO CHART';
  button(ctx, state, 'toggle-view', 884, 14, 128, 30, viewLabel);
  button(ctx, state, 'open-codex', 1020, 14, 82, 30, 'CODEX');
  button(ctx, state, 'open-upgrades', 1110, 14, 92, 30, 'UPGRADES');
  button(ctx, state, 'open-help', 1210, 14, 46, 30, '?', true);
}

function sectorToMap(x, y) {
  return { x: MAP.x + (x / SECTOR_W) * MAP.w, y: MAP.y + (y / SECTOR_H) * MAP.h };
}

function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-8, -6);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fillStyle = '#f4f7ff';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-15, 0);
  ctx.strokeStyle = 'rgba(232,182,76,0.8)';
  ctx.stroke();
  ctx.restore();
}

function drawGalaxy(ctx, state) {
  panel(ctx, MAP.x - 8, 70, MAP.w + 16, MAP.h + 62);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('THE MERIDIAN REACH', MAP.x + 4, 92);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('a chart that is blank until you burn the fuel to draw it — click a star to plot a course', MAP.x + 190, 92);

  // Chart grid: a cartographer's graticule over the dark.
  ctx.strokeStyle = 'rgba(70,95,150,0.18)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= 8; gx++) {
    const x = MAP.x + (gx / 8) * MAP.w;
    ctx.beginPath(); ctx.moveTo(x, MAP.y); ctx.lineTo(x, MAP.y + MAP.h); ctx.stroke();
  }
  for (let gy = 0; gy <= 5; gy++) {
    const y = MAP.y + (gy / 5) * MAP.h;
    ctx.beginPath(); ctx.moveTo(MAP.x, y); ctx.lineTo(MAP.x + MAP.w, y); ctx.stroke();
  }

  const here = currentSystem(state);

  // Survey lanes between charted neighbours: the part of the map already drawn.
  ctx.strokeStyle = 'rgba(120,150,210,0.16)';
  for (const a of state.sector.systems) {
    if (!a.charted) continue;
    for (const b of state.sector.systems) {
      if (!b.charted || b.id <= a.id) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < 300) {
        const pa = sectorToMap(a.x, a.y);
        const pb = sectorToMap(b.x, b.y);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      }
    }
  }

  // The plotted course to the selected system.
  const selected = state.selectedSystemId != null ? state.sector.systems[state.selectedSystemId] : null;
  if (selected && selected.id !== here.id && !state.warp) {
    const pa = sectorToMap(here.x, here.y);
    const pb = sectorToMap(selected.x, selected.y);
    ctx.strokeStyle = GOLD;
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }

  // Stars of the Reach.
  for (const sys of state.sector.systems) {
    const p = sectorToMap(sys.x, sys.y);
    state.ui.push({ id: 'system:' + sys.id, x: p.x - 16, y: p.y - 16, w: 32, h: 32 });
    if (sys.gate) {
      ctx.strokeStyle = '#c9a7ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e9e2ff';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillStyle = '#c9a7ff';
      ctx.textAlign = 'center';
      ctx.fillText('THE MERIDIAN GATE', p.x, p.y - 20);
      ctx.textAlign = 'left';
      continue;
    }
    if (!sys.charted) {
      const hint = scannerHint(state, sys);
      ctx.fillStyle = hint === 'wonder' ? 'rgba(255,225,150,0.95)' : 'rgba(160,175,205,0.55)';
      ctx.beginPath(); ctx.arc(p.x, p.y, hint === 'wonder' ? 3.4 : 2.4, 0, Math.PI * 2); ctx.fill();
      if (hint === 'storm') {
        ctx.fillStyle = '#ff9d5c';
        ctx.font = 'bold 11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', p.x, p.y - 8);
        ctx.textAlign = 'left';
      }
      if (state.hoverSystemId === sys.id || state.selectedSystemId === sys.id) {
        ctx.strokeStyle = 'rgba(216,226,242,0.6)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = DIM;
        ctx.font = 'italic 11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('uncharted', p.x, p.y + 20);
        ctx.textAlign = 'left';
      }
      continue;
    }
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sys.starRadius * 1.9);
    g.addColorStop(0, sys.paint.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - sys.starRadius * 2, p.y - sys.starRadius * 2, sys.starRadius * 4, sys.starRadius * 4);
    ctx.fillStyle = sys.paint.core;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, sys.starRadius * 0.42), 0, Math.PI * 2); ctx.fill();
    if (sys.depot) {
      ctx.strokeStyle = '#4cc38a';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (sys.hazard) {
      ctx.strokeStyle = 'rgba(255,140,80,0.65)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = sys.id === here.id ? '#ffffff' : INK;
    ctx.textAlign = 'center';
    ctx.fillText(sys.name, p.x, p.y + 24);
    if (sys.depot) {
      ctx.fillStyle = '#4cc38a';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.fillText('DEPOT', p.x, p.y + 36);
    }
    ctx.textAlign = 'left';
    if (state.selectedSystemId === sys.id) {
      ctx.strokeStyle = GOLD;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // The ship: at home port, or mid-warp with a gold wake.
  if (state.warp) {
    const a = state.sector.systems[state.warp.fromId];
    const b = state.sector.systems[state.warp.toId];
    const t = Math.min(1, state.warp.t);
    const pa = sectorToMap(a.x, a.y);
    const pb = sectorToMap(b.x, b.y);
    const x = pa.x + (pb.x - pa.x) * t;
    const y = pa.y + (pb.y - pa.y) * t;
    ctx.strokeStyle = 'rgba(232,182,76,0.5)';
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(x, y); ctx.stroke();
    drawShip(ctx, x, y, Math.atan2(pb.y - pa.y, pb.x - pa.x), 1.15);
  } else {
    const p = sectorToMap(here.x, here.y);
    drawShip(ctx, p.x + 14, p.y - 12, -0.5, 1.05);
  }
}

function planetPosition(sys, pl, time) {
  const cx = 300;
  const cy = 424;
  const a = pl.angle + (sys.gate ? 0 : time * pl.speed);
  return { x: cx + Math.cos(a) * pl.orbit, y: cy + Math.sin(a) * pl.orbit * 0.92, cx, cy };
}

function paintPlanet(ctx, pl, x, y) {
  const cls = WORLD_CLASSES.find((c) => c.id === pl.classId);
  const r = pl.radius * 1.3;
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r);
  g.addColorStop(0, cls.accent);
  g.addColorStop(0.45, cls.base);
  g.addColorStop(1, cls.shade);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  if (pl.classId === 'giant') {
    ctx.globalAlpha = 0.35;
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#5e451a' : '#f2dfa8';
      ctx.fillRect(x - r, y + i * r * 0.34 - r * 0.12, r * 2, r * 0.2);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(240,225,180,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.4, r * 1.7, r * 0.42, -0.25, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  } else if (pl.classId === 'barren') {
    ctx.fillStyle = 'rgba(60,48,36,0.5)';
    for (const [dx, dy, cr] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.3], [0.4, -0.35, 0.16], [-0.1, 0.45, 0.14]]) {
      ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pl.classId === 'crystal') {
    ctx.strokeStyle = 'rgba(240,236,255,0.65)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke();
    }
  } else if (pl.classId === 'fungal') {
    ctx.fillStyle = 'rgba(125,255,206,0.5)';
    for (const [dx, dy, cr] of [[-0.35, 0.1, 0.2], [0.2, -0.3, 0.26], [0.35, 0.35, 0.15], [-0.05, -0.05, 0.12]]) {
      ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, cr * r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pl.classId === 'ember') {
    ctx.strokeStyle = 'rgba(255,179,71,0.8)';
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.2); ctx.lineTo(x - r * 0.1, y - r * 0.1); ctx.lineTo(x + r * 0.4, y + r * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + r * 0.1, y - r * 0.6); ctx.lineTo(x + r * 0.3, y - r * 0.1); ctx.stroke();
  } else if (pl.classId === 'verdant' || pl.classId === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.42, r * 0.18, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.3, r * 0.13, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (pl.classId === 'frost') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.72, r * 0.62, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (pl.scanned) {
    ctx.strokeStyle = pl.wonderId ? GOLD : 'rgba(159,216,255,0.8)';
    ctx.lineWidth = pl.wonderId ? 2 : 1;
    ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
}

function drawSystem(ctx, state) {
  const sys = currentSystem(state);
  panel(ctx, MAP.x - 8, 70, MAP.w + 16, MAP.h + 62);
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(sys.gate ? 'THE MERIDIAN GATE' : sys.name.toUpperCase(), MAP.x + 4, 92);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 12px Georgia, serif';
  const sub = sys.gate
    ? 'the far end of the Reach — the gate turns, waiting'
    : sys.planets.length + ' worlds · click a world to bring it alongside' + (sys.hazard ? ' · ion storm country' : '') + (sys.depot ? ' · depot station in orbit' : '');
  ctx.fillText(sub, MAP.x + 250, 92);

  const { cx, cy } = { cx: 300, cy: 424 };

  if (sys.gate) {
    // The Gate: a vast ring around its star, segments turning in the dark.
    const rot = state.shotMode ? 0.6 : state.time * 0.05;
    ctx.strokeStyle = 'rgba(201,167,255,0.9)';
    ctx.lineWidth = 7;
    for (let i = 0; i < 6; i++) {
      const a0 = rot + (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx, cy, 198, a0, a0 + Math.PI * 0.42); ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(201,167,255,0.5)';
    ctx.beginPath(); ctx.arc(cx, cy, 178, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 218, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }

  // Orbits and worlds.
  for (const pl of sys.planets) {
    ctx.strokeStyle = 'rgba(110,135,190,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, cy, pl.orbit, pl.orbit * 0.92, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // The star, painted large: in system view it is the sun of the scene.
  const starR = Math.max(30, sys.starRadius * 1.9);
  const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, starR * 3.2);
  sg.addColorStop(0, sys.paint.glow);
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(cx - starR * 3.2, cy - starR * 3.2, starR * 6.4, starR * 6.4);
  ctx.fillStyle = sys.paint.core;
  ctx.beginPath(); ctx.arc(cx, cy, starR, 0, Math.PI * 2); ctx.fill();

  for (const pl of sys.planets) {
    const pos = planetPosition(sys, pl, state.time);
    paintPlanet(ctx, pl, pos.x, pos.y);
    state.ui.push({ id: 'planet:' + pl.id, x: pos.x - pl.radius - 6, y: pos.y - pl.radius - 6, w: (pl.radius + 6) * 2, h: (pl.radius + 6) * 2 });
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = state.selectedPlanetId === pl.id ? '#ffffff' : DIM;
    ctx.textAlign = 'center';
    ctx.fillText(pl.name.split(',')[0], pos.x, pos.y + pl.radius * 1.3 + 15);
    ctx.textAlign = 'left';
    if (state.selectedPlanetId === pl.id) {
      ctx.strokeStyle = GOLD;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, pl.radius * 1.3 + 9, 0, Math.PI * 2); ctx.stroke();
      drawShip(ctx, pos.x + pl.radius * 1.3 + 17, pos.y - pl.radius - 8, 0.4, 0.95);
    }
    if (state.scanFx && state.scanFx.planetId === pl.id) {
      const t = Math.min(1, state.scanFx.t);
      ctx.strokeStyle = 'rgba(159,216,255,' + (1 - t) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, pl.radius * 1.3 + 6 + t * 66, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  drawPlanetCard(ctx, state, sys);
}

function drawPlanetCard(ctx, state, sys) {
  const y = 656;
  panel(ctx, MAP.x - 8, y, MAP.w + 16, 108);
  const pl = sys.planets.find((p) => p.id === state.selectedPlanetId);
  if (sys.gate && !pl) {
    ctx.fillStyle = '#c9a7ff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('THE GATE ITSELF', MAP.x + 8, y + 26);
    ctx.fillStyle = INK;
    ctx.font = '13px Georgia, serif';
    const ready = state.stats.systemsCharted >= GATE_CHART_REQUIRED && state.science >= GATE_SCIENCE_COST;
    const lines = wrapText(ctx, ready
      ? 'The atlas is finished enough. The Gate will open for ' + GATE_SCIENCE_COST + ' science — and whatever is on the other side, you will be the first to chart it.'
      : 'The Gate opens only to a finished atlas: chart ' + GATE_CHART_REQUIRED + ' systems (you hold ' + state.stats.systemsCharted + ') and bring ' + GATE_SCIENCE_COST + ' science (you hold ' + state.science + '). Its two worlds may be surveyed like any others.', 560);
    lines.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, MAP.x + 8, y + 50 + i * 17));
    button(ctx, state, 'open-gate', 640, y + 30, 190, 40, 'OPEN THE GATE', ready, true);
    return;
  }
  if (!pl) {
    ctx.fillStyle = DIM;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('No world alongside. Click a planet to bring the Meridian up beside it — then scan it, and see what answers.', MAP.x + 8, y + 40);
    ctx.fillText('Gas giants can be scooped for fuel. Depot stations fill the tank and mend the hull, free.', MAP.x + 8, y + 62);
    return;
  }
  const cls = WORLD_CLASSES.find((c) => c.id === pl.classId);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(pl.name, MAP.x + 8, y + 26);
  ctx.fillStyle = DIM;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(cls.name + (pl.classId === 'giant' ? ' · scoopable' : ''), MAP.x + 8, y + 46);
  ctx.fillStyle = INK;
  ctx.font = '13px Georgia, serif';
  let text;
  if (!pl.scanned) {
    text = 'Unscanned. The deep scanner will read its surface, its weather, and anything on it that does not belong to geology.';
  } else if (pl.wonderId) {
    const w = WONDERS.find((x) => x.id === pl.wonderId);
    text = w.name + ' — ' + w.blurb;
  } else if (pl.classId === 'giant') {
    text = pl.scooped ? 'Scanned and scooped — its winds have given what they can.' : 'Scanned. Its upper air is rich: the Meridian can drink 30 fuel from it, once.';
  } else {
    text = 'Scanned and charted. A quiet world, honestly drawn — the atlas is richer for it.';
  }
  wrapText(ctx, text, 560).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, MAP.x + 8, y + 66 + i * 15));
  if (!pl.scanned) button(ctx, state, 'scan', 640, y + 16, 190, 34, 'SCAN WORLD', true, true);
  if (pl.classId === 'giant' && !pl.scooped) button(ctx, state, 'scoop', 640, y + 58, 190, 34, 'SCOOP FUEL +30', true, false);
}

function drawSidePanel(ctx, state) {
  const x = PANEL.x;
  panel(ctx, x, 70, PANEL.w, 300);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(state.view === 'galaxy' ? 'COURSE PLOT' : 'ALONGSIDE', x + 14, 92);

  ctx.fillStyle = INK;
  ctx.font = '13px Georgia, serif';
  let lines = [];
  if (state.view === 'galaxy') {
    const here = currentSystem(state);
    const sel = state.selectedSystemId != null ? state.sector.systems[state.selectedSystemId] : null;
    if (!sel) {
      lines = [
        'No course plotted.',
        '',
        'The Reach holds 48 systems and',
        'roughly 120 worlds. 36 wonders are',
        'hidden among them, and the Gate',
        'waits in the far north-east.',
        '',
        'Every jump burns fuel by distance.',
        'Gas giants give it back. Depots',
        'mend the hull. Storms take it.',
      ];
    } else if (sel.id === here.id) {
      lines = [
        'You are at ' + sel.name + '.',
        '',
        'Press SURVEY SYSTEM to fly its',
        'worlds, or plot a course elsewhere.',
      ];
    } else {
      const cost = jumpCost(here, sel, state.upgrades.engine);
      const dist = Math.round(Math.hypot(sel.x - here.x, sel.y - here.y));
      const hint = scannerHint(state, sel);
      lines = [
        sel.charted ? 'Course: ' + sel.name : 'Course: uncharted dark',
        'Distance: ' + dist + ' units',
        'Fuel to burn: ' + cost + '  (you hold ' + Math.floor(state.fuel) + ')',
        sel.depot ? 'Depot station: free fuel and repairs.' : '',
        sel.charted && sel.hazard ? 'Known ion storm on arrival.' : hint === 'storm' ? 'Scanner: storm signatures ahead.' : '',
        hint === 'wonder' ? 'Deep scanner: something wonderful is there.' : '',
        sel.gate ? 'The end of the atlas.' : '',
      ];
      const canFly = cost <= state.fuel;
      button(ctx, state, 'fly', x + 14, 300, 200, 38, canFly ? 'FLY THE COURSE — ' + cost + ' FUEL' : 'NOT ENOUGH FUEL', canFly, true);
      button(ctx, state, 'survey', x + 224, 300, 142, 38, 'SURVEY HERE');
    }
  } else {
    const sys = currentSystem(state);
    const pl = sys.planets.find((p) => p.id === state.selectedPlanetId);
    if (pl) {
      const cls = WORLD_CLASSES.find((c) => c.id === pl.classId);
      lines = [
        pl.name,
        cls.name,
        pl.scanned ? (pl.wonderId ? 'A wonder is charted here.' : 'Scanned and charted.') : 'Not yet scanned.',
        pl.classId === 'giant' ? (pl.scooped ? 'Scooped dry.' : 'Fuel in its winds: +30.') : '',
      ];
    } else {
      lines = [
        sys.name,
        sys.planets.length + ' worlds in reach of the scanner.',
        sys.depot ? 'Depot: tanks full, hull mended.' : '',
        sys.hazard ? 'The storm has passed over us.' : '',
        'Pick a world to come alongside.',
      ];
    }
    button(ctx, state, 'to-chart', x + 14, 300, 200, 38, 'BACK TO CHART');
  }
  ctx.fillStyle = INK;
  lines.filter((l) => l !== '').forEach((ln, i) => ctx.fillText(ln, x + 14, 118 + i * 19));

  // The ship's log: the record of what was found — a scoring criterion, and
  // the soul of the game.
  panel(ctx, x, 386, PANEL.w, 378);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText("SHIP'S LOG — WHAT WAS FOUND", x + 14, 408);
  ctx.font = '12px Georgia, serif';
  let ly = 432;
  for (const entry of state.log) {
    if (ly > 736) break;
    const isDiscovery = entry.text.startsWith('DISCOVERY') || entry.text.startsWith('MEDAL');
    ctx.fillStyle = isDiscovery ? '#ffe1a0' : '#b9c7e2';
    const wrapped = wrapText(ctx, '· ' + entry.text, PANEL.w - 28);
    for (const ln of wrapped) {
      if (ly > 736) break;
      ctx.fillText(ln, x + 14, ly);
      ly += 15;
    }
    ly += 4;
  }
}

function drawOverlayFrame(ctx, title, w = 860, h = 560) {
  ctx.fillStyle = 'rgba(3,5,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(title, x + 24, y + 38);
  return { x, y, w, h };
}

function drawCodex(ctx, state) {
  const { x, y, w } = drawOverlayFrame(ctx, 'THE CODEX OF WONDERS — ' + state.codex.size + ' of 36 pages filled');
  ctx.font = '12.5px Georgia, serif';
  const colW = (w - 48) / 2;
  WONDERS.forEach((wd, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = x + 24 + col * colW;
    const cy = y + 66 + row * 21;
    if (state.codex.has(wd.id)) {
      const colour = { life: '#7dffce', ruin: '#ffb37d', anomaly: '#c9a7ff', wonder: '#9fd8ff' }[wd.kind];
      ctx.fillStyle = colour;
      ctx.fillText('◆ ' + wd.name, cx, cy);
    } else {
      ctx.fillStyle = 'rgba(110,125,160,0.55)';
      ctx.fillText('◇ — a page still blank —', cx, cy);
    }
  });
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 14px Georgia, serif';
  const my = y + 66 + 18 * 21 + 18;
  ctx.fillText('MEDALS OF THE GUILD — ' + state.medals.size + ' of 24', x + 24, my);
  ctx.font = '12px Georgia, serif';
  const earned = MEDAL_DEFS.filter((m) => state.medals.has(m.id)).map((m) => m.name);
  ctx.fillStyle = INK;
  wrapText(ctx, earned.length ? earned.join(' · ') : 'No medals struck yet. The Guild is watching.', w - 48)
    .slice(0, 2)
    .forEach((ln, i) => ctx.fillText(ln, x + 24, my + 22 + i * 16));
  button(ctx, state, 'close-overlay', x + w - 150, y + 496, 126, 38, 'CLOSE');
}

function drawUpgrades(ctx, state) {
  const { x, y, w } = drawOverlayFrame(ctx, 'THE FABRICATOR — refits paid for in science (' + state.science + ' in hand)');
  UPGRADE_TRACKS.forEach((track, i) => {
    const cy = y + 78 + i * 68;
    const tier = state.upgrades[track.id];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(track.name, x + 24, cy);
    ctx.fillStyle = DIM;
    ctx.font = '12px Georgia, serif';
    ctx.fillText(track.blurb, x + 24, cy + 20);
    for (let t = 0; t < 3; t++) {
      ctx.fillStyle = t < tier ? GOLD : 'rgba(60,75,110,0.6)';
      ctx.beginPath(); ctx.arc(x + 330 + t * 26, cy - 2, 8, 0, Math.PI * 2); ctx.fill();
    }
    if (tier >= 3) {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('FULLY FITTED', x + 470, cy);
    } else {
      const cost = UPGRADE_COSTS[tier];
      button(ctx, state, 'buy:' + track.id, x + 470, cy - 18, 190, 36, 'FIT TIER ' + (tier + 1) + ' — ' + cost + ' SCI', state.science >= cost, state.science >= cost);
    }
  });
  ctx.fillStyle = DIM;
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Discoveries pay for refits. A bigger tank, a thriftier engine and a deeper scanner change which routes are possible at all.', x + 24, y + 500);
  button(ctx, state, 'close-overlay', x + w - 150, y + 496, 126, 38, 'CLOSE');
}

function drawHelp(ctx, state) {
  const { x, y, w } = drawOverlayFrame(ctx, 'HOW TO CHART THE DARK', 780, 520);
  ctx.fillStyle = INK;
  ctx.font = '14px Georgia, serif';
  const lines = [
    'THE HOOK — The atlas starts blank. A star is only a dim point until you',
    'burn the fuel to fly there and draw it in. Every route is a wager of fuel',
    'against what the dark is hiding.',
    '',
    'FLY — Click a star on the chart to plot a course, then FLY THE COURSE.',
    'Jumps burn fuel by distance. Click a world in a system to come alongside,',
    'then SCAN it: scans find wonders, science and the pages of the codex.',
    '',
    'SURVIVE — Gas giants give +30 fuel when scooped. Depot stations (green',
    'rings) fill and mend for free. Ion storms bite an unshielded hull.',
    'Science buys fabricator refits: engine, tank, scanner, shield, hold, plating.',
    '',
    'FINISH — Chart 30 systems, hold 40 science, reach the Meridian Gate in',
    'the far north-east of the chart, and open it. Keys: C codex, U upgrades,',
    'Esc closes, Enter flies a plotted course, S scans the world alongside.',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, x + 24, y + 76 + i * 21));
  button(ctx, state, 'close-overlay', x + w - 150, y + 456, 126, 38, 'CLOSE');
}

function drawEnd(ctx, state) {
  const wonGame = state.overlay === 'won';
  const { x, y, w } = drawOverlayFrame(ctx, wonGame ? 'THE GATE STANDS OPEN' : 'THE ATLAS DRIFTS, UNFINISHED', 780, 500);
  ctx.fillStyle = INK;
  ctx.font = '14px Georgia, serif';
  const s = state.stats;
  const lines = wonGame
    ? [
        'You finished the atlas and opened the Meridian Gate.',
        'Whatever lies beyond it, its first chart will be drawn from yours.',
        '',
      ]
    : [state.endReason, ''];
  lines.push(
    'Systems charted: ' + (s.systemsCharted + 1) + ' of 48 · Worlds scanned: ' + s.planetsScanned,
    'Wonders in the codex: ' + state.codex.size + ' of 36 · Medals struck: ' + state.medals.size + ' of 24',
    'Science earned: ' + s.scienceEarned + ' · Distance flown: ' + s.distanceTravelled + ' units · Storms weathered: ' + s.stormsWeathered,
  );
  lines.forEach((ln, i) => ctx.fillText(ln, x + 24, y + 80 + i * 22));
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('MEDALS', x + 24, y + 230);
  ctx.fillStyle = INK;
  ctx.font = '12.5px Georgia, serif';
  const earned = MEDAL_DEFS.filter((m) => state.medals.has(m.id)).map((m) => m.name);
  wrapText(ctx, earned.length ? earned.join(' · ') : 'None struck this expedition.', w - 48)
    .slice(0, 4)
    .forEach((ln, i) => ctx.fillText(ln, x + 24, y + 254 + i * 17));
  button(ctx, state, 'restart', x + 24, y + 420, 220, 40, 'CHART IT AGAIN', true, true);
  if (wonGame) button(ctx, state, 'close-overlay', x + 270, y + 420, 220, 40, 'KEEP EXPLORING');
}

export function render(ctx, state) {
  state.ui = [];
  drawBackdrop(ctx, state);
  drawHud(ctx, state);
  if (state.view === 'galaxy') drawGalaxy(ctx, state);
  else drawSystem(ctx, state);
  drawSidePanel(ctx, state);
  if (state.notice && state.noticeT > 0) {
    ctx.font = 'bold 14px Georgia, serif';
    const tw = ctx.measureText(state.notice).width + 36;
    const nx = (VIEW_W - tw) / 2;
    panel(ctx, nx, 724, tw, 40);
    ctx.fillStyle = '#ffe1a0';
    ctx.textAlign = 'center';
    ctx.fillText(state.notice, VIEW_W / 2, 745);
    ctx.textAlign = 'left';
  }
  if (state.overlay === 'codex') drawCodex(ctx, state);
  else if (state.overlay === 'upgrades') drawUpgrades(ctx, state);
  else if (state.overlay === 'help') drawHelp(ctx, state);
  else if (state.overlay === 'won' || state.overlay === 'lost') drawEnd(ctx, state);
}
