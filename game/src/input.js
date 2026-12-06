// input.js — mouse, touch and keyboard: walking, using, talking, ringing.
// One rule: a click on a hotspot walks Mara there first, then uses it —
// walking and using answer at once, never in two separate steps.
//
// `game` is a holder object ({ state }) so a restart can swap the state
// without the listeners going stale: every handler reads game.state live.

import { INVENTORY_Y, LONG_PULL_MS, VIEW_H, VIEW_W } from './config.js';
import { advanceDialogue } from './dialogue.js';
import { defaultUse, hotspotAt, hotspotsFor, ropePull } from './world.js';

export function attachInput(canvas, game, audio, onRestart) {
  const scale = () => {
    const rect = canvas.getBoundingClientRect();
    return { x: VIEW_W / rect.width, y: VIEW_H / rect.height, rect };
  };
  const toGame = (clientX, clientY) => {
    const s = scale();
    return { x: (clientX - s.rect.left) * s.x, y: (clientY - s.rect.top) * s.y };
  };

  let pendingUse = null; // hotspot to use once Mara arrives

  function walkTo(s, x, thenUse) {
    s.mara.targetX = x;
    s.mara.facing = x >= s.mara.x ? 1 : -1;
    pendingUse = thenUse ?? null;
  }

  function arrive(s, now) {
    if (pendingUse) {
      const h = pendingUse;
      pendingUse = null;
      defaultUse(s, h, now);
    }
  }

  function clickHotspot(s, h, now) {
    if (s.dialogue) return;
    walkTo(s, h.walkX, h);
  }

  function clickInventory(s, px, py) {
    if (py < INVENTORY_Y + 8 || py > INVENTORY_Y + 64) return false;
    for (let i = 0; i < 5; i++) {
      const sx = 560 + i * 74;
      if (px >= sx && px <= sx + 62) {
        const id = s.inventory[i];
        if (id) {
          s.selectedItem = s.selectedItem === id ? null : id;
          audio.blip(660, 0.06, 'triangle');
        }
        return true;
      }
    }
    return false;
  }

  canvas.addEventListener('mousemove', (e) => {
    const s = game.state;
    const p = toGame(e.clientX, e.clientY);
    if (s.screen !== 'play' || s.dialogue) {
      s.hovered = null;
      canvas.style.cursor = 'default';
      return;
    }
    const h = hotspotAt(s.scene, p.x, p.y);
    s.hovered = h ? h.id : null;
    // The cursor says what answers back.
    canvas.style.cursor = h ? (h.id === 'bram' ? 'help' : 'pointer') : 'default';
  });

  canvas.addEventListener('mousedown', (e) => {
    const s = game.state;
    if (s.screen !== 'play') return;
    const p = toGame(e.clientX, e.clientY);
    // Rope: hold to pull. A short click is a short pull, a hold is a long one.
    if (s.rope.active && s.scene === 'tower') {
      const rope = hotspotsFor('tower').find((h) => h.id === 'rope');
      const dx = p.x - rope.x;
      const dy = p.y - rope.y;
      if (dx * dx + dy * dy <= rope.r * rope.r) {
        s.ropeHoldStart = performance.now();
      }
    }
  });

  canvas.addEventListener('mouseup', (e) => {
    const s = game.state;
    if (s.screen !== 'play') return;
    const p = toGame(e.clientX, e.clientY);
    const now = performance.now() / 1000;
    if (s.ropeHoldStart !== null) {
      const held = performance.now() - s.ropeHoldStart;
      s.ropeHoldStart = null;
      const kind = held >= LONG_PULL_MS ? 'long' : 'short';
      ropePull(s, kind, now);
      audio.bell(kind === 'long' ? 'low' : 'high');
      return;
    }
    if (s.dialogue) {
      advanceDialogue(s);
      audio.blip(520, 0.05, 'triangle');
      return;
    }
    if (clickInventory(s, p.x, p.y)) return;
    const h = hotspotAt(s.scene, p.x, p.y);
    if (h) {
      clickHotspot(s, h, now);
      audio.blip(440, 0.05, 'sine');
    }
  });

  canvas.addEventListener('click', (e) => {
    const s = game.state;
    const p = toGame(e.clientX, e.clientY);
    if (s.screen === 'title') {
      if (p.x >= VIEW_W / 2 - 130 && p.x <= VIEW_W / 2 + 130 && p.y >= 400 && p.y <= 456) {
        s.screen = 'play';
        audio.startAmbient();
        audio.bell('high');
      }
      return;
    }
    if (s.screen === 'ending') {
      if (p.x >= VIEW_W / 2 - 110 && p.x <= VIEW_W / 2 + 110 && p.y >= 516 && p.y <= 564) {
        onRestart();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const s = game.state;
    const list = hotspotsFor(s.scene);
    if (s.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      s.screen = 'play';
      audio.startAmbient();
      return;
    }
    if (e.key === 'Escape') {
      if (s.screen === 'play') s.screen = 'paused';
      else if (s.screen === 'paused') s.screen = 'play';
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      s.muted = !s.muted;
      audio.setMuted(s.muted);
      return;
    }
    if (s.screen === 'paused' && (e.key === 'r' || e.key === 'R')) {
      onRestart();
      return;
    }
    if (s.screen !== 'play') return;
    if (s.dialogue) {
      if (e.key === 'Enter' || e.key === ' ') {
        advanceDialogue(s);
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'Tab' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      s.focused = (s.focused + 1) % list.length;
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      s.focused = (s.focused - 1 + list.length) % list.length;
      e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      const h = list[s.focused];
      if (h) {
        s.hovered = h.id;
        clickHotspot(s, h, performance.now() / 1000);
        audio.blip(440, 0.05, 'sine');
      }
      e.preventDefault();
    }
  });

  // The game loop calls this: move Mara, and fire the pending use on arrival.
  function tick(s, dt, now) {
    const m = s.mara;
    if (m.targetX !== null) {
      const dx = m.targetX - m.x;
      const step = 260 * dt;
      if (Math.abs(dx) <= step) {
        m.x = m.targetX;
        m.targetX = null;
        m.walking = false;
        arrive(s, now);
      } else {
        m.x += Math.sign(dx) * step;
        m.walking = true;
        const prev = m.bob;
        m.bob += dt * 9;
        if (Math.floor(m.bob / Math.PI) !== Math.floor(prev / Math.PI)) audio.footstep();
      }
    }
  }

  return { tick, walkTo, clickHotspot };
}
