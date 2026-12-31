import type { Placement } from "./BSP";
import { tileFrame } from "../utils/tiling";

let canvas: HSCanvas | null = null;

export function clearPartitions(): void {
  canvas?.destroy();
  canvas = null;
}

export function drawPartitions<T>(
  placements: Placement<T>[],
  screen: HSScreen,
): void {
  if (placements.length === 0) {
    clearPartitions();
    return;
  }

  const frame = screen.frame;

  if (!canvas) {
    canvas = hs.canvas.create(frame);
    canvas.level("floating");
    canvas.ignoreMouseEvents(true);
    canvas.clickActivating(false);
  } else {
    canvas.setFrame(frame);
  }

  const elements = placements.flatMap<HSCanvasElement>(
    ({ tile, value }) => {
      const rect = tileFrame(frame, tile);

      const x = rect.x - frame.x;
      const y = rect.y - frame.y;
      const w = rect.w;
      const h = rect.h;

      return [
        {
          type: "rectangle",
          action: "stroke",
          strokeColor: "#FF4444",
          strokeWidth: 3,
          frame: {
            x: x + 2,
            y: y + 2,
            w: Math.max(0, w - 4),
            h: Math.max(0, h - 4),
          },
        },
        {
          type: "text",
          text: String(value),
          textSize: 14,
          textColor: "#FF4444",
          textWeight: "bold",
          frame: {
            x: x + 8,
            y: y + 8,
            w: Math.max(0, w - 16),
            h: 24,
          },
        },
      ];
    },
  );

  canvas.replaceElements(elements);
  canvas.show();
}
