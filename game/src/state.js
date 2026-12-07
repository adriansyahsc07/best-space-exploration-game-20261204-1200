// state.js — the expedition itself: one ship, one atlas, three numbers that
// matter (fuel, science, hull) and a log that remembers everything found.
// Every rule of DARKCHART lives here: jumps burn fuel by distance, scanning
// a world reads what is on it, storms bite an unshielded hull, depots mend
// and fill, and the Gate opens only to a cartographer who has done the work.

import { generateSector, jumpCost, systemById } from './sector.js';
import { WONDERS } from './names.js';
import { checkMedals } from './medals.js';

export const SHIP_NAME = 'Meridian';
export const GATE_CHART_REQUIRED = 30;
export const GATE_SCIENCE_COST = 40;

export const UPGRADE_TRACKS = [
  { id: 'engine', name: 'Ion Engine', blurb: 'Each tier makes every jump 15% cheaper.' },
  { id: 'tank', name: 'Fuel Tank', blurb: 'Each tier adds 40 to the tank.' },
  { id: 'scanner', name: 'Deep Scanner', blurb: 'Tier 1 reads storms from the chart. Tier 2 reads wonders. Tier 3 reads everything.' },
  { id: 'shield', name: 'Storm Shield', blurb: 'Each tier turns aside more of an ion storm’s bite.' },
  { id: 'hold', name: 'Science Hold', blurb: 'Each tier makes every discovery worth 25% more science.' },
  { id: 'plating', name: 'Hull Plating', blurb: 'Each tier adds 25 to the hull and mends 25 now.' },
];
export const UPGRADE_COSTS = [30, 60, 110];

export function fuelCapacity(state) {
  return 100 + 40 * state.upgrades.tank;
}
export function hullCapacity(state) {
  return 100 + 25 * state.upgrades.plating;
}

export function createGame(seed, mode) {
  const sector = generateSector(seed);
  const state = {
    seed,
    mode, // 'expedition' | 'survey'
    sector,
    view: 'galaxy', // 'galaxy' | 'system'
    overlay: null, // null | 'codex' | 'upgrades' | 'help' | 'won' | 'lost'
    currentId: 0,
    selectedSystemId: null,
    selectedPlanetId: null,
    hoverSystemId: null,
    fuel: 100,
    science: 0,
    hull: 100,
    upgrades: { engine: 0, tank: 0, scanner: 0, shield: 0, hold: 0, plating: 0 },
    medals: new Set(),
    codex: new Set(),
    depotsSeen: new Set([0]),
    log: [],
    stats: {
      systemsCharted: 0, planetsScanned: 0, wondersFound: 0, lifeFound: 0,
      ruinsFound: 0, anomaliesFound: 0, fuelScooped: 0, stormsWeathered: 0,
      hullLost: 0, scienceEarned: 0, upgradesBought: 0, distanceTravelled: 0,
      depotsVisited: 1, gateReached: 0, jumps: 0,
    },
    time: 0,
    shotMode: false,
    warp: null, // {fromId, toId, t} while a jump animates
    scanFx: null, // {planetId, t} while a scan sweep plays
    notice: '',
    noticeT: 0,
    won: false,
    lost: false,
    endReason: '',
    lastMedals: [],
  };
  logLine(state, 'The atlas is blank. The ' + SHIP_NAME + ' leaves Hearth with a full tank and an empty book.');
  logLine(state, 'Chart ' + GATE_CHART_REQUIRED + ' systems, then open the Meridian Gate in the far north-east.');
  return state;
}

export function currentSystem(state) {
  return systemById(state.sector, state.currentId);
}

export function logLine(state, text) {
  state.log.unshift({ t: state.stats.jumps, text });
  if (state.log.length > 60) state.log.length = 60;
}

function announceMedals(state) {
  const won = checkMedals(state);
  if (won.length) {
    state.lastMedals = won;
    for (const m of won) logLine(state, 'MEDAL STRUCK — ' + m.name + ': ' + m.desc + '.');
  }
  return won;
}

