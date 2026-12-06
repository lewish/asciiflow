import { UNICODE } from "#asciiflow/client/constants";
import { Direction } from "#asciiflow/client/direction";

/** How a glyph connects in one direction: not at all, single or double. */
export type Weight = 0 | 1 | 2;

// Arm order used by the tables below.
const ARM_DIRECTIONS = [
  Direction.UP,
  Direction.DOWN,
  Direction.LEFT,
  Direction.RIGHT,
];

// Every line/junction glyph of the CP437 box-drawing set, as the weight of its
// [up, down, left, right] arms. Mixed glyphs use one style on the vertical axis
// and the other on the horizontal axis; CP437 has no glyph that mixes styles
// along a single axis.
const LINE_ARMS: { [glyph: string]: Weight[] } = {
  // Single.
  "─": [0, 0, 1, 1],
  "│": [1, 1, 0, 0],
  "┌": [0, 1, 0, 1],
  "┐": [0, 1, 1, 0],
  "└": [1, 0, 0, 1],
  "┘": [1, 0, 1, 0],
  "├": [1, 1, 0, 1],
  "┤": [1, 1, 1, 0],
  "┬": [0, 1, 1, 1],
  "┴": [1, 0, 1, 1],
  "┼": [1, 1, 1, 1],
  // Double.
  "═": [0, 0, 2, 2],
  "║": [2, 2, 0, 0],
  "╔": [0, 2, 0, 2],
  "╗": [0, 2, 2, 0],
  "╚": [2, 0, 0, 2],
  "╝": [2, 0, 2, 0],
  "╠": [2, 2, 0, 2],
  "╣": [2, 2, 2, 0],
  "╦": [0, 2, 2, 2],
  "╩": [2, 0, 2, 2],
  "╬": [2, 2, 2, 2],
  // Mixed.
  "╒": [0, 1, 0, 2],
  "╓": [0, 2, 0, 1],
  "╕": [0, 1, 2, 0],
  "╖": [0, 2, 1, 0],
  "╘": [1, 0, 0, 2],
  "╙": [2, 0, 0, 1],
  "╛": [1, 0, 2, 0],
  "╜": [2, 0, 1, 0],
  "╞": [1, 1, 0, 2],
  "╟": [2, 2, 0, 1],
  "╡": [1, 1, 2, 0],
  "╢": [2, 2, 1, 0],
  "╤": [0, 1, 2, 2],
  "╥": [0, 2, 1, 1],
  "╧": [1, 0, 2, 2],
  "╨": [2, 0, 1, 1],
  "╪": [1, 1, 2, 2],
  "╫": [2, 2, 1, 1],
};

// Arrows connect (single) on one side only.
const ARROW_CONNECTION: { [glyph: string]: Direction } = {
  "◄": Direction.RIGHT,
  "►": Direction.LEFT,
  "▲": Direction.DOWN,
  "▼": Direction.UP,
};

export const BOX_DRAWING_VALUES = new Set([
  ...Object.keys(LINE_ARMS),
  ...Object.keys(ARROW_CONNECTION),
]);

const GLYPH_BY_ARMS = new Map<string, string>(
  Object.entries(LINE_ARMS).map(
    ([glyph, arms]) => [arms.join(""), glyph] as [string, string]
  )
);

function armIndex(direction: Direction): number {
  return ARM_DIRECTIONS.indexOf(direction);
}

/** How `value` connects in `direction` (0 if it doesn't). */
export function weight(value: string, direction: Direction): Weight {
  const arms = LINE_ARMS[value];
  if (arms) {
    return arms[armIndex(direction)];
  }
  return ARROW_CONNECTION[value] === direction ? 1 : 0;
}

/**
 * The style `value` would use for a connection in `direction`: the weight
 * already on that axis, otherwise the glyph's own style.
 */
export function styleToward(value: string, direction: Direction): Weight {
  if (ARROW_CONNECTION[value]) {
    return 1;
  }
  const arms = LINE_ARMS[value];
  if (!arms) {
    return 0;
  }
  return (
    arms[armIndex(direction)] ||
    arms[armIndex(direction.opposite())] ||
    (Math.max(...arms) as Weight)
  );
}

/**
 * The glyph with exactly these [up, down, left, right] arm weights. If an axis
 * mixes styles (which CP437 can't draw), that axis takes the style `value`
 * already has toward it. Returns null if there is no glyph (fewer than 2 arms).
 */
