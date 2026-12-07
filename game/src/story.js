// The story, in words: every line anyone says, every line the scene answers with, and the
// puzzle's own rules — what works on what, and what the game says when it does not. Nothing
// here touches the screen or the browser; the world asks it what happens, and it answers.
// That keeps the story testable on its own, and the scene worth re-reading.

export const SPEAKER_MIRA = 'Mira';
export const SPEAKER_TOMAS = 'Tomas';
export const SPEAKER_NARRATOR = '';

/** The opening line, spoken when the game begins. */
export const INTRO_LINE = {
  speaker: SPEAKER_MIRA,
  text: 'Fog’s rolling in off the bay, thick as wool. If the great light doesn’t burn tonight, the Marenna will run straight onto Gull Rock.',
};

/** What the window says, before and after the light is lit. */
export const WINDOW_LINES = {
  dark: {
    speaker: SPEAKER_NARRATOR,
    text: 'Fog, thick as wool, crawling over the bay. Somewhere out there the Marenna is feeling her way home.',
  },
  lit: {
    speaker: SPEAKER_NARRATOR,
    text: 'The fog is thinning in the light. And there — a small light, answering from the sea.',
  },
};

/** Old Tomas remembers what you did: his lines change as the night goes on. */
export function tomasLine(flags) {
  if (flags.lit) {
    if (flags.readLog) {
      return {
        speaker: SPEAKER_TOMAS,
        text: '“There she burns! Look — the Marenna’s answering. You read Elara’s log, did you? She kept this light thirty years. Tonight you kept it too.”',
      };
    }
    return {
      speaker: SPEAKER_TOMAS,
      text: '“There she burns! Look — the Marenna’s answering. You did your gran proud, Mira.”',
    };
  }
  if (flags.chestOpen) {
    return {
      speaker: SPEAKER_TOMAS,
      text: '“There’s the matches. Mind the wick — she catches quick when she’s oiled.”',
    };
  }
  if (flags.metTomas) {
    return {
      speaker: SPEAKER_TOMAS,
      text: '“Lantern’s dry, matches are in the chest. You know the rest, lass.”',
    };
  }
  return {
    speaker: SPEAKER_TOMAS,
    text: '“Evening, lass. The lantern’s dry as bone, and the matches are locked in my sea-chest. The key’s in your pocket — you know the rest.”',
  };
}

/** The logbook, Elara’s own hand: the scene’s story, worth re-reading. */
export const LOGBOOK_LINES = [
  {
    speaker: SPEAKER_NARRATOR,
    text: 'Elara’s log, twelve years ago: “Fog again. Tomas says a light is a promise. Tonight I keep it for every ship I’ll never meet.”',
  },
  {
    speaker: SPEAKER_NARRATOR,
    text: 'A later page, in a shakier hand: “If you’re reading this, the light is yours now. Oil first. Then the match. Then breathe.”',
  },
];

/** What the chest says when it is only looked at, and when the key opens it. */
export const CHEST_LOCKED = {
  speaker: SPEAKER_NARRATOR,
  text: 'The chest is locked. A brass keyhole winks at you.',
};
export const CHEST_OPENED = {
  speaker: SPEAKER_NARRATOR,
  text: 'The key turns with a soft click. Inside, wrapped in oilcloth: a box of matches.',
};
export const CHEST_OPEN = {
  speaker: SPEAKER_NARRATOR,
  text: 'The chest stands open, empty but for the smell of oilcloth and salt.',
};

/** What the lantern says when it is only looked at, before and after it burns. */
export const LANTERN_DRY = {
  speaker: SPEAKER_NARRATOR,
  text: 'The great lantern stands dark, its wick dry as bone. The tank below is empty.',
};
export const LANTERN_OILED = {
  speaker: SPEAKER_NARRATOR,
  text: 'The lantern’s tank is full of oil now. It only wants a flame.',
};
export const LANTERN_LIT = {
  speaker: SPEAKER_NARRATOR,
  text: 'The great light turns slow and sure, painting the fog gold.',
};

