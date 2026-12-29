import type { Rule } from "ruleengine";
import { createEngine } from "ruleengine";
import type { TapEvent } from "../utils/commands";

import { isKey, keyboardSource, withIdleTimeout } from "../utils/commands";
import { createOverlay } from "../utils/overlay";

export type Keybinding = {
  key: string;
  description: string;
  action: Rule<TapEvent, void>["action"];
  transition?: "stay" | "exit" | "stop";
};
export type Mode = {
  start: (onExit?: () => void) => void;
  stop: () => void;
};

export function createMode(
  name: string,
  keybinds: Keybinding[],
  timeout: number | undefined = 5,
): Mode {
  const bindings = [
    {
      key: "escape",
      description: "Exit",
      transition: "exit",
      action: () => { },
    },
    ...keybinds,
  ];
  let onExit: (() => void) | undefined;
  const mode = createEngine();
  const overlay = createOverlay(
    name.toUpperCase(),
    bindings.map(({ key, description }) => ({
      label: key,
      description,
    })),
  );
  const rules = bindings.map(({ key, action, transition = "stay" }) => ({
    predicate: isKey(key),
    action: (event: TapEvent) => {
      switch (transition) {
        case "exit":
          exit();
          break;
        case "stop":
          stop();
          break;
      }
      return action(event);
    },
  }));
  mode.register({
    name,
    source: withIdleTimeout(
      keyboardSource([hs.eventtap.eventTypes.keyDown], true),
      timeout,
      () => stop(),
    ),
    filter: () => true,
    rules,
  });
  const start: Mode["start"] = (callback) => {
    overlay.show();
    onExit = callback;
    mode.startAll();
  };
  const stop: Mode["stop"] = () => {
    mode.stopAll();
    overlay.hide();
    onExit = undefined;
  };
  const exit = (): void => {
    const callback = onExit;
    stop();
    callback?.();
  };
  return {
    start,
    stop,
  };
}
