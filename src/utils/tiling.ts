export type Tile = [x: number, y: number, w: number, h: number];
export function normalizePoint(
  frame: HSRect,
  point: Pick<HSPoint, "x" | "y">,
): Pick<HSPoint, "x" | "y"> {
  return {
    x: (point.x - frame.x) / frame.w,
    y: (point.y - frame.y) / frame.h,
  };
}
export function tileFrame(screen: HSRect, [x, y, w, h]: Tile): HSRect {
  return new HSRect(
    screen.x + screen.w * x,
    screen.y + screen.h * y,
    screen.w * w,
    screen.h * h,
  );
}
export const normalizeDelta = (
  frame: HSRect,
  edge: Edge,
  delta: number,
): number =>
  delta / (edge === "left" || edge === "right" ? frame.w : frame.h);
export type EdgeChange = {
  edge: Edge;
  delta: number;
};

export const edgePosition = (
  frame: HSRect,
  edge: Edge,
): number => bounds(frame)[edges.indexOf(edge)];

const edges = ["left", "right", "top", "bottom"] as const;
export type Edge = (typeof edges)[number];

const bounds = ({ x, y, w, h }: HSRect) => [x, x + w, y, y + h] as const;

export function changedEdges(
  expected: HSRect,
  actual: HSRect,
  tolerance: number = 2,
): EdgeChange[] {
  const eBounds = bounds(expected);
  const aBounds = bounds(actual);
  return edges
    .map((edge, i) => ({ edge, delta: aBounds[i] - eBounds[i] }))
    .filter(({ delta }) => Math.abs(delta) > tolerance);
}
export type GeometryChange = "none" | "move" | "resize";

export function classifyGeometryChange(
  expected: HSRect,
  actual: HSRect,
  tolerance: number = 2,
): GeometryChange {
  const diff = {
    x: Math.abs(expected.x - actual.x),
    y: Math.abs(expected.y - actual.y),
    w: Math.abs(expected.w - actual.w),
    h: Math.abs(expected.h - actual.h),
  };
  if (diff.w > tolerance || diff.h > tolerance) return "resize";
  if (diff.x > tolerance || diff.y > tolerance) return "move";
  return "none";
}
export function tile(
  layout: Tile,
  win: HSWindow | null = hs.window.focusedWindow(),
  duration?: number,
): boolean {
  const frame = win?.screen?.frame;
  if (!win || !frame) return false;
  return win.moveAndResize(tileFrame(frame, layout), duration);
}

function framesEqual(a: HSRect, b: HSRect, tolerance = 2): boolean {
  return (
    Math.max(
      Math.abs(a.x - b.x),
      Math.abs(a.y - b.y),
      Math.abs(a.w - b.w),
      Math.abs(a.h - b.h),
    ) <= tolerance
  );
}

export function cycleTile(
  layouts: Tile[],
  win = hs.window.focusedWindow(),
  duration?: number,
): boolean {
  const screen = win?.screen?.frame;
  if (!win || !screen || layouts.length === 0) return false;
  const current = win.frame;
  if (!current) return false;
  const index = layouts.findIndex((layout) =>
    framesEqual(current, tileFrame(screen, layout)),
  );
  const next = (index + 1) % layouts.length;
  return tile(layouts[next], win, duration);
}
export type Direction = "left" | "right" | "top" | "bottom";

function directionalTile(direction: Direction, size: number): Tile {
  switch (direction) {
    case "left":
      return [0, 0, size, 1];

    case "right":
      return [1 - size, 0, size, 1];

    case "top":
      return [0, 0, 1, size];

    case "bottom":
      return [0, 1 - size, 1, size];
  }
}

export function tileDirection(
  direction: Direction,
  win = hs.window.focusedWindow(),
  duration?: number,
): boolean {
  const sizes = [1 / 2, 2 / 3, 1 / 3];

  return cycleTile(
    sizes.map((size) => directionalTile(direction, size)),
    win,
    duration,
  );
}
