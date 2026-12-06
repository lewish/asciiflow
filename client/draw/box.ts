import { Box } from "#asciiflow/client/common";
import { lineCharacters } from "#asciiflow/client/constants";
import { AbstractDrawFunction } from "#asciiflow/client/draw/function";
import { Layer } from "#asciiflow/client/layer";
import { snap } from "#asciiflow/client/snap";
import { store } from "#asciiflow/client/store";
import { Vector } from "#asciiflow/client/vector";

export class DrawBox extends AbstractDrawFunction {
  private startPosition: Vector;

  start(position: Vector) {
    this.startPosition = position;
  }

  move(position: Vector) {
    const layer = new Layer();
    const box = new Box(this.startPosition, position);
    const characters = lineCharacters(store.lineStyle);

    if (box.right() != box.left()) {
      for (let x = box.left(); x <= box.right(); x++) {
        layer.set(new Vector(x, box.top()), characters.lineHorizontal);
        layer.set(new Vector(x, box.bottom()), characters.lineHorizontal);
      }
    }
    if (box.top() != box.bottom()) {
      for (let y = box.top(); y <= box.bottom(); y++) {
        layer.set(new Vector(box.left(), y), characters.lineVertical);
        layer.set(new Vector(box.right(), y), characters.lineVertical);
      }
    }

    if (box.left() != box.right() && box.top() != box.bottom()) {
      layer.set(box.topLeft(), characters.cornerTopLeft);
      layer.set(box.topRight(), characters.cornerTopRight);
      layer.set(box.bottomRight(), characters.cornerBottomRight);
      layer.set(box.bottomLeft(), characters.cornerBottomLeft);
    }

    // Connect the box to any adjacent lines/boxes (and tidy the junctions),
    // the same way the line tool snaps.
    layer.setFrom(
      snap(layer, store.currentCanvas.committed, undefined, store.joinRules)
    );

    store.currentCanvas.setScratchLayer(layer);
  }

  end() {
    store.currentCanvas.commitScratch();
  }

  getCursor() {
    return "crosshair";
  }
}
