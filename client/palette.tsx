import * as React from "react";
import { LineStyle } from "#asciiflow/client/constants";
import styles from "#asciiflow/client/palette.module.css";
import { store, ToolMode, useAppStore } from "#asciiflow/client/store";

// Left sidebar for terminal-style (CP437) drawing: line style and
// auto-crossing for the box/line tools, plus shade fills and symbol brushes
// for the freeform tool.

const LINE_STYLES: Array<{
  style: LineStyle;
  label: string;
  sample: string;
  junctions: string[];
}> = [
  {
    style: "single",
    label: "single",
    sample: "─│",
    junctions: ["┴", "┬", "┼", "┤", "├"],
  },
  {
    style: "double",
    label: "double",
    sample: "═║",
    junctions: ["╣", "╬", "╠", "╩", "╦"],
  },
];

const FILLS: Array<{ label: string; character: string }> = [
  { label: "0%", character: " " },
  { label: "25%", character: "░" },
  { label: "50%", character: "▒" },
  { label: "75%", character: "▓" },
  { label: "100%", character: "█" },
];

const SYMBOLS = [
  "┌", "ı", "┘",
  "¯", "¦", "≡",
  "Þ", "þ", "¤",
  "«", "»", "‗",
  "▄", "▀",
];

function pickBrush(character: string) {
  store.setToolMode(ToolMode.FREEFORM);
  store.setFreeformCharacter(character);
}

function pickLineStyle(style: LineStyle) {
  store.setLineStyle(style);
  const mode = store.selectedToolMode;
  if (mode !== ToolMode.BOX && mode !== ToolMode.LINES) {
    store.setToolMode(ToolMode.LINES);
  }
}

export function Palette() {
  const route = useAppStore((s) => s.route);
  const lineStyle = useAppStore((s) => s.lineStyle);
  const autoCrossSingle = useAppStore((s) => s.autoCrossSingle);
  const autoCrossDouble = useAppStore((s) => s.autoCrossDouble);
  const selectedToolMode = useAppStore((s) => s.selectedToolMode);
  const freeformCharacter = useAppStore((s) => s.freeformCharacter);

  if (route.shareSpec) {
    return null;
  }

  const brush =
    selectedToolMode === ToolMode.FREEFORM ? freeformCharacter : null;
  const autoCross = { single: autoCrossSingle, double: autoCrossDouble };

  const brushButton = (character: string, key: React.Key) => (
    <button
      key={key}
      className={[
        styles.charBtn,
        character === brush ? styles.active : "",
      ].filter(Boolean).join(" ")}
      onClick={() => pickBrush(character)}
    >
      {character}
    </button>
  );

  return (
    <div className={styles.palette} data-testid="palette">
      <div className={styles.section}>lines</div>
      {LINE_STYLES.map(({ style, label, sample, junctions }) => (
        <div key={style} className={styles.group}>
          <button
            className={[
              styles.styleBtn,
              lineStyle === style ? styles.active : "",
            ].filter(Boolean).join(" ")}
            data-testid={`line-style-${style}`}
            onClick={() => pickLineStyle(style)}
          >
            <span>{label}</span>
            <span>{sample}</span>
          </button>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={autoCross[style]}
              data-testid={`auto-cross-${style}`}
              onChange={(e) => store.setAutoCross(style, e.target.checked)}
            />
            auto-cross
          </label>
          <div
            className={[
              styles.row,
              autoCross[style] ? "" : styles.disabled,
            ].filter(Boolean).join(" ")}
          >
            {junctions.map((character) => brushButton(character, character))}
          </div>
        </div>
      ))}

      <div className={styles.divider} />
      <div className={styles.section}>fill</div>
      {FILLS.map(({ label, character }) => (
        <button
          key={label}
          className={[
            styles.fillBtn,
            character === brush ? styles.active : "",
          ].filter(Boolean).join(" ")}
          onClick={() => pickBrush(character)}
        >
          <span>{label}</span>
          <span className={styles.fillSample}>{character.repeat(4)}</span>
        </button>
      ))}

      <div className={styles.divider} />
      <div className={styles.section}>symbols</div>
      <div className={styles.grid}>
        {SYMBOLS.map((character) => brushButton(character, character))}
      </div>
    </div>
  );
}