export function lineGlyph(arms: Weight[], value?: string): string | null {
  const fixed = [...arms];
  for (const [a, b] of [
    [0, 1],
    [2, 3],
  ]) {
    if (fixed[a] && fixed[b] && fixed[a] !== fixed[b]) {
      const style =
        (value && styleToward(value, ARM_DIRECTIONS[a])) ||
        (Math.max(fixed[a], fixed[b]) as Weight);
      fixed[a] = style;
      fixed[b] = style;
    }
  }
  return GLYPH_BY_ARMS.get(fixed.join("")) ?? null;
}

/** Which line styles join automatically where lines meet or cross. */
export interface JoinRules {
  single: boolean;
  double: boolean;
}

export const ALL_JOINS: JoinRules = { single: true, double: true };

/**
 * Whether a line of style `a` may join one of style `b`. Joining two styles
 * (╫ ╪ ╞ ...) needs both enabled.
 */
export function canJoin(a: Weight, b: Weight, rules: JoinRules): boolean {
  if (!a || !b) {
    return false;
  }
  if (a === b) {
    return a === 2 ? rules.double : rules.single;
  }
  return rules.single && rules.double;
}

/** The plain ASCII (+-|) equivalent of a line/junction glyph, if it is one. */
export function asciiFor(value: string): string | undefined {
  const arms = LINE_ARMS[value];
  if (!arms) {
    return undefined;
  }
  const vertical = arms[0] || arms[1];
  const horizontal = arms[2] || arms[3];
  return vertical && horizontal ? "+" : vertical ? "|" : "-";
}

export function connectsDown(value: string): boolean {
  return connects(value, Direction.DOWN);
}

export function connectsUp(value: string): boolean {
  return connects(value, Direction.UP);
}

export function connectsLeft(value: string): boolean {
  return connects(value, Direction.LEFT);
}

export function connectsRight(value: string): boolean {
  return connects(value, Direction.RIGHT);
}

export function isBoxDrawing(value: string): boolean {
  return BOX_DRAWING_VALUES.has(value);
}

export function isArrow(value: string): boolean {
  return (
    value === UNICODE.arrowLeft ||
    value === UNICODE.arrowRight ||
    value === UNICODE.arrowUp ||
    value === UNICODE.arrowDown
  );
}

export function connects(value: string, direction: Direction): boolean {
  return weight(value, direction) > 0;
}

export function connectable(value: string, direction: Direction): boolean {
  if (LINE_ARMS[value]) {
    return true;
  }
  return ARROW_CONNECTION[value] === direction;
}

export function connections(value: string): Set<Direction> {
  return new Set(Direction.ALL.filter((d) => connects(value, d)));
}

/**
 * The single-line glyph connecting exactly `dirs`, or null if there isn't a
 * clean one. Arrows are excluded; sets of fewer than two directions have no
 * canonical glyph.
 */
export function connectionGlyph(dirs: Direction[]): string | null {
  return lineGlyph(ARM_DIRECTIONS.map((d) => (dirs.includes(d) ? 1 : 0)));
}

/**
 * Adds a connection in `direction`. The new arm matches the style already on
 * that axis, otherwise `style` (default: the glyph's own style).
 */
export function connect(
  value: string,
  direction: Direction | Direction[],
  style?: Weight
): string {
  if (Array.isArray(direction)) {
    return direction.reduce(
      (value, direction) => connect(value, direction, style),
      value
    );
  }
  if (connects(value, direction)) {
    return value;
  }
  const arms = LINE_ARMS[value];
  if (!arms) {
    throw new Error(`Can't connect ${value} in direction ${direction}`);
  }
  const next = [...arms];
  next[armIndex(direction)] =
    arms[armIndex(direction.opposite())] ||
    style ||
    styleToward(value, direction);
  return lineGlyph(next);
}

export function disconnect(
  value: string,
  direction: Direction | Direction[]
): string {
  if (Array.isArray(direction)) {
    return direction.reduce(
      (value, direction) => disconnect(value, direction),
      value
    );
  }
  if (!connects(value, direction)) {
    return value;
  }
  const arms = LINE_ARMS[value];
  if (!arms) {
    return value;
  }
  const next = [...arms];
  next[armIndex(direction)] = 0;
  // There are a few cases where we just can't do this (a single arm left), and
  // that has to be OK.
  return lineGlyph(next) ?? value;
}
