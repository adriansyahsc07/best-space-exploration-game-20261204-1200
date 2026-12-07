// shots.js — stages the four screenshots from the game's own state.
// Each shot is a real expedition moment, frozen: the chart half-drawn with a
// course plotted, a wonder answering the scanner, the Gate ready to open,
// and the codex with its pages filling. Nothing is composited; the renderer
// paints exactly what a player would see.

import { WONDERS } from './names.js';
import { checkMedals } from './medals.js';
import { logLine } from './state.js';

function byDistanceFromHome(state) {
  const home = state.sector.systems[0];
  return state.sector.systems
    .filter((s) => !s.gate)
    .slice()
    .sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y));
}

// Chart the n nearest systems and scan a spread of their worlds, crediting
// the codex with the wonders actually dealt to those worlds.
function flyOut(state, chartCount, scanEvery) {
  const ordered = byDistanceFromHome(state);
  let scanned = 0;
  ordered.forEach((sys, idx) => {
    if (idx === 0 || idx > chartCount) return;
    sys.charted = true;
    state.stats.systemsCharted += 1;
    sys.planets.forEach((pl, j) => {
      if ((idx + j) % scanEvery === 0) {
        pl.scanned = true;
        scanned += 1;
        state.stats.planetsScanned += 1;
        if (pl.wonderId) {
          state.codex.add(pl.wonderId);
          const w = WONDERS.find((x) => x.id === pl.wonderId);
          state.stats.wondersFound += 1;
          if (w.kind === 'life') state.stats.lifeFound += 1;
          if (w.kind === 'ruin') state.stats.ruinsFound += 1;
          if (w.kind === 'anomaly') state.stats.anomaliesFound += 1;
        }
      }
    });
  });
  return scanned;
}

function settleStats(state, science, fuel) {
  state.science = science;
  state.stats.scienceEarned = science + 90;
  state.fuel = fuel;
  checkMedals(state);
}

// Shot 1 (the cover): the chart half-drawn, a course plotted into the dark.
export function shotChart(state) {
  flyOut(state, 13, 2);
  settleStats(state, 86, 64);
  state.upgrades.scanner = 2;
  state.upgrades.engine = 1;
  state.stats.upgradesBought = 3;
  state.stats.distanceTravelled = 2350;
  state.stats.depotsVisited = 2;
  checkMedals(state);
  const ordered = byDistanceFromHome(state);
  state.currentId = ordered[6].id;
  state.selectedSystemId = ordered[17].id;
  state.log = [
    { t: 9, text: 'Charted ' + ordered[6].name + ' — its worlds inked onto the atlas.' },
    { t: 8, text: 'DISCOVERY on ' + ordered[4].name + ' II — a wonder entered in the codex.' },
    { t: 7, text: 'Scooped 30 fuel from the winds of a gas giant.' },
    { t: 6, text: 'Deep scanner fitted, tier 2 — the chart now confesses where wonders wait.' },
    { t: 5, text: 'Course plotted into the dark — the deep scanner swears something wonderful is there.' },
  ];
  state.time = 3.2;
}

// Shot 2: alongside a ringed giant's neighbour, the scanner's answer landing.
export function shotScan(state) {
  flyOut(state, 9, 3);
  // Find a charted system holding a wonder world and go there.
  const ordered = byDistanceFromHome(state);
  let host = null;
  let wonderPlanet = null;
  for (const sys of ordered) {
    if (sys.id === 0) continue; // not home: the discovery must feel far away
    const wp = sys.planets.find((p) => p.wonderId);
    if (sys.charted && wp && sys.planets.length >= 3) {
      host = sys;
      wonderPlanet = wp;
      break;
    }
  }
  if (!host) {
    for (const sys of ordered) {
      if (sys.id === 0) continue;
      const wp = sys.planets.find((p) => p.wonderId);
      if (sys.charted && wp) {
        host = sys;
        wonderPlanet = wp;
        break;
      }
    }
  }
  if (!host) {
    host = ordered[5];
    wonderPlanet = host.planets[0];
  }
  state.currentId = host.id;
  state.view = 'system';
  wonderPlanet.scanned = true;
  if (wonderPlanet.wonderId && !state.codex.has(wonderPlanet.wonderId)) {
    state.codex.add(wonderPlanet.wonderId);
    state.stats.wondersFound += 1;
  }
  state.selectedPlanetId = wonderPlanet.id;
  state.scanFx = { planetId: wonderPlanet.id, t: 0.35 };
  settleStats(state, 112, 71);
  state.stats.distanceTravelled = 1740;
  checkMedals(state);
  const w = WONDERS.find((x) => x.id === wonderPlanet.wonderId);
  state.log = [
    { t: 6, text: 'DISCOVERY on ' + wonderPlanet.name + ' — ' + (w ? w.name : 'a wonder') + '.' },
    { t: 5, text: 'The scanner answers: this world was worth the fuel.' },
    { t: 4, text: 'Charted ' + host.name + ' and brought the Meridian alongside.' },
  ];
  state.time = 17.0;
}

// Shot 3: at the Gate, atlas finished enough, the ring turning.
export function shotGate(state) {
  flyOut(state, 34, 3);
  const gate = state.sector.systems.find((s) => s.gate);
  gate.charted = true;
  state.currentId = gate.id;
  state.view = 'system';
  state.selectedPlanetId = null;
  state.stats.gateReached = 1;
  settleStats(state, 65, 58);
  state.stats.distanceTravelled = 6900;
  state.stats.depotsVisited = 4;
  state.stats.stormsWeathered = 3;
  checkMedals(state);
  state.log = [
    { t: 21, text: 'The Meridian Gate turns slowly in the dark, waiting for a finished atlas.' },
    { t: 20, text: 'Charted 34 systems — the atlas is finished enough.' },
    { t: 19, text: 'Ion storm weathered on the last long jump north-east.' },
  ];
  state.time = 7.4;
}

// Shot 4: the codex open over the chart, pages filling, medals struck.
export function shotCodex(state) {
  shotChart(state);
  flyOut(state, 26, 1);
  settleStats(state, 148, 52);
  state.stats.distanceTravelled = 3980;
  state.stats.depotsVisited = 3;
  state.stats.stormsWeathered = 2;
  checkMedals(state);
  state.overlay = 'codex';
  state.time = 4.2;
}

export const SHOTS = { chart: shotChart, scan: shotScan, gate: shotGate, codex: shotCodex };

export function shotFromQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  return shot && SHOTS[shot] ? shot : null;
}
