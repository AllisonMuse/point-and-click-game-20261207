// Every tuning number, colour and piece of geometry in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. The scene is the lantern room of Gull Rock lighthouse at dusk.

export const FIELD = { width: 1280, height: 720, floorY: 600, uiTop: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Mira, the keeper's apprentice: how fast she walks, and how tall she stands. */
export const MIRA = {
  width: 46,
  height: 118,
  speed: 260,
  startX: 620,
};

/** The seed that fixes the fog, the waves and the stars, so every run looks the same. */
export const SEED = 7;

export const PALETTE = {
  backdrop: '#0b0e1a',
  wallTop: '#3a2f28',
  wallBottom: '#241c17',
  floor: '#4a3626',
  floorLine: '#2e2115',
  skyTop: '#1b2340',
  skyMid: '#4a3a5e',
  horizon: '#d98a4a',
  sea: '#16283a',
  seaLine: '#2c4a63',
  fog: '#b8c4d4',
  brass: '#c9973f',
  brassDark: '#7a5a22',
  glass: '#20242e',
  warm: '#ffb347',
  warmCore: '#ffd98a',
  chest: '#5d3a22',
  chestBand: '#8a6a2f',
  desk: '#6b4a2f',
  paper: '#e8dcc0',
  coat: '#e8b93c',
  coatDark: '#a87f1e',
  skin: '#e8b98a',
  hair: '#4a2e1a',
  peacoat: '#2c3e55',
  beard: '#d8d2c4',
  panel: 'rgba(12, 10, 18, 0.88)',
  panelEdge: '#6b5a3a',
  text: '#f2ead8',
  muted: '#a89a7e',
  glint: '#ffe9a8',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Hotspots: what the player can click, where they stand, and what they are called. */
export const HOTSPOTS = {
  window: {
    id: 'window',
    label: 'The window',
    rect: { x: 80, y: 110, w: 200, h: 250 },
    standX: 330,
  },
  lantern: {
    id: 'lantern',
    label: 'The great lantern',
    rect: { x: 780, y: 120, w: 200, h: 350 },
    standX: 740,
  },
  tomas: {
    id: 'tomas',
    label: 'Old Tomas',
    rect: { x: 1010, y: 350, w: 110, h: 250 },
    standX: 950,
  },
  chest: {
    id: 'chest',
    label: 'The sea-chest',
    rect: { x: 140, y: 520, w: 200, h: 90 },
    standX: 370,
  },
  logbook: {
    id: 'logbook',
    label: "Elara's logbook",
    rect: { x: 430, y: 450, w: 110, h: 60 },
    standX: 470,
  },
};

/** The inventory: what Mira carries, and what each thing is for. */
export const ITEMS = {
  key: { id: 'key', name: 'Brass Key', blurb: 'Tomas’s chest key, warm from your pocket.' },
  flask: { id: 'flask', name: 'Oil Flask', blurb: 'Lamp oil, for a thirsty lantern.' },
  matches: { id: 'matches', name: 'Box of Matches', blurb: 'Dry matches in oilcloth. Strike carefully.' },
};

/** Where the best (finished) run is kept between visits (this browser only). */
export const DONE_KEY = 'gull-rock.finished';