// Plot and fly a course. Returns a message for the player.
export function travelTo(state, targetId) {
  if (state.warp || state.won || state.lost) return '';
  const from = currentSystem(state);
  const to = systemById(state.sector, targetId);
  if (!to || to.id === from.id) return '';
  const cost = jumpCost(from, to, state.upgrades.engine);
  if (cost > state.fuel) {
    state.notice = 'Not enough fuel — that course needs ' + cost + '. Scoop a gas giant or reach a depot.';
    state.noticeT = 3;
    return state.notice;
  }
  state.fuel -= cost;
  state.stats.jumps += 1;
  state.stats.distanceTravelled += Math.round(Math.hypot(to.x - from.x, to.y - from.y));
  state.warp = { fromId: from.id, toId: to.id, t: 0 };
  state.view = 'galaxy';
  state.selectedPlanetId = null;
  return '';
}

// Called by the frame loop when a warp animation completes.
export function arriveAt(state, targetId) {
  const to = systemById(state.sector, targetId);
  state.currentId = targetId;
  state.warp = null;
  const firstChart = !to.charted;
  if (firstChart) {
    to.charted = true;
    state.stats.systemsCharted += 1;
    logLine(state, 'Charted ' + to.name + ' — ' + to.planets.length + (to.planets.length === 1 ? ' world' : ' worlds') + ' inked onto the atlas.');
  }
  if (to.gate) {
    state.stats.gateReached = 1;
    logLine(state, 'The Meridian Gate turns slowly in the dark, waiting for a finished atlas.');
  }
  if (to.depot) {
    if (!state.depotsSeen.has(to.id)) {
      state.depotsSeen.add(to.id);
      state.stats.depotsVisited = state.depotsSeen.size;
    }
    const filled = fuelCapacity(state) - state.fuel;
    const mended = hullCapacity(state) - state.hull;
    state.fuel = fuelCapacity(state);
    state.hull = hullCapacity(state);
    logLine(state, 'Docked at ' + to.name + ' depot — took on ' + filled + ' fuel, patched ' + mended + ' hull.');
  }
  if (to.hazard) {
    const bite = Math.max(0, 14 - 5 * state.upgrades.shield);
    state.stats.stormsWeathered += 1;
    if (bite > 0) {
      state.hull -= bite;
      state.stats.hullLost += bite;
      logLine(state, 'Ion storm over ' + to.name + ' — the hull takes ' + bite + ' damage.');
    } else {
      logLine(state, 'Ion storm over ' + to.name + ' — the shields turn it aside like rain.');
    }
  }
  state.view = 'system';
  announceMedals(state);
  checkEnd(state);
}

// Read a world. The scan is the heart of the game: it answers.
export function scanPlanet(state, planetId) {
  const sys = currentSystem(state);
  const pl = sys.planets.find((p) => p.id === planetId);
  if (!pl || pl.scanned || state.won || state.lost) return null;
  pl.scanned = true;
  state.stats.planetsScanned += 1;
  state.scanFx = { planetId, t: 0 };
  let found = null;
  if (pl.wonderId) {
    found = WONDERS.find((w) => w.id === pl.wonderId);
    state.codex.add(found.id);
    const gain = Math.round((18 + (found.kind === 'life' ? 8 : 0)) * (1 + 0.25 * state.upgrades.hold));
    state.science += gain;
    state.stats.scienceEarned += gain;
    state.stats.wondersFound += 1;
    if (found.kind === 'life') state.stats.lifeFound += 1;
    if (found.kind === 'ruin') state.stats.ruinsFound += 1;
    if (found.kind === 'anomaly') state.stats.anomaliesFound += 1;
    logLine(state, 'DISCOVERY on ' + pl.name + ' — ' + found.name + '. +' + gain + ' science.');
  } else if (pl.classId === 'giant') {
    logLine(state, pl.name + ' scanned — a scoopable giant. Fuel waits in its upper air.');
  } else {
    const gain = Math.round(4 * (1 + 0.25 * state.upgrades.hold));
    state.science += gain;
    state.stats.scienceEarned += gain;
    logLine(state, pl.name + ' scanned — quiet world, good charts. +' + gain + ' science.');
  }
  announceMedals(state);
  return found;
}

