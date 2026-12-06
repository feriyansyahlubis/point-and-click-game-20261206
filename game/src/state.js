// state.js — the single mutable game state, and the helpers that reset it.
// Everything the renderers and the puzzle logic read lives here.

import { VIEW_W, GROUND_Y } from './config.js';

export function freshState() {
  return {
    screen: 'title', // 'title' | 'play' | 'ending' | 'paused'
    scene: 'square', // 'square' | 'tower'
    dawn: 0, // 0 = deep pre-dawn, 1 = full sunrise (rises after the bell rings)
    elapsed: 0, // seconds of play time (drives the ending score)
    mistakes: 0, // wrong rope pulls + failed tries (drives the ending score)

    mara: {
      x: 200,
      y: GROUND_Y + 46,
      targetX: null, // null = standing still
      facing: 1, // 1 = right, -1 = left
      walking: false,
      bob: 0, // walk-cycle phase
    },

    // The story flags. Bram's memory lives in these two:
    // metBram = the player ever spoke to him; gaveBread = the player fed him.
    // ignoredBram = the player walked into the tower before ever greeting him.
    flags: {
      metBram: false,
      gaveBread: false,
      ignoredBram: false,
      chestOpened: false,
      breadTaken: false,
      doorUnlocked: false,
      gearsOiled: false,
      ropeSnapped: false,
      ropeRepaired: false,
      sequenceKnown: false, // player has heard the pattern (Bram or the plaque)
      bellRung: false,
      won: false,
    },

    inventory: [], // array of item ids, in pickup order
    selectedItem: null, // item id the player is holding out to use on something

    dialogue: null, // { speaker, lines: [..], index } or null
    toast: null, // short one-line narration shown above the inventory
    toastUntil: 0,

    // The bell-rope puzzle: progress is an array of 'short' | 'long' already rung right.
    rope: { progress: [], active: false },

    hovered: null, // hotspot id under the mouse
    focused: 0, // keyboard focus index into the current scene's hotspots
    muted: false,
    ropeHoldStart: null, // timestamp of the current rope press, or null
    bellSwing: 0, // bell swing angle, decays after each ring
    bellFlash: 0, // brief golden flash after a correct ring
  };
}

export function addItem(state, id) {
  if (!state.inventory.includes(id)) state.inventory.push(id);
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function removeItem(state, id) {
  state.inventory = state.inventory.filter((x) => x !== id);
  if (state.selectedItem === id) state.selectedItem = null;
}

export function sayToast(state, text, now) {
  state.toast = text;
  state.toastUntil = now + 3.2;
}

export function maraStart(state) {
  return { x: 200, y: GROUND_Y + 46 };
}

export { VIEW_W };
