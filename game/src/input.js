// Keyboard and pointer input. Hovering a hotspot names it and shows the cursor that says
// what answers back; clicking walks Mira there and acts on arrival. One-shot presses (start,
// advance, pause, mute) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
import { FIELD, HOTSPOTS } from './config.js';
import { muteRect } from './render.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const SELECT_KEYS = { Digit1: 'key', Digit2: 'flask', Digit3: 'matches' };

export function createInput(canvas, toLogical) {
  let actions = 0;
  let mouse = { x: FIELD.width / 2, y: FIELD.height / 2 };
  let hover = null;
  let hoverItem = null;
  let click = null;
  let clickedItem = null;
  let clickedMute = false;

  function updateMouse(clientX, clientY) {
    mouse = toLogical(clientX, clientY);
    hover = null;
    for (const key of Object.keys(HOTSPOTS)) {
      const h = HOTSPOTS[key];
      if (mouse.x >= h.rect.x && mouse.x <= h.rect.x + h.rect.w && mouse.y >= h.rect.y && mouse.y <= h.rect.y + h.rect.h) {
        hover = h;
        break;
      }
    }
    const m = muteRect();
    clickedMute = mouse.x >= m.x && mouse.x <= m.x + m.w && mouse.y >= m.y && mouse.y <= m.y + m.h;
    // Inventory slots: three 96x60 boxes starting at x 912, y uiTop + 10, 108 apart.
    hoverItem = null;
    const slots = ['key', 'flask', 'matches'];
    slots.forEach((itemId, i) => {
      const x = 912 + i * 108;
      const y = FIELD.uiTop + 10;
      if (mouse.x >= x && mouse.x <= x + 96 && mouse.y >= y && mouse.y <= y + 60) hoverItem = itemId;
    });
    canvas.style.cursor = hover !== null || hoverItem !== null ? 'pointer' : 'default';
  }

  canvas.addEventListener('pointermove', (event) => updateMouse(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    updateMouse(event.clientX, event.clientY);
    if (clickedMute) {
      actions |= ACTION_MUTE;
      return;
    }
    if (hoverItem !== null) {
      clickedItem = hoverItem;
      return;
    }
    if (mouse.y < FIELD.uiTop) {
      click = { x: mouse.x, y: mouse.y };
    } else {
      actions |= ACTION_CONFIRM;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (SELECT_KEYS[event.code] !== undefined) {
      clickedItem = SELECT_KEYS[event.code];
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held here needs it.
  window.addEventListener('blur', () => {
    actions = 0;
  });

  return {
    /** Where the pointer is, in logical field coordinates. */
    mouse() {
      return mouse;
    },
    /** The hotspot under the pointer, or null. */
    hover() {
      return hover;
    },
    /** The inventory item under the pointer, or null. */
    hoverItem() {
      return hoverItem;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The scene click since the last call, in logical coordinates, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The inventory item clicked since the last call, or null. */
    takeClickedItem() {
      const taken = clickedItem;
      clickedItem = null;
      return taken;
    },
  };
}
