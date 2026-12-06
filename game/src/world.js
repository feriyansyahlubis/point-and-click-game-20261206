// world.js — the town square, the tower interior, and every hotspot in them.
// Also the story logic: what happens when Mara uses something, and what Bram
// remembers. Bram is the NPC with a memory: he answers differently depending on
// whether the player ever greeted him, fed him, or walked past him.

import { BELL_PATTERN, GROUND_Y, ITEMS } from './config.js';
import { addItem, hasItem, removeItem, sayToast } from './state.js';
import { openDialogue } from './dialogue.js';

// Hotspots are circles on the canvas: { id, label, action, x, y, r, walkX }.
// label = the name shown under the marker; action = the verb shown on hover.
export const SCENES = {
  square: {
    hotspots: [
      { id: 'bram', label: 'Pak Tua Bram', action: 'Bicara dengan Bram', x: 316, y: 486, r: 52, walkX: 392 },
      { id: 'basket', label: 'Keranjang Roti', action: 'Ambil roti hangat', x: 168, y: 540, r: 40, walkX: 228 },
      { id: 'chest', label: 'Peti Kayu', action: 'Buka peti kayu', x: 880, y: 548, r: 46, walkX: 812 },
      { id: 'plaque', label: 'Prasasti Menara', action: 'Baca prasasti', x: 700, y: 356, r: 34, walkX: 668 },
      { id: 'door', label: 'Pintu Menara', action: 'Buka pintu menara', x: 618, y: 470, r: 48, walkX: 618 },
    ],
  },
  tower: {
    hotspots: [
      { id: 'gears', label: 'Roda Gigi', action: 'Minyaki roda gigi', x: 470, y: 330, r: 72, walkX: 470 },
      { id: 'rope', label: 'Tali Lonceng', action: 'Tarik tali lonceng', x: 800, y: 330, r: 56, walkX: 800 },
      { id: 'bell', label: 'Lonceng Besar', action: 'Periksa lonceng', x: 640, y: 190, r: 64, walkX: 640 },
      { id: 'exit', label: 'Pintu Keluar', action: 'Kembali ke alun-alun', x: 150, y: 500, r: 44, walkX: 150 },
    ],
  },
};

export function hotspotsFor(scene) {
  return SCENES[scene].hotspots;
}

