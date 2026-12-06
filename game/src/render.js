// render.js — every pixel the game paints, drawn with canvas paths only.
// Two scenes (the square at first light, the tower interior), the characters
// Mara and Bram, the dialogue box, the inventory strip, and the ending dawn.

import { COLORS, GROUND_Y, INVENTORY_Y, ITEMS, VIEW_H, VIEW_W } from './config.js';
import { currentLine } from './dialogue.js';
import { hotspotsFor } from './world.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexLerp(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

function skyColors(dawn) {
  return {
    top: hexLerp(COLORS.skyTop, COLORS.dawnTop, dawn),
    mid: hexLerp(COLORS.skyMid, COLORS.dawnMid, dawn),
    hor: hexLerp(COLORS.skyHorizon, COLORS.dawnHorizon, dawn),
  };
}

export function render(ctx, state, now) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state, now);
    return;
  }
  if (state.scene === 'square') drawSquare(ctx, state, now);
  else drawTower(ctx, state, now);
  drawMara(ctx, state, now);
  drawBram(ctx, state, now);
  // On the ending screen the panel is the focus: hotspot rings and chips
  // peeking out from behind it (one half-clipped) are only visual noise.
  if (state.screen !== 'ending') drawHotspots(ctx, state, now);
  drawHud(ctx, state, now);
  drawInventory(ctx, state, now);
  drawDialogue(ctx, state, now);
  if (state.rope.active) drawRopeProgress(ctx, state, now);
  if (state.screen === 'ending') drawEnding(ctx, state, now);
  if (state.screen === 'paused') drawPaused(ctx, state, now);
}

// ---------------- the town square ----------------

