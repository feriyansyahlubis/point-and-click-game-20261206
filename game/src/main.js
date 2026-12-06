// main.js — bootstrap: canvas, loop, shot mode, and a built-in self-test.
// ?shot=1..4 renders one deterministic frame for screenshots.
// ?selftest=1 plays the whole game through code and reports PASS/FAIL in the DOM.

import { VIEW_H, VIEW_W } from './config.js';
import { freshState } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';
import { endingGrade, ropePull } from './world.js';
import { defaultUse, hotspotsFor } from './world.js';
import { openDialogue, advanceDialogue } from './dialogue.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
const selftest = params.get('selftest') === '1';

let state = freshState();
const game = { state };
const audio = createAudio();
const input = attachInput(canvas, game, audio, restart);
// Debug hook: lets a play-test (or a curious player) inspect the live state.
window.__game = game;

function restart() {
  game.state = freshState();
  game.state.screen = 'play';
  status('Game dimulai lagi.');
}

function status(text) {
  if (statusEl) statusEl.textContent = text;
}

// ---- deterministic shot mode ----
let fixedNow = null;
if (shotParam) {
  const n = Number(shotParam);
  applyShot(state, Number.isInteger(n) && n >= 1 && n <= 4 ? n : 1);
  fixedNow = 2.0; // one fixed animation phase, so the frame never varies
  state.grade = state.grade || null;
  render(ctx, state, fixedNow);
  window.__shotDone = true;
}

// ---- self-test: play the whole game through the real action functions ----
if (selftest) {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  try {
    state.screen = 'play';
    const now = 1000;
    const byId = (scene, id) => hotspotsFor(scene).find((h) => h.id === id);

    // 0. First meeting: Bram introduces the quest and hints at the bread.
    const s0 = freshState();
    s0.screen = 'play';
    defaultUse(s0, byId('square', 'bram'), now);
    check('first meeting introduces the quest', s0.dialogue.lines[0].includes('Fajar sudah lewat'));
    check('first meeting hints at the bread', s0.dialogue.lines[1].includes('roti hangat'));

    // 1. Take the bread, feed Bram (kind path), open the chest.
    defaultUse(state, byId('square', 'basket'), now);
    check('bread in inventory', state.inventory.includes('bread'));
    state.selectedItem = 'bread';
    defaultUse(state, byId('square', 'bram'), now);
    check('bram remembers kindness', state.flags.gaveBread === true);
    check('sequence known from bram', state.flags.sequenceKnown === true);
    advanceDialogue(state); advanceDialogue(state); advanceDialogue(state); advanceDialogue(state);
    check('dialogue closes', state.dialogue === null);
    defaultUse(state, byId('square', 'chest'), now);
    check('key + oil in inventory', state.inventory.includes('key') && state.inventory.includes('oil'));
    advanceDialogue(state); advanceDialogue(state);

    // 2. Unlock the door with the key, enter the tower.
    state.selectedItem = 'key';
    defaultUse(state, byId('square', 'door'), now);
    check('door unlocked', state.flags.doorUnlocked === true);
    advanceDialogue(state); advanceDialogue(state);
    defaultUse(state, byId('square', 'door'), now);
    check('inside tower', state.scene === 'tower');

    // 3. Soft failure: pull the rope before oiling -> it snaps, no dead end.
    defaultUse(state, byId('tower', 'rope'), now);
    check('rope snaps when dry', state.flags.ropeSnapped === true);
    advanceDialogue(state); advanceDialogue(state);
    state.scene = 'square';
    defaultUse(state, byId('square', 'chest'), now); // spare rope from the chest
    check('spare rope repairs', state.flags.ropeSnapped === false && state.flags.ropeRepaired === true);
    advanceDialogue(state); advanceDialogue(state);
    state.scene = 'tower';

    // 4. Oil the gears, then ring the pattern short-short-long-short-short.
    state.selectedItem = 'oil';
    defaultUse(state, byId('tower', 'gears'), now);
    check('gears oiled', state.flags.gearsOiled === true);
    advanceDialogue(state); advanceDialogue(state);
    defaultUse(state, byId('tower', 'rope'), now);
    check('rope puzzle active', state.rope.active === true);
    for (const kind of ['short', 'short', 'long', 'short', 'short']) ropePull(state, kind, now);
    check('bell rung, game won', state.flags.bellRung === true && state.flags.won === true);
    check('ending grade exists', typeof endingGrade(state).title === 'string');
    advanceDialogue(state); advanceDialogue(state);
    check('ending screen shown', state.screen === 'ending');

    // 5. Bram's other memory: ignored him once -> different lines.
    const s2 = freshState();
    s2.screen = 'play';
    s2.flags.metBram = false;
    s2.flags.doorUnlocked = true;
    defaultUse(s2, byId('square', 'door'), now);
    check('ignoring bram is remembered', s2.flags.ignoredBram === true);
    defaultUse(s2, byId('square', 'bram'), now);
    check('bram scolds the rude player', s2.dialogue.lines[0].includes('lewat begitu saja'));
  } catch (err) {
    results.push(`FAIL exception: ${err.message}`);
  }
  const passed = results.filter((r) => r.startsWith('PASS')).length;
  const summary = `SELFTEST ${passed}/${results.length}\n${results.join('\n')}`;
  status(summary);
  document.title = `SELFTEST ${passed}/${results.length}`;
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = summary;
  document.body.appendChild(pre);
  window.__selftestDone = true;
}

// ---- the game loop ----
let last = performance.now();
function frame(t) {
  const now = fixedNow !== null ? fixedNow : t / 1000;
  const dt = fixedNow !== null ? 0 : Math.min((t - last) / 1000, 0.05);
  last = t;
  if (fixedNow === null) {
    const s = game.state;
    if (s.screen === 'play' && !s.dialogue) s.elapsed += dt;
    if (s.flags.bellRung && s.dawn < 1) s.dawn = Math.min(1, s.dawn + dt * 0.25);
    if (s.bellSwing > 0) s.bellSwing = Math.max(0, s.bellSwing - dt * 0.12);
    if (s.bellFlash > 0) s.bellFlash = Math.max(0, s.bellFlash - dt * 0.8);
    input.tick(s, dt, now);
    if (s.screen === 'ending' && !s.grade) s.grade = endingGrade(s);
    render(ctx, s, now);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the live region honest for screen readers.
status('Lonceng yang Lupa Fajar: klik Mulai Petualangan untuk bermain.');
