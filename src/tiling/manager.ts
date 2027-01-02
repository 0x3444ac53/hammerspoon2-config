import {
  changedEdges,
  classifyGeometryChange,
  edgePosition,
  normalizeDelta,
  normalizePoint,
  tile,
  tileFrame,
} from "../utils/tiling";
import {
  contains,
  findBoundary,
  findPath,
  hitTest,
  insert,
  insertAt,
  layout,
  type Placement,
  remove,
  resize,
  swap,
  type Tile,
  tileAtPath,
  toggleSplit,
  type Tree,
  values,
} from "./BSP";
import { clearPartitions, drawPartitions } from "./debug";

type WindowId = number;

type SpaceId = number;
export function swapWindows(spaceId: SpaceId, a: WindowId, b: WindowId): void {
  const state = getSpace(spaceId);
  const tree = swap(state.tree, a, b);

  if (tree === state.tree) return;

  state.tree = tree;
  placeWindows(layout(tree, [0, 0, 1, 1]));
}
export function toggleWindowSplit(spaceId: SpaceId, id: WindowId): void {
  const space = getSpace(spaceId);
  const tree = toggleSplit(space.tree, id);

  if (tree === space.tree) return;

  space.tree = tree;
  placeWindows(layout(tree, [0, 0, 1, 1]));
}

export function withFocusedWindow(
  action: (spaceId: SpaceId, id: WindowId) => void,
): void {
  const window = hs.window.focusedWindow();
  if (!window) return;

  for (const { id: spaceId } of hs.window.spacesForID(window.id)) {
    action(spaceId, window.id);
  }
}
export function reconcileGeometry(spaceId: SpaceId, window: HSWindow): void {
  const tile = getWindowTile(spaceId, window.id);
  const actual = window.frame;
  const screen = window.screen;
  if (!tile || !screen || !actual) return;
  const expected = tileFrame(screen.frame, tile);
  const change = classifyGeometryChange(expected, actual);
  switch (change) {
    case "none":
      return;
    case "move":
      swapWindowAtPoint(spaceId, window.id, screen.frame, {
        x: actual.x + actual.w / 2,
        y: actual.y + actual.h / 2,
      });
      break;
    case "resize":
      resizeWindow(spaceId, window.id, expected, actual, screen.frame);
      break;
  }
}

const getWindowTile = (spaceId: SpaceId, id: WindowId): Tile | undefined =>
  layout(getSpace(spaceId).tree, [0, 0, 1, 1]).find((node) => node.value === id)
    ?.tile;

export function resizeWindow(
  spaceId: SpaceId,
  id: WindowId,
  expected: HSRect,
  actual: HSRect,
  frame: HSRect,
): void {
  const space = getSpace(spaceId);
  const changes = changedEdges(expected, actual);
  console.log(`[BSP] Resize ${id}: ${JSON.stringify(changes)}`);
  const path = findPath(space.tree, id);
  if (!path) return;
  const resized = changes
    .flatMap(({ edge }) => {
      const boundary = findBoundary(path, edge);
      return boundary ? [{ edge, index: boundary.index }] : [];
    })
    .toSorted(({ index: a }, { index: b }) => a - b)
    .reduce<Tree<WindowId>>((tree, { edge }) => {
      const path = findPath(tree, id);
      if (!path) return tree;
      const current = tileFrame(frame, tileAtPath(path));
      const delta = edgePosition(actual, edge) - edgePosition(current, edge);
      return resize(tree, id, edge, normalizeDelta(frame, edge, delta));
    }, space.tree);
  console.log("Before:", JSON.stringify(space.tree));
  console.log("After:", JSON.stringify(resized));
  space.tree = resized;

  placeWindows(layout(resized, [0, 0, 1, 1]));
}
export function swapWindowAtPoint(
  spaceId: SpaceId,
  id: WindowId,
  frame: HSRect,
  point: Pick<HSPoint, "x" | "y">,
): void {
  const state = getSpace(spaceId);
  const normedPoint = normalizePoint(frame, point);
  const target = hitTest(
    layout(state.tree, [0, 0, 1, 1]),
    normedPoint.x,
    normedPoint.y,
  );
  if (target && target.value !== id) {
    swapWindows(spaceId, id, target.value);
  } else {
    placeWindows(layout(state.tree, [0, 0, 1, 1]));
  }
}

