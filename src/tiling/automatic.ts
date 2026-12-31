import { mergeSources, rule, type Automation } from "ruleengine";
import {
  spaceSource,
  windowSource,
  type WindowEvent,
  type SpaceEvent,
} from "./sources";
import {
  reconcileAll,
  reconcileWindow,
  deleteWindow,
  setFocusedWindow,
} from "./manager";

type TilingEvent = WindowEvent | SpaceEvent;
export const automaticTiling: Automation<TilingEvent, void> = {
  name: "automatic-tiling",
  source: mergeSources<TilingEvent>(
    spaceSource(),
    windowSource([
      "windowVisible",
      "windowNotVisible",
      "windowDestroyed",
      "windowFocused",
      "windowInCurrentSpace",
      "windowNotInCurrentSpace",
    ]),
  ),
  filter: (event) => {
    if (event.type === "spaceChange") return true;

    const { type, id, window, spaces } = event;

    if (type === "windowNotVisible" || type === "windowDestroyed") return true;

    return id > 0 && window.isStandard && window.isVisible && spaces.length > 0;
  },
  rules: [
    rule(
      (event: TilingEvent) => event.type === "spaceChange",
      () => reconcileAll(),
    ),
    rule(
      (event: TilingEvent) =>
        event.type === "windowInCurrentSpace" ||
        event.type === "windowVisible" ||
        event.type === "windowNotInCurrentSpace",
      ({ id, spaces }) => reconcileWindow(id, spaces),
    ),
    rule(
      (event: TilingEvent) =>
        event.type === "windowNotVisible" || event.type === "windowDestroyed",
      ({ id }) => deleteWindow(id),
    ),
    rule(
      (event: TilingEvent) => event.type === "windowFocused",
      ({ id, spaces }) => setFocusedWindow(id, spaces),
    ),
  ],
};

export const spaceDebug: Automation<WindowEvent, void> = {
  name: "space-debug",
  filter: () => true,
  source: windowSource([
    "windowVisible",
    "windowNotVisible",
    "windowInCurrentSpace",
    "windowNotInCurrentSpace",
    "windowOnScreen",
    "windowNotOnScreen",
    "windowFocused",
  ]),
  rules: [
    rule(
      (_event: WindowEvent) => true,
      ({ type, id }) => {
        console.log(
          JSON.stringify({
            type,
            id,
            spaces: hs.window.spacesForID(id).map((space) => space.id),
          }),
        );
      },
    ),
  ],
};
