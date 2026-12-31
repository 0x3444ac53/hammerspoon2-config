import {
  type Placement,
  type Tree,
  values,
  insert,
  insertAt,
  remove,
  layout,
  contains,
} from "./BSP";
import { tile } from "../utils/tiling";
import { drawPartitions, clearPartitions } from "./debug";
type WindowId = number;

type SpaceId = number;

type SpaceState = {
  tree: Tree<WindowId>;
  focusedId: WindowId | null;
};

const spaces = new Map<SpaceId, SpaceState>();

function getSpace(id: SpaceId): SpaceState {
  const existing = spaces.get(id);
  if (existing) return existing;

  const state: SpaceState = {
    tree: null,
    focusedId: null,
  };

  spaces.set(id, state);
  return state;
}
export function setFocusedWindow(
  id: WindowId,
  memberships: SpaceId[],
): void {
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

let debugEnabled = false;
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
  console.log(`[BSP] Reconciling ${id}: ${memberships}`);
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