// Drink from a gas giant: +30 fuel, once per world.
export function scoopFuel(state, planetId) {
  const sys = currentSystem(state);
  const pl = sys.planets.find((p) => p.id === planetId);
  if (!pl || pl.classId !== 'giant' || pl.scooped || state.lost) return '';
  pl.scooped = true;
  const room = fuelCapacity(state) - state.fuel;
  const gain = Math.min(30, room);
  state.fuel += gain;
  state.stats.fuelScooped += gain;
  logLine(state, 'Scooped ' + gain + ' fuel from the winds of ' + pl.name + '.');
  announceMedals(state);
  return '';
}

export function buyUpgrade(state, trackId) {
  const tier = state.upgrades[trackId];
  if (tier >= 3) return 'That track is fully fitted.';
  const cost = UPGRADE_COSTS[tier];
  if (state.science < cost) return 'Needs ' + cost + ' science — discoveries pay for refits.';
  state.science -= cost;
  state.upgrades[trackId] = tier + 1;
  state.stats.upgradesBought += 1;
  if (trackId === 'plating') state.hull = Math.min(hullCapacity(state), state.hull + 25);
  const track = UPGRADE_TRACKS.find((t) => t.id === trackId);
  logLine(state, 'Fabricator fitted ' + track.name + ' tier ' + (tier + 1) + '.');
  announceMedals(state);
  return '';
}

export function canOpenGate(state) {
  return state.stats.systemsCharted >= GATE_CHART_REQUIRED && state.science >= GATE_SCIENCE_COST;
}

export function openGate(state) {
  if (!currentSystem(state).gate || state.won) return '';
  if (!canOpenGate(state)) {
    return 'The Gate wants a finished atlas: ' + GATE_CHART_REQUIRED + ' systems charted and ' + GATE_SCIENCE_COST + ' science in hand.';
  }
  state.science -= GATE_SCIENCE_COST;
  state.won = true;
  state.overlay = 'won';
  logLine(state, 'The Meridian Gate opens. The atlas is finished, and the dark beyond is somebody else’s blank page.');
  announceMedals(state);
  return '';
}

export function checkEnd(state) {
  if (state.won || state.lost) return;
  if (state.hull <= 0) {
    state.hull = 0;
    state.lost = true;
    state.overlay = 'lost';
    state.endReason = 'The hull gave out over ' + currentSystem(state).name + '. The atlas drifts, unfinished.';
    return;
  }
  const sys = currentSystem(state);
  const canScoop = sys.planets.some((p) => p.classId === 'giant' && !p.scooped);
  const cheapest = Math.min(
    ...state.sector.systems.filter((s) => s.id !== sys.id).map((s) => jumpCost(sys, s, state.upgrades.engine)),
  );
  if (!sys.depot && !canScoop && state.fuel < cheapest) {
    state.lost = true;
    state.overlay = 'lost';
    state.endReason = 'Out of fuel over ' + sys.name + ', with no giant to scoop and no depot in reach. The Meridian waits for rescue that is not coming.';
  }
}

// What the deep scanner can see of an unvisited system, by tier.
export function scannerHint(state, sys) {
  if (sys.charted) return 'charted';
  const tier = state.upgrades.scanner;
  if (tier >= 1 && sys.hazard) return 'storm';
  if (tier >= 2 && sys.planets.some((p) => p.wonderId)) return 'wonder';
  if (tier >= 3 && sys.depot) return 'depot';
  return 'unknown';
}
