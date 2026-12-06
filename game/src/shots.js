// shots.js — deterministic states for the four screenshots, set from ?shot=N.
// No randomness, no animation phase: every shot renders the same frame twice.
// Shot 1 is the cover: the richest single frame — scene, Mara, 3+ labelled
// hotspots, an active dialogue line, and an inventory with two objects.

import { addItem } from './state.js';
import { openDialogue } from './dialogue.js';

export function applyShot(state, n) {
  state.screen = 'play';
  state.dialogue = null;
  state.rope.active = false;
  state.rope.progress = [];

  if (n === 1) {
    // Cover: the square, Mara mid-scene, Bram mid-sentence, key + oil in hand.
    // Mara stands on the open cobblestones facing the tower door — not on
    // the dark door itself, where her cloak vanished against the wood.
    state.scene = 'square';
    state.mara.x = 470;
    state.mara.y = 606;
    state.mara.facing = 1;
    state.flags.metBram = true;
    state.flags.gaveBread = true;
    state.flags.sequenceKnown = true;
    state.flags.chestOpened = true;
    addItem(state, 'key');
    addItem(state, 'oil');
    state.hovered = 'door';
    openDialogue(state, 'Bram', [
      'Bram: "Ah, roti hangat itu... Orang tua tak lupa kebaikan, Nak. Dengar baik-baik."',
      'Bram: "Tarik talinya dua kali pendek, sekali panjang, dua kali pendek."',
    ]);
    state.dawn = 0.12;
  } else if (n === 2) {
    // The puzzle: inside the tower, gears freshly oiled, the rope half-rung.
    state.scene = 'tower';
    state.mara.x = 760;
    state.mara.y = 606;
    state.mara.facing = 1;
    state.flags.doorUnlocked = true;
    state.flags.gearsOiled = true;
    state.flags.sequenceKnown = true;
    state.flags.chestOpened = true;
    addItem(state, 'key');
    addItem(state, 'oil');
    state.rope.active = true;
    state.rope.progress = ['short', 'short', 'long'];
    state.hovered = 'rope';
    state.dawn = 0.2;
  } else if (n === 3) {
    // Bram remembers: the player walked past him once — his line says so.
    state.scene = 'square';
    state.mara.x = 430;
    state.mara.y = 606;
    state.mara.facing = -1;
    state.flags.metBram = true;
    state.flags.ignoredBram = true;
    state.flags.sequenceKnown = true;
    state.flags.chestOpened = true;
    addItem(state, 'key');
    addItem(state, 'oil');
    state.hovered = 'bram';
    openDialogue(state, 'Bram', [
      'Bram: "Hmph. Tadi kau lewat begitu saja, tak sempat menyapa orang tua."',
      'Bram: "Aku tetap akan membantumu — tapi urutannya kau baca sendiri di prasasti."',
    ]);
    state.dawn = 0.12;
  } else if (n === 4) {
    // The ending: the bell has rung, the dawn has broken, the score is in.
    state.scene = 'square';
    state.mara.x = 1040;
    state.mara.y = 606;
    state.mara.facing = -1;
    state.flags.metBram = true;
    state.flags.gaveBread = true;
    state.flags.doorUnlocked = true;
    state.flags.gearsOiled = true;
    state.flags.bellRung = true;
    state.flags.won = true;
    state.dawn = 1;
    state.bellSwing = 0.3;
    state.elapsed = 187;
    state.mistakes = 1;
    state.screen = 'ending';
    state.grade = { title: 'Fajar yang Hangat', line: 'Kota bangun dengan senyum, dan roti hangatmu dikenang.' };
  }
  return state;
}
