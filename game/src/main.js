// main.js — wires DARKCHART together: one canvas, one expedition, one loop.
// The frame loop advances warps and scan sweeps, drifts the worlds on their
// orbits, and repaints. In shot mode the clock is frozen so a screenshot is
// the exact frame the cartographer staged.

import { createGame, arriveAt } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { SHOTS, shotFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'meridian-1';
const mode = params.get('mode') === 'survey' ? 'survey' : 'expedition';
const shotName = shotFromQuery(window.location.search);

let state = createGame(seed, mode);
if (shotName) {
  state.shotMode = true;
  SHOTS[shotName](state);
}

const hooks = {
  restart() {
    state = createGame(seed, mode);
  },
};

attachInput(canvas, () => state, hooks);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotMode) {
    state.time += dt;
    if (state.warp) {
      state.warp.t += dt / 0.85;
      if (state.warp.t >= 1) arriveAt(state, state.warp.toId);
    }
    if (state.scanFx) {
      state.scanFx.t += dt / 0.9;
      if (state.scanFx.t >= 1) state.scanFx = null;
    }
    if (state.noticeT > 0) state.noticeT -= dt;
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
