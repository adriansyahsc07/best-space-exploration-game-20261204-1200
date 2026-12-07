// input.js — mouse and keyboard for the survey cutter Meridian.
// Clicks land on regions the renderer registered this frame (state.ui);
// keys are the chart-table shortcuts: C codex, U upgrades, Enter flies a
// plotted course, S scans the world alongside, Esc puts a panel away.

import { travelTo, scanPlanet, scoopFuel, buyUpgrade, openGate, currentSystem } from './state.js';
import { sfx, ensureAudio } from './audio.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function hitTest(state, x, y) {
  const regions = state.ui || [];
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id;
  }
  return null;
}

function withMedalChime(state, fn) {
  const before = state.medals.size;
  const out = fn();
  if (state.medals.size > before) sfx.medal();
  return out;
}

export function dispatch(state, id, hooks) {
  if (!id) return;
  if (state.overlay === 'won' || state.overlay === 'lost') {
    if (id === 'restart') hooks.restart();
    if (id === 'close-overlay' && state.overlay === 'won') state.overlay = null;
    return;
  }
  if (state.overlay) {
    if (id === 'close-overlay') state.overlay = null;
    else if (id.startsWith('buy:')) {
      const msg = withMedalChime(state, () => buyUpgrade(state, id.slice(4)));
      if (msg) {
        state.notice = msg;
        state.noticeT = 2.6;
        sfx.denied();
      } else sfx.click();
    }
    return;
  }
  if (id.startsWith('system:')) {
    const sysId = Number(id.slice(7));
    if (sysId === state.currentId) {
      state.view = 'system';
      state.selectedPlanetId = null;
    } else {
      state.selectedSystemId = sysId;
    }
    sfx.click();
    return;
  }
  if (id.startsWith('planet:')) {
    state.selectedPlanetId = id.slice(7);
    sfx.click();
    return;
  }
  switch (id) {
    case 'fly': {
      const before = state.hull;
      const msg = withMedalChime(state, () => travelTo(state, state.selectedSystemId));
      if (state.warp) sfx.warp();
      else if (msg) {
        state.notice = msg;
        state.noticeT = 3;
        sfx.denied();
      }
      if (state.hull < before) sfx.storm();
      break;
    }
    case 'survey':
      state.view = 'system';
      state.selectedPlanetId = null;
      sfx.click();
      break;
    case 'to-chart':
    case 'toggle-view':
      state.view = state.view === 'galaxy' ? 'system' : 'galaxy';
      if (state.view === 'galaxy') state.selectedPlanetId = null;
      sfx.click();
      break;
    case 'scan': {
      const found = withMedalChime(state, () => scanPlanet(state, state.selectedPlanetId));
      if (found) sfx.discovery();
      else sfx.scan();
      break;
    }
    case 'scoop':
      withMedalChime(state, () => scoopFuel(state, state.selectedPlanetId));
      sfx.scoop();
      break;
    case 'open-gate': {
      const msg = openGate(state);
      if (state.won) sfx.gate();
      else if (msg) {
        state.notice = msg;
        state.noticeT = 3;
        sfx.denied();
      }
      break;
    }
    case 'open-codex':
      state.overlay = 'codex';
      sfx.click();
      break;
    case 'open-upgrades':
      state.overlay = 'upgrades';
      sfx.click();
      break;
    case 'open-help':
      state.overlay = 'help';
      sfx.click();
      break;
    default:
      break;
  }
}

export function attachInput(canvas, getState, hooks) {
  canvas.addEventListener('pointermove', (event) => {
    const state = getState();
    const { x, y } = canvasPoint(canvas, event);
    const id = hitTest(state, x, y);
    state.hoverSystemId = id && id.startsWith('system:') ? Number(id.slice(7)) : null;
    canvas.style.cursor = id ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const state = getState();
    const { x, y } = canvasPoint(canvas, event);
    dispatch(state, hitTest(state, x, y), hooks);
  });
  window.addEventListener('keydown', (event) => {
    ensureAudio();
    const state = getState();
    const key = event.key.toLowerCase();
    if (key === 'escape') {
      if (state.overlay && state.overlay !== 'won' && state.overlay !== 'lost') state.overlay = null;
      return;
    }
    if (state.overlay) return;
    if (key === 'c') state.overlay = 'codex';
    else if (key === 'u') state.overlay = 'upgrades';
    else if (key === 'enter' && state.view === 'galaxy' && state.selectedSystemId != null) {
      dispatch(state, 'fly', hooks);
    } else if (key === 's' && state.view === 'system' && state.selectedPlanetId) {
      dispatch(state, 'scan', hooks);
    } else if (key === 'v') {
      dispatch(state, 'toggle-view', hooks);
    }
  });
}

export function selectedPlanetOf(state) {
  const sys = currentSystem(state);
  return sys.planets.find((p) => p.id === state.selectedPlanetId) || null;
}