/** The moment the match catches: the game’s turning point. */
export const LIGHTING_LINE = {
  speaker: SPEAKER_MIRA,
  text: 'The match catches. The wick blooms gold — and the great light wakes.',
};

/** The ending, spoken over the lit room. */
export const ENDING_LINE = {
  speaker: SPEAKER_NARRATOR,
  text: 'The light burns. The Marenna turns for home. Somewhere out in the fog, a ship’s bell answers.',
};

/**
 * The puzzle's rules: using an item on a hotspot. Returns the lines the game speaks and what
 * changes (`gain` an item, `set` a flag). A wrong pairing is never silent: it answers in story,
 * so the puzzle is solved by listening, not by trying everything on everything.
 */
export function useItemOn(itemId, hotspotId, flags) {
  if (hotspotId === 'chest' && itemId === 'key') {
    if (flags.chestOpen) return { lines: [CHEST_OPEN], set: {} };
    return { lines: [CHEST_OPENED], set: { chestOpen: true }, gain: 'matches' };
  }
  if (hotspotId === 'lantern' && itemId === 'flask') {
    if (flags.lit) return { lines: [LANTERN_LIT], set: {} };
    if (flags.oiled) {
      return {
        lines: [{ speaker: SPEAKER_NARRATOR, text: 'The tank’s full already.' }],
        set: {},
      };
    }
    return {
      lines: [{ speaker: SPEAKER_NARRATOR, text: 'You pour the oil in. The tank gurgles full.' }],
      set: { oiled: true },
    };
  }
  if (hotspotId === 'lantern' && itemId === 'matches') {
    if (flags.lit) return { lines: [LANTERN_LIT], set: {} };
    if (!flags.oiled) {
      return {
        lines: [
          {
            speaker: SPEAKER_NARRATOR,
            text: 'The match flares and dies. The wick is dry as bone — it needs oil first.',
          },
        ],
        set: {},
      };
    }
    return { lines: [LIGHTING_LINE], set: { lit: true } };
  }
  if (hotspotId === 'lantern' && itemId === 'key') {
    return {
      lines: [
        {
          speaker: SPEAKER_NARRATOR,
          text: 'No keyhole here — the lantern’s door is brass, and it stands open.',
        },
      ],
      set: {},
    };
  }
  if (hotspotId === 'tomas' && itemId === 'flask') {
    return {
      lines: [{ speaker: SPEAKER_TOMAS, text: '“Save it for the light, lass.” Tomas waves it away.' }],
      set: {},
    };
  }
  if (hotspotId === 'tomas' && itemId === 'matches') {
    return {
      lines: [{ speaker: SPEAKER_TOMAS, text: 'He chuckles. “Don’t go lighting me up, now.”' }],
      set: {},
    };
  }
  if (hotspotId === 'tomas' && itemId === 'key') {
    return {
      lines: [{ speaker: SPEAKER_TOMAS, text: 'He pats his pocket. “You’ve got it already, lass.”' }],
      set: {},
    };
  }
  if (hotspotId === 'chest' && itemId === 'flask') {
    return {
      lines: [
        {
          speaker: SPEAKER_NARRATOR,
          text: 'Oil won’t open a lock. The chest wants its key.',
        },
      ],
      set: {},
    };
  }
  if (hotspotId === 'chest' && itemId === 'matches') {
    return {
      lines: [
        {
          speaker: SPEAKER_NARRATOR,
          text: 'The chest is where the matches came from. Nothing more to do here.',
        },
      ],
      set: {},
    };
  }
  if (hotspotId === 'window' || hotspotId === 'logbook') {
    return {
      lines: [
        {
          speaker: SPEAKER_NARRATOR,
          text: 'That’s not something to use here. Some things are only for looking.',
        },
      ],
      set: {},
    };
  }
  return {
    lines: [{ speaker: SPEAKER_NARRATOR, text: 'Nothing happens. The room waits.' }],
    set: {},
  };
}
