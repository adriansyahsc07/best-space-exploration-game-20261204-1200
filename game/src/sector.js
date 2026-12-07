// sector.js — draws the Meridian Reach: 48 star systems in the dark.
// The Reach is generated from one seed, so it is the same sky for every
// cartographer who flies it: Hearth in the south-west, the Meridian Gate in
// the far north-east, six depot stations, ion storms, and 36 wonders hidden
// among roughly 120 worlds.

import { makeRng } from './rng.js';
import { STAR_HEADS, STAR_TAILS, WORLD_TAILS, WORLD_CLASSES, WONDERS } from './names.js';

export const SECTOR_W = 1600;
export const SECTOR_H = 1000;
export const SYSTEM_COUNT = 48;
export const DEPOT_COUNT = 6;

const STAR_PAINTS = [
  { name: 'white', core: '#eef4ff', glow: 'rgba(150,180,255,0.55)' },
  { name: 'gold', core: '#ffe9a8', glow: 'rgba(255,205,92,0.55)' },
  { name: 'amber', core: '#ffc98a', glow: 'rgba(255,160,80,0.5)' },
  { name: 'rose', core: '#ffb3c2', glow: 'rgba(255,120,150,0.5)' },
  { name: 'violet', core: '#d9c8ff', glow: 'rgba(170,140,255,0.55)' },
];

function starName(rng, used) {
  for (let tries = 0; tries < 60; tries++) {
    const name = rng.pick(STAR_HEADS) + rng.pick(STAR_TAILS);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return 'Unnamed ' + used.size;
}

// Positions: jittered rings around Hearth so the Reach opens up in waves —
// near systems are close together, far systems are long, thirsty jumps.
function layOutSystems(rng) {
  const home = { x: 170, y: 810 };
  const points = [home];
  const rings = [
    { count: 8, rMin: 130, rMax: 260 },
    { count: 11, rMin: 300, rMax: 480 },
    { count: 12, rMin: 520, rMax: 720 },
    { count: 10, rMin: 760, rMax: 960 },
    { count: 6, rMin: 1000, rMax: 1180 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      let placed = null;
      for (let tries = 0; tries < 80 && !placed; tries++) {
        const ang = rng.range(-0.15, Math.PI * 0.62);
        const r = rng.range(ring.rMin, ring.rMax);
        const x = home.x + Math.cos(ang) * r * 1.18;
        const y = home.y - Math.sin(ang) * r;
        if (x < 60 || x > SECTOR_W - 60 || y < 60 || y > SECTOR_H - 40) continue;
        if (points.some((p) => Math.hypot(p.x - x, p.y - y) < 108)) continue;
        placed = { x, y };
      }
      if (placed) points.push(placed);
    }
  }
  // Top up to SYSTEM_COUNT - 1 (the Gate takes the last slot) wherever fits.
  let guard = 0;
  while (points.length < SYSTEM_COUNT - 1 && guard++ < 4000) {
    const x = rng.range(80, SECTOR_W - 80);
    const y = rng.range(70, SECTOR_H - 70);
    if (points.some((p) => Math.hypot(p.x - x, p.y - y) < 104)) continue;
    points.push({ x, y });
  }
  return points;
}

export function generateSector(seed) {
  const rng = makeRng('darkchart-sector-' + seed);
  const usedNames = new Set(['Hearth', 'The Meridian Gate']);
  const points = layOutSystems(rng);

  // The Gate sits at the far end of the Reach from Hearth.
  const gatePoint = { x: SECTOR_W - 150, y: 120 };

  // Depots: spread by distance from home so a route can always be planned.
  const byDistance = points
    .map((p, i) => ({ i, d: Math.hypot(p.x - points[0].x, p.y - points[0].y) }))
    .sort((a, b) => a.d - b.d);
  const depotIdx = new Set();
  for (let k = 1; k <= DEPOT_COUNT; k++) {
    const pickAt = Math.floor((k / (DEPOT_COUNT + 1)) * byDistance.length);
    depotIdx.add(byDistance[Math.min(pickAt, byDistance.length - 1)].i);
  }

  // Wonders are dealt face-down across the sector's worlds.
  const wonderDeck = rng.shuffle(WONDERS.map((w) => w.id));

  const systems = points.map((p, i) => {
    const isHome = i === 0;
    const paint = rng.pick(STAR_PAINTS);
    const planetCount = isHome ? 3 : rng.int(1, 4);
    const planets = [];
    for (let j = 0; j < planetCount; j++) {
      const cls = rng.pick(WORLD_CLASSES);
      planets.push({
        id: i + '-' + j,
        name: '',
        classId: cls.id,
        orbit: 92 + j * 62 + rng.range(-10, 10),
        radius: cls.id === 'giant' ? rng.range(30, 40) : rng.range(13, 24),
        angle: rng.range(0, Math.PI * 2),
        speed: rng.range(0.02, 0.07) * (j % 2 === 0 ? 1 : -1),
        wonderId: null,
        scanned: false,
        scooped: false,
      });
    }
    return {
      id: i,
      name: isHome ? 'Hearth' : starName(rng, usedNames),
      x: p.x,
      y: p.y,
      paint,
      starRadius: rng.range(13, 22),
      depot: isHome || depotIdx.has(i),
      hazard: !isHome && rng.chance(0.3),
      gate: false,
      charted: isHome,
      planets,
    };
  });

  // Name the worlds now that their systems have names.
  for (const sys of systems) {
    sys.planets.forEach((pl, j) => {
      pl.name = sys.name + ' ' + ['I', 'II', 'III', 'IV'][j] + (rng.chance(0.3) ? ', ' + rng.pick(WORLD_TAILS) : '');
    });
  }

  // Deal the wonders: one per chosen world, spread across classes and range.
  const allPlanets = [];
  for (const sys of systems) for (const pl of sys.planets) allPlanets.push(pl);
  const shuffled = rng.shuffle(allPlanets);
  let dealt = 0;
  for (const pl of shuffled) {
    if (dealt >= wonderDeck.length) break;
    if (pl.classId === 'giant' && dealt % 3 !== 0) continue; // giants mostly hold fuel, not wonders
    pl.wonderId = wonderDeck[dealt++];
  }

  const gate = {
    id: SYSTEM_COUNT - 1,
    name: 'The Meridian Gate',
    x: gatePoint.x,
    y: gatePoint.y,
    paint: STAR_PAINTS[4],
    starRadius: 18,
    depot: false,
    hazard: false,
    gate: true,
    charted: false,
    planets: [
      { id: 'gate-0', name: 'The Threshold', classId: 'crystal', orbit: 120, radius: 20, angle: 0.7, speed: 0.03, wonderId: null, scanned: false, scooped: false },
      { id: 'gate-1', name: 'The Far Shore', classId: 'ocean', orbit: 196, radius: 17, angle: 2.9, speed: -0.02, wonderId: null, scanned: false, scooped: false },
    ],
  };
  systems.push(gate);

  return { systems, seed };
}

// The jump cost of a course, in fuel: distance is the whole game.
export function jumpCost(a, b, engineTier) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  const base = Math.max(4, Math.round(d / 26));
  return Math.max(2, Math.round(base * (1 - 0.15 * engineTier)));
}

export function systemById(sector, id) {
  return sector.systems.find((s) => s.id === id) || null;
}