export function hotspotAt(scene, px, py) {
  for (const h of SCENES[scene].hotspots) {
    const dx = px - h.x;
    const dy = py - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

// ---- Bram's memory: the dialogue he gives depends on the shared past. ----

function bramLines(state, firstMeeting) {
  const f = state.flags;
  if (f.gaveBread) {
    // Kindness remembered: he hands over the pattern plainly, and his spare rope.
    return [
      'Bram: "Ah, roti hangat itu... Orang tua tak lupa kebaikan, Nak. Dengar baik-baik."',
      'Bram: "Tarik talinya dua kali pendek, sekali panjang, lalu dua kali pendek. Pendek-pendek-PANJANG-pendek-pendek."',
      'Bram: "Dan minyaki dulu roda giginya — kalau tidak, talinya bisa putus. Kalau putus, pakai tali cadanganku di peti."',
    ];
  }
  if (f.ignoredBram) {
    // The player walked past him into the tower without a word. This is
    // checked before firstMeeting: walking past him IS the first meeting.
    return [
      'Bram: "Hmph. Tadi kau lewat begitu saja, tak sempat menyapa orang tua."',
      'Bram: "Aku tetap akan membantumu — tapi urutannya kau baca sendiri di prasasti dinding menara."',
      'Bram: "Dua ketuk pagi, satu tarikan panjang, dua ketuk lagi. Jangan tarik sebelum roda diminyaki."',
    ];
  }
  if (firstMeeting) {
    // First meeting.
    return [
      'Bram (penjaga lonceng): "Hoh... Mara. Fajar sudah lewat setengah jam, tapi lonceng kita diam saja."',
      'Bram: "Roda giginya kering, pintunya terkunci, dan... perut tua ini keroncongan. Ada roti hangat di keranjang itu, kalau kau baik hati."',
      'Mara: "Aku akan membunyikan lonceng itu, Pak. Kota harus bangun."',
    ];
  }
  // Met him, but never fed him: gruff, but still points at the plaque.
  return [
    'Bram: "Masih di sini? Urutannya tertulis di prasasti dinding menara, Nak."',
    'Bram: "Dua ketuk pagi, satu tarikan panjang, dua ketuk lagi. Dan minyaki roda giginya dulu."',
  ];
}

function plaqueLines() {
  return [
    'Prasasti (terukir di batu menara): "Agar fajar mendengar: dua ketuk pagi, satu tarikan panjang, dua ketuk lagi."',
    'Mara: "Dua pendek, satu panjang, dua pendek. Itu urutan bunyinya."',
  ];
}

// ---- Actions: what a click on a hotspot does once Mara has walked there. ----

export function defaultUse(state, hotspot, now) {
  const f = state.flags;
  const id = hotspot.id;

  if (id === 'bram') {
    // NOTE: metBram must be read BEFORE it is set — bramLines needs to know
    // whether this is the first meeting, or the intro (quest + bread hint)
    // is unreachable and a new player gets the gruff "Masih di sini?" line.
    const firstMeeting = !f.metBram;
    f.metBram = true;
    if (state.selectedItem === 'bread') {
      removeItem(state, 'bread');
      f.gaveBread = true;
      f.sequenceKnown = true;
      openDialogue(state, 'Bram', [
        'Mara menyerahkan roti hangat itu. Bram tersenyum lebar, matanya berkaca-kaca.',
        'Bram: "Ah... hangat. Terima kasih, Nak. Orang tua tak lupa kebaikan."',
        'Bram: "Dengar: tarik talinya dua kali pendek, sekali panjang, dua kali pendek."',
        'Bram: "Minyaki dulu roda giginya — kalau tali putus, tali cadanganku ada di peti."',
      ]);
      return;
    }
    openDialogue(state, 'Bram', bramLines(state, firstMeeting));
    if (f.gaveBread) f.sequenceKnown = true;
    return;
  }

  if (id === 'basket') {
    if (f.breadTaken) {
      sayToast(state, 'Keranjang itu sudah kosong.', now);
      return;
    }
    f.breadTaken = true;
    addItem(state, 'bread');
    openDialogue(state, 'Mara', [
      'Mara mengambil sepotong roti hangat dari keranjang. Uapnya mengepul di udara dingin.',
      'Mara: "Masih hangat... Pak Bram pasti senang."',
    ]);
    return;
  }

  if (id === 'chest') {
    if (!f.chestOpened) {
      f.chestOpened = true;
      addItem(state, 'key');
      addItem(state, 'oil');
      openDialogue(state, 'Mara', [
        'Peti kayu itu berderit terbuka. Di dalamnya: kunci kuningan berukir lonceng, dan kaleng minyak pelumas.',
        'Mara: "Kunci menara... dan minyak untuk roda gigi. Bagus."',
      ]);
      return;
    }
    if (f.ropeSnapped && !f.ropeRepaired) {
      f.ropeRepaired = true;
      f.ropeSnapped = false;
      openDialogue(state, 'Mara', [
        'Mara mengambil tali cadangan Bram dari peti dan mengikatnya kuat-kuat.',
        'Mara: "Tali baru sudah terpasang. Kali ini aku minyaki dulu rodanya."',
      ]);
      return;
    }
    sayToast(state, 'Peti itu sudah kosong.', now);
    return;
  }

  if (id === 'plaque') {
    f.sequenceKnown = true;
    openDialogue(state, 'Prasasti', plaqueLines());
    return;
  }

  if (id === 'door') {
    if (!f.doorUnlocked) {
      if (state.selectedItem === 'key') {
        removeItem(state, 'key');
        f.doorUnlocked = true;
        openDialogue(state, 'Mara', [
          'Kunci kuningan itu berputar dengan bunyi klik yang memuaskan. Pintu menara terbuka.',
          'Mara: "Di dalam pasti ada roda gigi dan tali loncengnya."',
        ]);
      } else if (hasItem(state, 'key')) {
        sayToast(state, 'Pintu terkunci. Pilih kunci kuningan di inventory, lalu klik pintu.', now);
      } else {
        sayToast(state, 'Pintu menara terkunci. Kuncinya pasti ada di sekitar sini.', now);
      }
      return;
    }
    // Door is unlocked: walk inside. Skipping Bram is remembered.
    if (!f.metBram) f.ignoredBram = true;
    state.scene = 'tower';
    state.mara.x = 200;
    state.mara.y = GROUND_Y + 46;
    state.mara.targetX = null;
    state.focused = 0;
    sayToast(state, 'Di dalam menara: roda gigi berkarat dan tali lonceng menjuntai.', now);
    return;
  }

  if (id === 'gears') {
    if (f.gearsOiled) {
      sayToast(state, 'Roda gigi sudah berkilau karena minyak.', now);
      return;
    }
    if (state.selectedItem === 'oil') {
      removeItem(state, 'oil');
      f.gearsOiled = true;
      openDialogue(state, 'Mara', [
        'Mara menuangkan minyak ke roda gigi. Karatnya luruh; roda itu berputar pelan dengan bunyi halus.',
        'Mara: "Sekarang rodanya licin. Talinya aman ditarik."',
      ]);
    } else if (hasItem(state, 'oil')) {
      sayToast(state, 'Roda gigi kering dan berkarat. Pilih minyak pelumas di inventory, lalu klik roda.', now);
    } else {
      sayToast(state, 'Roda gigi kering dan berkarat. Butuh minyak pelumas.', now);
    }
    return;
  }

  if (id === 'rope') {
    if (f.bellRung) {
      sayToast(state, 'Lonceng sudah berbunyi. Fajar sudah pecah.', now);
      return;
    }
    if (!f.gearsOiled) {
      // Soft failure: the dry gears snap the rope. Never a dead end.
      f.ropeSnapped = true;
      state.mistakes += 1;
      openDialogue(state, 'Mara', [
        'KRTAK! Tali lonceng itu putus — roda gigi yang kering menahannya terlalu keras.',
        f.gaveBread
          ? 'Mara: "Untung Pak Bram memberiku tali cadangan... ada di peti kayu di alun-alun."'
          : 'Mara: "Talinya putus! Mungkin ada tali cadangan di peti kayu... atau aku harus bertanya pada Pak Bram."',
      ]);
      return;
    }
    if (f.ropeSnapped && !f.ropeRepaired) {
      sayToast(state, 'Talinya putus. Ambil tali cadangan di peti kayu di alun-alun.', now);
      return;
    }
    // Start (or continue) the ringing pattern.
    state.rope.active = true;
    if (!f.sequenceKnown) {
      openDialogue(state, 'Mara', [
        'Mara menggenggam tali lonceng. Tapi urutan tarikannya... ia belum tahu.',
        'Mara: "Aku harus bertanya pada Pak Bram, atau membaca prasasti di dinding menara."',
      ]);
      state.rope.active = false;
      return;
    }
    sayToast(state, 'Tarik tali: klik cepat = pendek, tahan = panjang. Urutan: pendek pendek PANJANG pendek pendek.', now);
    return;
  }

  if (id === 'bell') {
    openDialogue(state, 'Mara', [
      'Lonceng besar itu menggantung diam, perunggunya kusam tertutup embun pagi.',
      'Mara: "Sebentar lagi kau berbunyi. Seluruh kota menunggumu."',
    ]);
    return;
  }

  if (id === 'exit') {
    state.scene = 'square';
    state.mara.x = 560;
    state.mara.y = GROUND_Y + 46;
    state.mara.targetX = null;
    state.focused = 0;
    return;
  }
}

// ---- The rope: one pull (short or long) while the pattern is running. ----

export function ropePull(state, kind, now) {
  const f = state.flags;
  if (!state.rope.active || f.bellRung) return;
  const expected = BELL_PATTERN[state.rope.progress.length];
  if (kind === expected) {
    state.rope.progress.push(kind);
    state.bellSwing = kind === 'long' ? 0.35 : 0.18;
    state.bellFlash = 1;
    if (state.rope.progress.length === BELL_PATTERN.length) {
      ringTheBell(state, now);
    }
  } else {
    state.rope.progress = [];
    state.mistakes += 1;
    sayToast(state, 'Bunyi yang salah — urutannya kacau. Coba lagi dari awal.', now);
  }
}

function ringTheBell(state, now) {
  const f = state.flags;
  f.bellRung = true;
  f.won = true;
  state.rope.active = false;
  state.dawn = 0.001; // sunrise animation starts
  openDialogue(state, 'Lonceng Kota', [
    'DONG... DONG... DONG! Lonceng besar itu berdentang, dan fajar pun pecah di atas atap-atap kota.',
    'Jendela-jendela menyala satu per satu. Kota bangun. Mara tersenyum di bawah menara.',
  ]);
}

// The ending score: faster + fewer mistakes = a warmer dawn.
export function endingGrade(state) {
  const t = Math.round(state.elapsed);
  const m = state.mistakes;
  const kind = state.flags.gaveBread;
  if (t <= 150 && m === 0) return { title: 'Fajar Sempurna', line: 'Tanpa satu kesalahan pun — kota bangun tepat waktu.' };
  if (m <= 1) return { title: 'Fajar yang Hangat', line: 'Kota bangun dengan senyum, dan roti hangatmu dikenang.' };
  if (kind) return { title: 'Fajar yang Dimaafkan', line: 'Tali sempat putus, tapi kebaikanmu membuat semua beres.' };
  return { title: 'Fajar yang Terlambat', line: 'Lonceng akhirnya berbunyi — kota memaafkan keterlambatanmu.' };
}

export { GROUND_Y, ITEMS };
