export type Tile = [
    x: number,
    y: number,
    w: number,
    h: number,
]

function tileFrame(screen: HSRect, [x, y, w, h]: Tile): HSRect {
    return new HSRect(
        screen.x + screen.w * x,
        screen.y + screen.h * y,
        screen.w * w,
        screen.h * h
    );
}

export function tile(
    layout: Tile,
    win: HSWindow | null = hs.window.focusedWindow(),
    duration?: number,
): boolean {
    const frame = win?.screen?.frame
    if (!win || !frame) return false;
    return win.moveAndResize(
      tileFrame(frame, layout),
      duration
    );
}

function framesEqual(a: HSRect, b: HSRect, tolerance = 2): boolean {
    return Math.max(
        Math.abs(a.x - b.x),
        Math.abs(a.y - b.y),
        Math.abs(a.w - b.w),
        Math.abs(a.h - b.h)
    ) <= tolerance;
}

export function cycleTile(
    layouts: Tile[],
    win = hs.window.focusedWindow(),
    duration?: number
): boolean {
  const screen = win?.screen?.frame
  if (!win || !screen || layouts.length === 0) return false
  const current = win.frame;
  if (!current) return false;
  const index = layouts.findIndex(
    layout => framesEqual(current, tileFrame(screen, layout)))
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
    duration?: number
): boolean {
    const sizes = [1/2, 2/3, 1/3];

    return cycleTile(
        sizes.map(size => directionalTile(direction, size)),
        win,
        duration
    );
}
