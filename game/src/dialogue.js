// dialogue.js — the dialogue box: a queue of lines, one speaker at a time.
// Click (or Enter/Space) advances; when the queue runs out the box closes.

export function openDialogue(state, speaker, lines) {
  state.dialogue = { speaker, lines: lines.slice(), index: 0 };
}

export function advanceDialogue(state) {
  const d = state.dialogue;
  if (!d) return false;
  d.index += 1;
  if (d.index >= d.lines.length) {
    state.dialogue = null;
    // After the bell rings, the dialogue's end is the ending screen.
    if (state.flags.bellRung && state.flags.won) state.screen = 'ending';
    return false;
  }
  return true;
}

export function currentLine(state) {
  const d = state.dialogue;
  if (!d) return null;
  return { speaker: d.speaker, text: d.lines[d.index], more: d.index < d.lines.length - 1 };
}
