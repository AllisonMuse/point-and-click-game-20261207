// The game's rules and state, with no drawing and no browser in it: Mira, where she stands and
// where she is walking to; the hotspots and what happens at each; the inventory and the item in
// her hand; the dialogue queue; and the flags Tomas remembers. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import { FIELD, HOTSPOTS, MIRA, SEED } from './config.js';
import { createRandom } from './random.js';
import {
  CHEST_LOCKED,
  CHEST_OPEN,
  ENDING_LINE,
  INTRO_LINE,
  LANTERN_DRY,
  LANTERN_LIT,
  LANTERN_OILED,
  LOGBOOK_LINES,
  WINDOW_LINES,
  tomasLine,
  useItemOn,
} from './story.js';

export const EVENT_ARRIVED = 1;
export const EVENT_DIALOGUE = 2;
export const EVENT_LIT = 4;
export const EVENT_GAIN = 8;
export const EVENT_END = 16;

/** A walk order: where Mira is headed, and what to do when she gets there. */
function noOrder() {
  return { active: false, targetX: 0, hotspotId: null, itemId: null };
}

export function createWorld() {
  const random = createRandom(SEED);
  // The fog banks and the wave lines are placed once, from the seed, and drift from there.
  const fogs = [];
  for (let i = 0; i < 7; i += 1) {
    fogs.push({
      x: random() * FIELD.width,
      y: 300 + random() * 50,
      rx: 120 + random() * 140,
      ry: 18 + random() * 22,
      speed: 6 + random() * 10,
      alpha: 0.10 + random() * 0.12,
    });
  }
  const stars = [];
  for (let i = 0; i < 40; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * 130, r: 0.6 + random() * 1.2 });
  }
  const waves = [];
  for (let i = 0; i < 5; i += 1) {
    waves.push({ y: 305 + i * 10, phase: random() * Math.PI * 2, speed: 0.4 + random() * 0.5 });
  }

  const flags = { metTomas: false, chestOpen: false, oiled: false, lit: false, readLog: false };
  const state = {
    mira: { x: MIRA.startX, walking: false, facing: -1, bob: 0 },
    order: noOrder(),
    inventory: ['key', 'flask'],
    selected: null,
    dialogue: [],
    dialogueIndex: 0,
    dialogueShown: 0,
    flags,
    fogs,
    stars,
    waves,
    time: 0,
    glow: 0,
    ended: false,
    endingSpoken: false,
    started: false,
  };

  function reset() {
    state.mira.x = MIRA.startX;
    state.mira.walking = false;
    state.mira.facing = -1;
    state.mira.bob = 0;
    state.order = noOrder();
    state.inventory = ['key', 'flask'];
    state.selected = null;
    state.dialogue = [];
    state.dialogueIndex = 0;
    state.dialogueShown = 0;
    state.flags.metTomas = false;
    state.flags.chestOpen = false;
    state.flags.oiled = false;
    state.flags.lit = false;
    state.flags.readLog = false;
    state.time = 0;
    state.glow = 0;
    state.ended = false;
    state.endingSpoken = false;
    state.started = false;
  }

  /** Put lines in the dialogue box, from the start, letter by letter. */
  function say(lines) {
    state.dialogue = lines;
    state.dialogueIndex = 0;
    state.dialogueShown = 0;
  }

  function currentLine() {
    return state.dialogue[state.dialogueIndex] ?? null;
  }

  /** Advance the dialogue: finish the line being typed, then the next line, then close. */
  function advanceDialogue() {
    const line = currentLine();
    if (line === null) return false;
    if (state.dialogueShown < line.text.length) {
      state.dialogueShown = line.text.length;
      return true;
    }
    state.dialogueIndex += 1;
    state.dialogueShown = 0;
    if (state.dialogueIndex >= state.dialogue.length) {
      state.dialogue = [];
      state.dialogueIndex = 0;
      // The light is lit: first the ending line speaks, then the room rests.
      if (state.flags.lit && !state.endingSpoken) {
        state.endingSpoken = true;
        state.dialogue = [ENDING_LINE];
        state.dialogueIndex = 0;
        state.dialogueShown = 0;
        return true;
      }
      if (state.flags.lit && state.endingSpoken && !state.ended) {
        state.ended = true;
        return true;
      }
      return false;
    }
    return true;
  }

  /** What happens when Mira arrives at a hotspot: talk, look, read, or use what she holds. */
  function arrive(hotspotId, itemId) {
    let events = EVENT_ARRIVED;
    const f = state.flags;
    if (itemId !== null) {
      const result = useItemOn(itemId, hotspotId, f);
      Object.assign(f, result.set);
      if (result.gain && !state.inventory.includes(result.gain)) {
        state.inventory.push(result.gain);
        events |= EVENT_GAIN;
      }
      if (f.lit) events |= EVENT_LIT;
      state.selected = null;
      say(result.lines);
      return events;
    }
    if (hotspotId === 'tomas') {
      const line = tomasLine(f);
      f.metTomas = true;
      say([line]);
    } else if (hotspotId === 'chest') {
      say([f.chestOpen ? CHEST_OPEN : CHEST_LOCKED]);
    } else if (hotspotId === 'lantern') {
      if (f.lit) say([LANTERN_LIT]);
      else if (f.oiled) say([LANTERN_OILED]);
      else say([LANTERN_DRY]);
    } else if (hotspotId === 'window') {
      say([f.lit ? WINDOW_LINES.lit : WINDOW_LINES.dark]);
    } else if (hotspotId === 'logbook') {
      f.readLog = true;
      say(LOGBOOK_LINES);
    }
    return events;
  }

  /**
   * A click on the scene at logical (x, y): walk to the hotspot it names (or the nearest stand
   * point) and act on arrival. A click while dialogue is showing only advances the dialogue.
   */
  function clickScene(x, y) {
    if (state.dialogue.length > 0) {
      advanceDialogue();
      return EVENT_DIALOGUE;
    }
    let hit = null;
    for (const key of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[key];
      if (x >= h.rect.x && x <= h.rect.x + h.rect.w && y >= h.rect.y && y <= h.rect.y + h.rect.h) {
        hit = h;
        break;
      }
    }
    if (hit === null) {
      // An empty click: Mira walks to where you pointed, and nothing more.
      state.order = { active: true, targetX: Math.max(60, Math.min(FIELD.width - 60, x)), hotspotId: null, itemId: null };
      return 0;
    }
    state.order = { active: true, targetX: hit.standX, hotspotId: hit.id, itemId: state.selected };
    return 0;
  }

  /** A click on an inventory slot: pick the item up, or put it back down. */
  function clickItem(itemId) {
    if (state.dialogue.length > 0) {
      advanceDialogue();
      return EVENT_DIALOGUE;
    }
    if (!state.inventory.includes(itemId)) return 0;
    state.selected = state.selected === itemId ? null : itemId;
    return 0;
  }

  /** Begin the game: Mira speaks the opening line. */
  function start() {
    state.started = true;
    say([INTRO_LINE]);
  }

  /** One fixed step: Mira walks, the fog drifts, the light warms up, the typewriter types. */
  function step(dt) {
    let events = 0;
    state.time += dt;
    const mira = state.mira;
    if (state.order.active) {
      const dx = state.order.targetX - mira.x;
      const stepX = MIRA.speed * dt;
      if (Math.abs(dx) <= stepX) {
        mira.x = state.order.targetX;
        mira.walking = false;
        const order = state.order;
        state.order = noOrder();
        if (order.hotspotId !== null) events |= arrive(order.hotspotId, order.itemId);
      } else {
        mira.x += Math.sign(dx) * stepX;
        mira.facing = Math.sign(dx);
        mira.walking = true;
        mira.bob += dt * 10;
      }
    }
    for (const fog of state.fogs) {
      fog.x += fog.speed * dt;
      if (fog.x - fog.rx > FIELD.width) fog.x = -fog.rx;
    }
    const target = state.flags.lit ? 1 : 0;
    state.glow += (target - state.glow) * Math.min(1, dt * 1.2);
    const line = currentLine();
    if (line !== null && state.dialogueShown < line.text.length) {
      state.dialogueShown = Math.min(line.text.length, state.dialogueShown + dt * 55);
    }
    if (state.flags.lit && state.ended) events |= EVENT_END;
    return events;
  }

  reset();
  return { state, reset, start, step, clickScene, clickItem, advanceDialogue, currentLine, say };
}
