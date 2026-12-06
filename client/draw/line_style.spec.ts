// Must be first import: shims localStorage and window for Node.js.
import "#asciiflow/testing/test_setup";

import {
  asciiFor,
  connect,
  disconnect,
  isBoxDrawing,
} from "#asciiflow/client/characters";
import { Direction } from "#asciiflow/client/direction";
import { Layer } from "#asciiflow/client/layer";
import {
  DrawingId,
  store,
  ToolMode,
  useAppStore,
} from "#asciiflow/client/store/index";
import { layerToText } from "#asciiflow/client/text_utils";
import { Vector } from "#asciiflow/client/vector";
import { assert } from "chai";

function reset() {
  localStorage.clear();
  useAppStore.setState(
    {
      route: DrawingId.local(null),
      selectedToolMode: ToolMode.BOX,
      freeformCharacter: "x",
      altPressed: false,
      currentCursor: "default",
      modifierKeys: {},
      unicode: true,
      lineStyle: "single",
      autoCrossSingle: true,
      autoCrossDouble: true,
      controlsOpen: true,
      fileControlsOpen: true,
      editControlsOpen: true,
      helpControlsOpen: true,
      exportConfig: {},
      localDrawingIds: [],
      darkMode: false,
      canvasVersion: 0,
    },
    true
  );
  store.currentCanvas.committed = new Layer();
}

function drag(mode: ToolMode, from: Vector, to: Vector) {
  store.setToolMode(mode);
  const tool = store.currentTool;
  tool.start(from, {});
  tool.move(to, {});
  tool.end();
}

function text() {
  return layerToText(store.currentCanvas.committed);
}

describe("box-drawing characters", () => {
  it("knows the full CP437 set", () => {
    for (const glyph of "─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬╒╓╕╖╘╙╛╜╞╟╡╢╤╥╧╨╪╫") {
      assert.isTrue(isBoxDrawing(glyph), glyph);
    }
  });

  it("connects in the requested style", () => {
    assert.equal(connect("═", Direction.UP, 2), "╩");
    assert.equal(connect("═", Direction.UP, 1), "╧");
    assert.equal(connect("│", Direction.RIGHT, 2), "╞");
    // A new arm matches the style already on that axis.
    assert.equal(connect("┤", Direction.RIGHT, 2), "┼");
    assert.equal(connect("─", Direction.UP), "┴");
  });

  it("disconnects mixed glyphs", () => {
    assert.equal(disconnect("╪", Direction.UP), "╤");
    assert.equal(disconnect("╞", Direction.UP), "╒");
    assert.equal(disconnect("═", Direction.LEFT), "═");
  });

  it("maps every line glyph to plain ASCII", () => {
    assert.equal(asciiFor("═"), "-");
    assert.equal(asciiFor("║"), "|");
    assert.equal(asciiFor("╬"), "+");
    assert.equal(asciiFor("╞"), "+");
    assert.isUndefined(asciiFor("x"));
  });
});

describe("line styles and auto-cross", () => {
  beforeEach(reset);

  it("splits a double box with a double line", () => {
    store.setLineStyle("double");
    drag(ToolMode.BOX, new Vector(0, 0), new Vector(5, 3));
    drag(ToolMode.LINES, new Vector(0, 2), new Vector(5, 2));
    assert.equal(text(), "╔════╗\n║    ║\n╠════╣\n╚════╝");
  });

  it("joins a single table", () => {
    drag(ToolMode.BOX, new Vector(0, 0), new Vector(4, 4));
    drag(ToolMode.LINES, new Vector(0, 2), new Vector(4, 2));
    drag(ToolMode.LINES, new Vector(2, 0), new Vector(2, 4));
    assert.equal(
      text(),
      "┌─┬─┐\n│ │ │\n├─┼─┤\n│ │ │\n└─┴─┘"
    );
  });

  it("joins mixed styles when both are enabled", () => {
    drag(ToolMode.BOX, new Vector(0, 0), new Vector(4, 4));
    store.setLineStyle("double");
    drag(ToolMode.LINES, new Vector(0, 2), new Vector(4, 2));
    drag(ToolMode.LINES, new Vector(2, 0), new Vector(2, 4));
    assert.equal(
      text(),
      "┌─╥─┐\n│ ║ │\n╞═╬═╡\n│ ║ │\n└─╨─┘"
    );
  });

  it("only overlays mixed styles when one is disabled", () => {
    drag(ToolMode.BOX, new Vector(0, 0), new Vector(4, 4));
    store.setAutoCross("double", false);
    store.setLineStyle("double");
    drag(ToolMode.LINES, new Vector(0, 2), new Vector(4, 2));
    assert.equal(text(), "┌───┐\n│   │\n═════\n│   │\n└───┘");
  });

  it("overlays without joining when the style is disabled", () => {
    drag(ToolMode.BOX, new Vector(0, 0), new Vector(4, 4));
    store.setAutoCross("single", false);
    drag(ToolMode.LINES, new Vector(2, 0), new Vector(2, 4));
    assert.equal(text(), "┌─│─┐\n│ │ │\n│ │ │\n│ │ │\n└─│─┘");
  });
});