type SpaceState = {
  tree: Tree<WindowId>;
  focusedId: WindowId | null;
  nextVerticle: boolean;
};

const spaces = new Map<SpaceId, SpaceState>();

function getSpace(id: SpaceId): SpaceState {
  const existing = spaces.get(id);
  if (existing) return existing;

  const state: SpaceState = {
    tree: null,
    focusedId: null,
    nextVerticle: true,
  };

  spaces.set(id, state);
  return state;
}
export function setFocusedWindow(id: WindowId, memberships: SpaceId[]): void {
  for (const spaceId of memberships) {
    focusWindow(getSpace(spaceId), id);
  }
}
export function reconcileAll(): void {
  const ids = new Set(
    [...spaces.values()].flatMap((state) => values(state.tree)),
  );

  for (const id of ids) {
    const memberships = hs.window.spacesForID(id).map((space) => space.id);

    reconcileWindow(id, memberships);
  }
}

const debugEnabled = false;
function updateDebug(placements: Placement<WindowId>[]): void {
  if (!debugEnabled) return;

  const screen = hs.screen.main();

  if (!screen) {
    clearPartitions();
    return;
  }

  drawPartitions(placements, screen);
}
function placeWindows(placements: Placement<WindowId>[]): void {
  for (const { value: id, tile: geometry } of placements) {
    const win = hs.window.forID(id);
    if (!win) continue;

    tile(geometry, win);
  }

  updateDebug(placements);
}
function insertWindow(state: SpaceState, id: WindowId): Tree<WindowId> {
  const { tree, focusedId } = state;
  if (contains(tree, id)) return tree;
  state.tree =
    tree && focusedId !== null && contains(tree, focusedId)
      ? insertAt(tree, focusedId, id)
      : insert(tree, id);

  state.focusedId = id;

  return state.tree;
}
function removeWindow(state: SpaceState, id: WindowId): Tree<WindowId> {
  state.tree = remove(state.tree, id);

  if (state.focusedId === id) {
    state.focusedId = null;
  }

  return state.tree;
}
function focusWindow(state: SpaceState, id: WindowId): void {
  if (!contains(state.tree, id)) return;
  state.focusedId = id;
}
export function addWindow(spaceId: SpaceId, id: WindowId): void {
  const state = getSpace(spaceId);
  if (contains(state.tree, id)) return;

  placeWindows(layout(insertWindow(state, id), [0, 0, 1, 1]));
}

export function deleteWindow(id: WindowId): void {
  for (const state of spaces.values()) {
    if (!contains(state.tree, id)) continue;

    placeWindows(layout(removeWindow(state, id), [0, 0, 1, 1]));
  }
}
export function initialise(): void {
  spaces.clear();

  const windows = hs.window
    .orderedWindows()
    .filter((win) => win.id > 0 && win.isStandard && win.isVisible);

  for (const win of windows) {
    const memberships = hs.window.spacesForID(win.id);

    for (const { id: spaceId } of memberships) {
      const state = getSpace(spaceId);

      state.tree = insert(state.tree, win.id);
      state.focusedId ??= win.id;
    }
  }

  for (const state of spaces.values()) {
    placeWindows(layout(state.tree, [0, 0, 1, 1]));
  }
}

export function reconcileWindow(id: WindowId, memberships: SpaceId[]): void {
  if (memberships.length === 0) return;

  // Remove from Spaces it no longer belongs to.
  for (const [spaceId, state] of spaces) {
    if (!contains(state.tree, id)) continue;
    if (memberships.includes(spaceId)) continue;

    placeWindows(layout(removeWindow(state, id), [0, 0, 1, 1]));
  }

  // Insert into Spaces it now belongs to.
  for (const spaceId of memberships) {
    addWindow(spaceId, id);
  }
}
