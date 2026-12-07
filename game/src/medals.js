// medals.js — the 24 expedition medals of the Cartographers' Guild.
// A medal is struck the moment its condition first holds; checkMedals is
// called after every action and returns the medals newly won, so the game
// can announce them as they land.

export const MEDAL_DEFS = [
  { id: 'first-light', name: 'First Light', desc: 'Chart your first new system', test: (s) => s.stats.systemsCharted >= 1 },
  { id: 'pathfinder', name: 'Pathfinder', desc: 'Chart 10 systems', test: (s) => s.stats.systemsCharted >= 10 },
  { id: 'cartographer', name: 'Cartographer', desc: 'Chart 25 systems', test: (s) => s.stats.systemsCharted >= 25 },
  { id: 'atlas-complete', name: 'The Whole Atlas', desc: 'Chart all 48 systems', test: (s) => s.stats.systemsCharted >= 47 },
  { id: 'first-page', name: 'First Page', desc: 'Enter your first wonder in the codex', test: (s) => s.stats.wondersFound >= 1 },
  { id: 'codex-keeper', name: 'Codex Keeper', desc: 'Enter 12 wonders in the codex', test: (s) => s.stats.wondersFound >= 12 },
  { id: 'living-archive', name: 'The Living Archive', desc: 'Enter 24 wonders in the codex', test: (s) => s.stats.wondersFound >= 24 },
  { id: 'all-wonders', name: 'Nothing Left Blank', desc: 'Enter all 36 wonders in the codex', test: (s) => s.stats.wondersFound >= 36 },
  { id: 'first-contact', name: 'First Contact', desc: 'Find a living wonder', test: (s) => s.stats.lifeFound >= 1 },
  { id: 'xenophile', name: 'Xenophile', desc: 'Find 5 living wonders', test: (s) => s.stats.lifeFound >= 5 },
  { id: 'ruin-reader', name: 'Ruin Reader', desc: 'Read 4 ruins of the ones who came before', test: (s) => s.stats.ruinsFound >= 4 },
  { id: 'signal-hunter', name: 'Signal Hunter', desc: 'Log 4 anomalies', test: (s) => s.stats.anomaliesFound >= 4 },
  { id: 'world-walker', name: 'World Walker', desc: 'Scan 30 worlds', test: (s) => s.stats.planetsScanned >= 30 },
  { id: 'census-taker', name: 'Census Taker', desc: 'Scan 75 worlds', test: (s) => s.stats.planetsScanned >= 75 },
  { id: 'fuel-baron', name: 'Fuel Baron', desc: 'Scoop 100 fuel from gas giants', test: (s) => s.stats.fuelScooped >= 100 },
  { id: 'storm-rider', name: 'Storm Rider', desc: 'Come through 4 ion storms', test: (s) => s.stats.stormsWeathered >= 4 },
  { id: 'untouched', name: 'Untouched', desc: 'Chart 15 systems without a scratch on the hull', test: (s) => s.stats.systemsCharted >= 15 && s.stats.hullLost === 0 },
  { id: 'deep-pocket', name: 'Deep Pocket', desc: 'Earn 300 science over the expedition', test: (s) => s.stats.scienceEarned >= 300 },
  { id: 'master-builder', name: 'Master Builder', desc: 'Fit 8 upgrades to the Meridian', test: (s) => s.stats.upgradesBought >= 8 },
  { id: 'fully-refit', name: 'Fully Refit', desc: 'Max out any upgrade track', test: (s) => Object.values(s.upgrades).some((t) => t >= 3) },
  { id: 'long-road', name: 'The Long Road', desc: 'Travel 6,000 units of dark', test: (s) => s.stats.distanceTravelled >= 6000 },
  { id: 'depot-friend', name: 'Friend of Depots', desc: 'Dock at 4 different depot stations', test: (s) => s.stats.depotsVisited >= 4 },
  { id: 'gatekeeper', name: 'Gatekeeper', desc: 'Reach the Meridian Gate', test: (s) => s.stats.gateReached >= 1 },
  { id: 'through-the-gate', name: 'Through the Gate', desc: 'Open the Meridian Gate and finish the atlas', test: (s) => s.won === true },
];

export function checkMedals(state) {
  const won = [];
  for (const def of MEDAL_DEFS) {
    if (state.medals.has(def.id)) continue;
    let ok = false;
    try {
      ok = def.test(state);
    } catch {
      ok = false;
    }
    if (ok) {
      state.medals.add(def.id);
      won.push(def);
    }
  }
  return won;
}