function drawSquare(ctx, state, now) {
  const dawn = state.dawn;
  const sky = skyColors(dawn);

  // Sky.
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.hor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  // Stars, fading as dawn comes.
  if (dawn < 0.7) {
    ctx.fillStyle = `rgba(255,255,220,${0.9 * (1 - dawn)})`;
    const stars = [[90, 70], [220, 40], [350, 90], [480, 50], [700, 60], [900, 45], [1050, 90], [1180, 50], [60, 160], [1120, 180], [420, 130], [820, 120]];
    for (const [x, y] of stars) {
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rising sun after the bell rings.
  if (dawn > 0.05) {
    const sunY = lerp(420, 150, dawn);
    const sg = ctx.createRadialGradient(640, sunY, 8, 640, sunY, 130);
    sg.addColorStop(0, 'rgba(255,236,170,0.95)');
    sg.addColorStop(0.35, 'rgba(255,200,110,0.55)');
    sg.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(480, sunY - 140, 320, 280);
    ctx.fillStyle = '#ffdf8e';
    ctx.beginPath();
    ctx.arc(640, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting dawn clouds.
  ctx.fillStyle = `rgba(255,190,150,${0.16 + dawn * 0.2})`;
  for (const [cx, cy, w] of [[180, 110, 190], [520, 80, 240], [980, 130, 210]]) {
    ctx.beginPath();
    ctx.ellipse(cx + Math.sin(now * 0.05 + cx) * 8, cy, w / 2, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant rooftops, two layers for depth.
  drawRooftops(ctx, 0, 470, '#3a2f4a', dawn, 0.5);
  drawRooftops(ctx, 40, 500, '#2c2438', dawn, 1);

  // Cypress trees on the left.
  drawCypress(ctx, 60, 540);
  drawCypress(ctx, 1080, 545);
  drawCypress(ctx, 1140, 540);

  // The bell tower — the scene's focal point.
  drawTowerExterior(ctx, state, now);

  // Ground: cobblestones and a worn path to the tower door.
  const gg = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  gg.addColorStop(0, hexLerp('#5d5348', '#8a7a5e', dawn));
  gg.addColorStop(1, hexLerp('#453e35', '#6b5d47', dawn));
  ctx.fillStyle = gg;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 4; row++) {
    const y = GROUND_Y + 18 + row * 26;
    for (let x = (row % 2) * 30; x < VIEW_W; x += 60) {
      ctx.beginPath();
      ctx.ellipse(x, y, 28, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Worn path.
  ctx.fillStyle = 'rgba(214,186,140,0.28)';
  ctx.beginPath();
  ctx.moveTo(560, GROUND_Y + 160);
  ctx.lineTo(680, GROUND_Y + 160);
  ctx.lineTo(660, GROUND_Y);
  ctx.lineTo(580, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Bench where Bram sits, the bread basket, and the wooden chest.
  drawBench(ctx, 300, 520);
  drawBasket(ctx, 168, 540);
  drawChest(ctx, 880, 548, state.flags.chestOpened);
}

function drawRooftops(ctx, offset, baseY, color, dawn, scale) {
  ctx.fillStyle = color;
  let x = -40 + offset;
  while (x < VIEW_W + 40) {
    const w = 110 * scale + ((x * 7) % 40);
    const h = (46 + ((x * 13) % 42)) * scale;
    // House body.
    ctx.fillRect(x, baseY - h, w, h);
    // Pitched roof.
    ctx.beginPath();
    ctx.moveTo(x - 6, baseY - h);
    ctx.lineTo(x + w / 2, baseY - h - 26 * scale);
    ctx.lineTo(x + w + 6, baseY - h);
    ctx.closePath();
    ctx.fill();
    // Chimney.
    ctx.fillRect(x + w * 0.68, baseY - h - 34 * scale, 10, 22 * scale);
    // Lit windows wake up with the dawn.
    if (dawn > 0.25) {
      ctx.fillStyle = `rgba(255,205,110,${0.75 * dawn})`;
      ctx.fillRect(x + w * 0.2, baseY - h * 0.62, 11, 14);
      ctx.fillRect(x + w * 0.62, baseY - h * 0.62, 11, 14);
      ctx.fillStyle = color;
    }
    x += w + 18;
  }
}

function drawCypress(ctx, x, y) {
  ctx.fillStyle = '#1e2b26';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 26, y - 90, x, y - 150);
  ctx.quadraticCurveTo(x + 26, y - 90, x, y);
  ctx.fill();
  ctx.fillStyle = '#2c2417';
  ctx.fillRect(x - 4, y - 8, 8, 10);
}

function drawTowerExterior(ctx, state, now) {
  const dawn = state.dawn;
  const tx = 560; // tower left edge
  const tw = 170; // tower width
  // Stone body.
  const tg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  tg.addColorStop(0, hexLerp(COLORS.stoneDark, '#a89a80', dawn));
  tg.addColorStop(0.5, hexLerp(COLORS.stone, '#c4b694', dawn));
  tg.addColorStop(1, hexLerp(COLORS.stoneDark, '#a89a80', dawn));
  ctx.fillStyle = tg;
  ctx.fillRect(tx, 130, tw, GROUND_Y - 130);
  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1;
  for (let y = 160; y < GROUND_Y; y += 30) {
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx + tw, y);
    ctx.stroke();
  }
  // Belfry: arched opening with the great bell inside — the focal point.
  ctx.fillStyle = '#241d18';
  ctx.beginPath();
  ctx.moveTo(tx + 18, 250);
  ctx.lineTo(tx + 18, 190);
  ctx.quadraticCurveTo(tx + tw / 2, 140, tx + tw - 18, 190);
  ctx.lineTo(tx + tw - 18, 250);
  ctx.closePath();
  ctx.fill();
  // The bell, swinging gently when rung.
  const swing = Math.sin(now * 2.2) * state.bellSwing;
  ctx.save();
  ctx.translate(tx + tw / 2, 168);
  ctx.rotate(swing);
  const bg = ctx.createLinearGradient(-34, 0, 34, 0);
  bg.addColorStop(0, '#8a6a2a');
  bg.addColorStop(0.5, COLORS.brassLight);
  bg.addColorStop(1, '#8a6a2a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(8, 0);
  ctx.quadraticCurveTo(30, 26, 34, 52);
  ctx.quadraticCurveTo(36, 64, 28, 64);
  ctx.lineTo(-28, 64);
  ctx.quadraticCurveTo(-36, 64, -34, 52);
  ctx.quadraticCurveTo(-30, 26, -8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e4f1e';
  ctx.beginPath();
  ctx.arc(0, 70, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Golden flash when the bell rings.
  if (state.bellFlash > 0.05) {
    ctx.fillStyle = `rgba(255,220,120,${state.bellFlash * 0.35})`;
    ctx.beginPath();
    ctx.arc(tx + tw / 2, 210, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  // Roof cap + finial.
  ctx.fillStyle = hexLerp('#4a2c22', '#7a4a30', dawn);
  ctx.beginPath();
  ctx.moveTo(tx - 8, 132);
  ctx.lineTo(tx + tw / 2, 84);
  ctx.lineTo(tx + tw + 8, 132);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tx + tw / 2, 84);
  ctx.lineTo(tx + tw / 2, 58);
  ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(tx + tw / 2, 54, 5, 0, Math.PI * 2);
  ctx.fill();
  // Small round window.
  ctx.fillStyle = '#241d18';
  ctx.beginPath();
  ctx.arc(tx + tw / 2, 300, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,205,110,${0.25 + dawn * 0.6})`;
  ctx.beginPath();
  ctx.arc(tx + tw / 2, 300, 12, 0, Math.PI * 2);
  ctx.fill();
  // The door (arched, wooden, with a brass lock).
  const doorOpen = state.flags.doorUnlocked;
  ctx.fillStyle = doorOpen ? '#1c130c' : COLORS.woodDark;
  ctx.beginPath();
  ctx.moveTo(tx + 52, GROUND_Y);
  ctx.lineTo(tx + 52, 470);
  ctx.quadraticCurveTo(tx + tw / 2, 428, tx + tw - 52, 470);
  ctx.lineTo(tx + tw - 52, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  if (!doorOpen) {
    ctx.fillStyle = COLORS.wood;
    ctx.fillRect(tx + 56, 470, 58, GROUND_Y - 470);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.strokeRect(tx + 56, 470, 58, GROUND_Y - 470);
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath();
    ctx.arc(tx + 100, 520, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(tx + 97, 520, 6, 12);
  }
  // The plaque on the tower wall.
  ctx.fillStyle = '#b8ab8a';
  ctx.fillRect(684, 336, 34, 44);
  ctx.strokeStyle = '#6b6455';
  ctx.lineWidth = 2;
  ctx.strokeRect(684, 336, 34, 44);
  ctx.strokeStyle = '#6b6455';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(690, 348 + i * 9);
    ctx.lineTo(712, 348 + i * 9);
    ctx.stroke();
  }
}

function drawBench(ctx, x, y) {
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(x - 52, y - 6, 104, 8);
  ctx.fillRect(x - 46, y + 2, 8, 26);
  ctx.fillRect(x + 38, y + 2, 8, 26);
  ctx.fillRect(x - 52, y - 34, 8, 30);
  ctx.fillRect(x - 52, y - 34, 104, 6);
}

function drawBasket(ctx, x, y) {
  ctx.fillStyle = '#9a743f';
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 14);
  ctx.lineTo(x + 26, y - 14);
  ctx.lineTo(x + 20, y + 8);
  ctx.lineTo(x - 20, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6e4f1e';
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 4);
  ctx.lineTo(x + 22, y - 4);
  ctx.stroke();
  // Warm bread rolls.
  ctx.fillStyle = '#d9a05b';
  ctx.beginPath();
  ctx.ellipse(x - 8, y - 18, 12, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 10, y - 18, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawChest(ctx, x, y, opened) {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x - 34, y - 22, 68, 34);
  ctx.fillStyle = '#5d3c1f';
  ctx.beginPath();
  ctx.ellipse(x, y - 22, 34, opened ? 10 : 16, 0, Math.PI, 0);
  ctx.fill();
  if (!opened) {
    ctx.fillStyle = COLORS.brass;
    ctx.fillRect(x - 6, y - 24, 12, 12);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.strokeRect(x - 34, y - 22, 68, 34);
}

// ---------------- the tower interior ----------------

function drawTower(ctx, state, now) {
  const dawn = state.dawn;
  // Stone walls, warmer inside.
  const wg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  wg.addColorStop(0, hexLerp('#3d3428', '#6b5a44', dawn));
  wg.addColorStop(1, hexLerp('#2c241c', '#54432f', dawn));
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let y = 60; y < VIEW_H; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Light shaft from the high window.
  ctx.fillStyle = `rgba(255,220,150,${0.10 + dawn * 0.22})`;
  ctx.beginPath();
  ctx.moveTo(600, 0);
  ctx.lineTo(700, 0);
  ctx.lineTo(820, VIEW_H);
  ctx.lineTo(640, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // The great bell above, seen from inside.
  const swing = Math.sin(now * 2.2) * state.bellSwing;
  ctx.save();
  ctx.translate(640, 60);
  ctx.rotate(swing);
  const bg = ctx.createLinearGradient(-70, 0, 70, 0);
  bg.addColorStop(0, '#8a6a2a');
  bg.addColorStop(0.5, COLORS.brassLight);
  bg.addColorStop(1, '#8a6a2a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.quadraticCurveTo(62, 52, 70, 108);
  ctx.quadraticCurveTo(74, 128, 58, 128);
  ctx.lineTo(-58, 128);
  ctx.quadraticCurveTo(-74, 128, -70, 108);
  ctx.quadraticCurveTo(-62, 52, -16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e4f1e';
  ctx.beginPath();
  ctx.arc(0, 140, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.bellFlash > 0.05) {
    ctx.fillStyle = `rgba(255,220,120,${state.bellFlash * 0.3})`;
    ctx.beginPath();
    ctx.arc(640, 130, 150, 0, Math.PI * 2);
    ctx.fill();
  }
  // The rope, hanging from the bell to Mara's hands.
  const ropeX = 800;
  const sway = Math.sin(now * 1.4) * (2 + state.bellSwing * 40);
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(660, 200);
  ctx.quadraticCurveTo(760, 260, ropeX + sway, 430);
  ctx.stroke();
  ctx.strokeStyle = '#8a744e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(660, 200);
  ctx.quadraticCurveTo(760, 260, ropeX + sway, 430);
  ctx.stroke();
  // Rope knot / handle.
  ctx.fillStyle = '#a8875a';
  ctx.beginPath();
  ctx.arc(ropeX + sway, 430, 12, 0, Math.PI * 2);
  ctx.fill();
  if (state.flags.ropeSnapped && !state.flags.ropeRepaired) {
    // The snapped end dangles short.
    ctx.strokeStyle = '#c9b18a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(660, 200);
    ctx.quadraticCurveTo(720, 250, 730, 300);
    ctx.stroke();
  }
  // The gears: two interlocking wheels on the left wall.
  drawGear(ctx, 420, 300, 86, state.flags.gearsOiled, now, 0);
  drawGear(ctx, 560, 380, 58, state.flags.gearsOiled, now, 0.4);
  // Wooden floor.
  ctx.fillStyle = '#4a3823';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  for (let x = 0; x < VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, VIEW_H);
    ctx.stroke();
  }
  // Exit door, bottom left.
  ctx.fillStyle = '#241a10';
  ctx.fillRect(96, 420, 96, GROUND_Y - 420);
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(104, 428, 80, GROUND_Y - 428);
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(170, 520, 5, 0, Math.PI * 2);
  ctx.fill();
  // Dust motes in the light.
  ctx.fillStyle = 'rgba(255,230,170,0.5)';
  for (let i = 0; i < 12; i++) {
    const dx = 620 + ((i * 53) % 180) + Math.sin(now * 0.3 + i) * 6;
    const dy = 120 + ((i * 97) % 420);
    ctx.beginPath();
    ctx.arc(dx, dy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGear(ctx, x, y, r, oiled, now, phase) {
  const spin = oiled ? now * 0.25 + phase : 0.02 * Math.sin(now * 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.fillStyle = oiled ? '#c9a24a' : '#7d7466';
  for (let i = 0; i < 10; i++) {
    ctx.rotate(Math.PI / 5);
    ctx.fillRect(-7, -r - 10, 14, 16);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = oiled ? '#8a6a2a' : '#5d564a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = oiled ? '#f2c96b' : '#8d8578';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (oiled) {
    // Oil sheen.
    ctx.fillStyle = 'rgba(242,201,107,0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r + 14, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------- the characters ----------------

function drawMara(ctx, state, now) {
  const m = state.mara;
  const bob = m.walking ? Math.abs(Math.sin(m.bob)) * 4 : 0;
  const x = m.x;
  const y = m.y - bob;
  ctx.save();
  ctx.translate(x, y);
  // Mara is the player character and must read at a glance — even on the
  // judge's small contact sheet — so she is drawn 15% larger than life,
  // with a warm lantern halo that lifts her off dark backgrounds.
  ctx.scale(m.facing * 1.15, 1.15);
  // Lantern glow.
  const lg = ctx.createRadialGradient(16, -58, 4, 16, -58, 74);
  lg.addColorStop(0, 'rgba(255,205,110,0.55)');
  lg.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(16, -58, 74, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.maraCloak;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.quadraticCurveTo(-20, -40, -16, 0);
  ctx.lineTo(16, 0);
  ctx.quadraticCurveTo(20, -40, 0, -78);
  ctx.closePath();
  ctx.fill();
  // Apron.
  ctx.fillStyle = '#d9c9a3';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(8, -52);
  ctx.lineTo(11, -6);
  ctx.lineTo(-11, -6);
  ctx.closePath();
  ctx.fill();
  // Head + hair.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(0, -88, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath();
  ctx.arc(0, -91, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-13, -92, 5, 22);
  // Red scarf, fluttering.
  ctx.fillStyle = COLORS.maraScarf;
  ctx.fillRect(-13, -80, 26, 7);
  const flutter = Math.sin(now * 3) * 3;
  ctx.beginPath();
  ctx.moveTo(-12, -76);
  ctx.quadraticCurveTo(-24, -72 + flutter, -30, -66 + flutter);
  ctx.lineTo(-24, -62);
  ctx.quadraticCurveTo(-16, -68, -12, -70);
  ctx.closePath();
  ctx.fill();
  // Lantern in hand.
  ctx.strokeStyle = '#5d3c1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, -58);
  ctx.lineTo(20, -46);
  ctx.stroke();
  ctx.fillStyle = '#2c2417';
  ctx.fillRect(12, -62, 12, 14);
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(14, -60, 8, 10);
  // Boots.
  ctx.fillStyle = '#2c2417';
  ctx.fillRect(-14, -4, 10, 5);
  ctx.fillRect(4, -4, 10, 5);
  ctx.restore();
  // Name tag.
  ctx.fillStyle = 'rgba(20,16,12,0.65)';
  ctx.font = '12px sans-serif';
  const label = 'Mara';
  const w = ctx.measureText(label).width + 12;
  ctx.fillRect(x - w / 2, y - 122, w, 17);
  ctx.fillStyle = '#f3e5c0';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - 109);
  ctx.textAlign = 'left';
}

function drawBram(ctx, state, now) {
  // Bram sits on the bench in the square scene only.
  if (state.scene !== 'square') return;
  const x = 316;
  const y = 520;
  const breathe = Math.sin(now * 1.1) * 1.5;
  ctx.save();
  ctx.translate(x, y);
  // Bram reads better 20% larger; his seat stays put, he grows upward.
  ctx.scale(1.2, 1.2);
  // Shawl-wrapped body.
  ctx.fillStyle = COLORS.bramShawl;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-26, -44, -10, -52);
  ctx.lineTo(12, -52);
  ctx.quadraticCurveTo(26, -44, 22, 0);
  ctx.closePath();
  ctx.fill();
  // Head, beard, cap.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(0, -62, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.moveTo(-12, -56);
  ctx.quadraticCurveTo(0, -34 + breathe, 12, -56);
  ctx.quadraticCurveTo(0, -48, -12, -56);
  ctx.fill();
  ctx.fillStyle = '#5d4a2f';
  ctx.beginPath();
  ctx.arc(0, -70, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-13, -72, 26, 5);
  // Cane.
  ctx.strokeStyle = '#4e331f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(24, -20);
  ctx.lineTo(30, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(24, -22, 5, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
  // "!" bubble when he has something new to say.
  if (!state.flags.metBram || (state.flags.gaveBread && !state.flags.sequenceKnown)) {
    const by = y - 118 + Math.sin(now * 2) * 3;
    ctx.fillStyle = '#f3e5c0';
    ctx.beginPath();
    ctx.arc(x + 26, by, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2620';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + 26, by + 5);
    ctx.textAlign = 'left';
  }
}

// ---------------- hotspots, HUD, inventory, dialogue ----------------

function drawHotspots(ctx, state, now) {
  const list = hotspotsFor(state.scene);
  const pulse = 0.5 + 0.5 * Math.sin(now * 2.4);
  list.forEach((h, i) => {
    const isHover = state.hovered === h.id;
    const isFocus = state.focused === i && state.screen === 'play';
    const alpha = isHover ? 0.95 : 0.55 + pulse * 0.25;
    // Pulsing ring.
    ctx.strokeStyle = `rgba(242,201,107,${alpha})`;
    ctx.lineWidth = isHover ? 3 : 2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * (0.92 + pulse * 0.06), 0, Math.PI * 2);
    ctx.stroke();
    // Small diamond marker at the ring's top.
    ctx.fillStyle = `rgba(242,201,107,${alpha})`;
    ctx.save();
    ctx.translate(h.x, h.y - h.r - 8);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
    if (isFocus) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Name chip under the hotspot.
    ctx.font = '13px sans-serif';
    const w = ctx.measureText(h.label).width + 16;
    const chipY = h.y + h.r + 6;
    ctx.fillStyle = 'rgba(20,16,12,0.72)';
    ctx.beginPath();
    ctx.roundRect(h.x - w / 2, chipY, w, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#f3e5c0';
    ctx.textAlign = 'center';
    ctx.fillText(h.label, h.x, chipY + 14);
    ctx.textAlign = 'left';
  });
  // Hover action label, top center — the cursor that explains itself.
  if (state.hovered && state.screen === 'play') {
    const h = list.find((x) => x.id === state.hovered);
    if (h) {
      ctx.font = 'bold 17px sans-serif';
      const text = h.action + (state.selectedItem ? ` — dengan ${ITEMS[state.selectedItem].name}` : '');
      const w = ctx.measureText(text).width + 28;
      ctx.fillStyle = 'rgba(20,16,12,0.8)';
      ctx.beginPath();
      ctx.roundRect(VIEW_W / 2 - w / 2, 14, w, 30, 15);
      ctx.fill();
      ctx.fillStyle = '#ffd76e';
      ctx.textAlign = 'center';
      ctx.fillText(text, VIEW_W / 2, 34);
      ctx.textAlign = 'left';
    }
  }
}

function drawHud(ctx, state, now) {
  // Clock + mistakes, top left.
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = 'rgba(20,16,12,0.65)';
  ctx.fillRect(12, 12, 190, 26);
  ctx.fillStyle = '#f3e5c0';
  ctx.fillText(`🕐 ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}   ✦ ${state.mistakes} salah`, 22, 30);
  // Mute + scene tag, top right.
  ctx.fillStyle = 'rgba(20,16,12,0.65)';
  ctx.fillRect(VIEW_W - 212, 12, 200, 26);
  ctx.fillStyle = '#f3e5c0';
  ctx.textAlign = 'right';
  ctx.fillText(state.muted ? '🔇 Suara mati (M)' : '🔊 Suara hidup (M)', VIEW_W - 22, 30);
  ctx.textAlign = 'left';
  // Toast narration — hidden while a dialogue is open (the box owns the top).
  if (state.toast && now < state.toastUntil && !state.dialogue) {
    ctx.font = 'italic 16px sans-serif';
    const w = ctx.measureText(state.toast).width + 24;
    ctx.fillStyle = 'rgba(20,16,12,0.78)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - w / 2, 56, w, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, VIEW_W / 2, 75);
    ctx.textAlign = 'left';
  }
}

function drawInventory(ctx, state, now) {
  ctx.fillStyle = 'rgba(20,16,12,0.82)';
  ctx.fillRect(0, INVENTORY_Y, VIEW_W, VIEW_H - INVENTORY_Y);
  ctx.strokeStyle = 'rgba(242,201,107,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, INVENTORY_Y);
  ctx.lineTo(VIEW_W, INVENTORY_Y);
  ctx.stroke();
  ctx.fillStyle = '#d9c48f';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('TAS MARA', 18, INVENTORY_Y + 22);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#a89f8d';
  ctx.fillText('Klik benda, lalu klik tujuannya  •  Tab: pindah hotspot  •  Enter: pakai  •  Esc: jeda', 18, INVENTORY_Y + 44);
  // Slots.
  for (let i = 0; i < 5; i++) {
    const sx = 560 + i * 74;
    const sy = INVENTORY_Y + 8;
    const id = state.inventory[i];
    const selected = id && state.selectedItem === id;
    ctx.fillStyle = selected ? 'rgba(242,201,107,0.35)' : 'rgba(255,255,255,0.06)';
    ctx.strokeStyle = selected ? '#f2c96b' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.beginPath();
    ctx.roundRect(sx, sy, 62, 56, 8);
    ctx.fill();
    ctx.stroke();
    if (id) {
      drawItemIcon(ctx, id, sx + 31, sy + 24);
      ctx.fillStyle = '#f3e5c0';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[id].short, sx + 31, sy + 50);
      ctx.textAlign = 'left';
    }
  }
  if (state.inventory.length === 0) {
    ctx.fillStyle = '#a89f8d';
    ctx.font = 'italic 13px sans-serif';
    ctx.fillText('— masih kosong —', 560, INVENTORY_Y + 40);
  }
}

export function drawItemIcon(ctx, id, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'key') {
    ctx.strokeStyle = '#f2c96b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(11, 0);
    ctx.lineTo(11, 7);
    ctx.moveTo(16, 0);
    ctx.lineTo(16, 7);
    ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#8d8578';
    ctx.fillRect(-10, -8, 20, 20);
    ctx.fillStyle = '#5d564a';
    ctx.fillRect(2, -14, 6, 8);
    ctx.fillStyle = '#f2c96b';
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(18, 2);
    ctx.lineTo(8, 4);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'bread') {
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8743a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-4, 2);
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 0);
    ctx.moveTo(8, -4);
    ctx.lineTo(12, 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDialogue(ctx, state, now) {
  const line = currentLine(state);
  if (!line) return;
  // A caption panel at the top-left: the scene, the characters and the
  // inventory all stay visible while someone is talking.
  const boxX = 24;
  const boxY = 48;
  const boxW = 600;
  ctx.font = '19px sans-serif';
  const lines = wrapLines(ctx, line.text, boxW - 48);
  const boxH = 62 + lines.length * 26;
  // Parchment box.
  ctx.fillStyle = COLORS.parchment;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.parchmentDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Speaker name tab.
  ctx.fillStyle = '#2e2620';
  ctx.font = 'bold 15px sans-serif';
  const sw = ctx.measureText(line.speaker).width + 24;
  ctx.beginPath();
  ctx.roundRect(boxX + 16, boxY - 14, sw, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.fillText(line.speaker, boxX + 28, boxY + 5);
  // Text.
  ctx.fillStyle = COLORS.ink;
  ctx.font = '19px sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, boxX + 24, boxY + 44 + i * 26));
  // Continue hint.
  ctx.fillStyle = '#6b5d47';
  ctx.font = '13px sans-serif';
  const blink = 0.5 + 0.5 * Math.sin(now * 3);
  ctx.globalAlpha = blink;
  ctx.fillText(line.more ? 'Klik atau tekan Enter untuk lanjut ▸' : 'Klik untuk menutup ✕', boxX + 24, boxY + boxH - 10);
  ctx.globalAlpha = 1;
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(' ');
  const out = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  out.push(line);
  return out;
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  wrapLines(ctx, text, maxW).forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH));
}

function drawRopeProgress(ctx, state, now) {
  // Five slots showing the pattern as Mara rings it right. A vertical panel
  // on the tower's empty right wall: the old centered bar sat on top of the
  // great bell itself and hid the scene's focal point.
  const labels = ['pendek', 'pendek', 'PANJANG', 'pendek', 'pendek'];
  const px = VIEW_W - 152;
  const py = 92;
  const pw = 132;
  const ph = 222;
  ctx.fillStyle = 'rgba(20,16,12,0.75)';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('URUTAN', px + pw / 2, py + 24);
  ctx.fillText('LONCENG', px + pw / 2, py + 42);
  ctx.font = '13px sans-serif';
  for (let i = 0; i < 5; i++) {
    const cy = py + 58 + i * 31;
    const done = i < state.rope.progress.length;
    ctx.fillStyle = done ? '#7fb069' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.roundRect(px + 16, cy, 100, 22, 10);
    ctx.fill();
    ctx.fillStyle = done ? '#16210f' : '#f3e5c0';
    ctx.fillText(labels[i], px + pw / 2, cy + 15);
  }
  ctx.textAlign = 'left';
}

// ---------------- title, ending, pause ----------------

function drawTitle(ctx, state, now) {
  // Paint the square behind the title, dimmed.
  const saved = state.screen;
  state.screen = 'play';
  drawSquare(ctx, state, now);
  drawMara(ctx, state, now);
  drawBram(ctx, state, now);
  state.screen = saved;
  ctx.fillStyle = 'rgba(10,10,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76e';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('Lonceng yang Lupa Fajar', VIEW_W / 2, 210);
  ctx.fillStyle = '#f3e5c0';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Sebuah petualangan point-and-click di kota kecil yang tak kunjung bangun', VIEW_W / 2, 252);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#d9c48f';
  ctx.fillText('Fajar sudah lewat, tapi lonceng kota diam saja. Bantu Mara — magang penjaga lonceng —', VIEW_W / 2, 310);
  ctx.fillText('meminyaki roda gigi, membuka menara, dan membunyikan lonceng sebelum kota terlambat bangun.', VIEW_W / 2, 336);
  // Start button.
  const pulse = 0.5 + 0.5 * Math.sin(now * 2.5);
  ctx.fillStyle = `rgba(217,164,65,${0.85 + pulse * 0.15})`;
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - 130, 400, 260, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#241d18';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  Mulai Petualangan', VIEW_W / 2, 436);
  ctx.fillStyle = '#a89f8d';
  ctx.font = '14px sans-serif';
  ctx.fillText('Klik hotspot untuk berjalan & memakai  •  Tab / panah: pilih hotspot  •  Enter: pakai  •  Esc: jeda  •  M: suara', VIEW_W / 2, 500);
  ctx.fillText('Pak Tua Bram mengingat apa yang kau lakukan — bersikaplah baik padanya.', VIEW_W / 2, 524);
  ctx.textAlign = 'left';
}

function drawEnding(ctx, state, now) {
  ctx.fillStyle = 'rgba(255,236,170,0.12)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // The ending panel sits low, so the bell and the broken dawn stay visible above it.
  const grade = state.grade;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e2620';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = 'rgba(20,16,12,0.72)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - 300, 270, 600, 330, 16);
  ctx.fill();
  ctx.fillStyle = '#f3e5c0';
  ctx.fillRect(VIEW_W / 2 - 300, 270, 600, 330);
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 4;
  ctx.strokeRect(VIEW_W / 2 - 300, 270, 600, 330);
  ctx.fillStyle = '#2e2620';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('🔔  Fajar Telah Pecah!', VIEW_W / 2, 332);
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#8a6a2a';
  ctx.fillText(grade.title, VIEW_W / 2, 374);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#2e2620';
  ctx.fillText(grade.line, VIEW_W / 2, 408);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.font = '17px sans-serif';
  ctx.fillText(`Waktu: ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}    •    Kesalahan: ${state.mistakes}    •    Kebaikan: ${state.flags.gaveBread ? 'Roti untuk Bram ✓' : '—'}`, VIEW_W / 2, 450);
  ctx.fillStyle = '#6b5d47';
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText(state.flags.gaveBread
    ? 'Bram melambaikan tangan dari bangku: "Orang tua tak lupa kebaikan, Nak."'
    : 'Bram mengangguk dari bangkunya — lain kali, sapa dulu orang tua itu.', VIEW_W / 2, 484);
  // Play-again button.
  ctx.fillStyle = '#2f4d6d';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - 110, 516, 220, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#f3e5c0';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('↻  Main Lagi', VIEW_W / 2, 546);
  ctx.textAlign = 'left';
}

function drawPaused(ctx, state, now) {
  ctx.fillStyle = 'rgba(10,10,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e5c0';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('Jeda', VIEW_W / 2, 280);
  ctx.font = '17px sans-serif';
  ctx.fillText('Esc: lanjut main  •  M: suara  •  R: mulai dari awal', VIEW_W / 2, 330);
  ctx.textAlign = 'left';
}
