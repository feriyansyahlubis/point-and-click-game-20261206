// config.js — fixed numbers for "The Bell That Forgot Dawn".
// One canvas, one town square at first light, one bell tower to wake.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 560; // cobblestones start here
export const INVENTORY_Y = 648; // inventory strip top edge

// The bell-ringing pattern Bram (or the plaque) teaches:
// two short pulls, one long pull, two short pulls.
export const BELL_PATTERN = ['short', 'short', 'long', 'short', 'short'];
export const LONG_PULL_MS = 600; // holding the rope this long counts as a long pull
export const WALK_SPEED = 260; // pixels per second

export const ITEMS = {
  key: { id: 'key', name: 'Kunci Kuningan', short: 'Kunci', hint: 'Kunci kuningan berukir lonceng' },
  oil: { id: 'oil', name: 'Minyak Pelumas', short: 'Minyak', hint: 'Kaleng minyak untuk roda gigi' },
  bread: { id: 'bread', name: 'Roti Hangat', short: 'Roti', hint: 'Roti hangat, masih mengepul' },
};

export const COLORS = {
  skyTop: '#1b2340',
  skyMid: '#4a3560',
  skyHorizon: '#c96f3f',
  dawnTop: '#7fa8d8',
  dawnMid: '#f2b879',
  dawnHorizon: '#ffe9b0',
  stone: '#8d8578',
  stoneDark: '#6b6455',
  stoneLight: '#a89f8d',
  wood: '#6e4a2f',
  woodDark: '#4e331f',
  brass: '#d9a441',
  brassLight: '#f2c96b',
  parchment: '#f3e5c0',
  parchmentDark: '#d9c48f',
  ink: '#2e2620',
  maraCloak: '#2f4d6d',
  maraScarf: '#c0392b',
  bramShawl: '#7a6a4f',
};
