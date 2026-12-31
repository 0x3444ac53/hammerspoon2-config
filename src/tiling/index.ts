import { createEngine } from "ruleengine";
import { automaticTiling } from "./automatic";
import { initialise } from "./manager";
export const tilingEngine = createEngine();
let active = false;
tilingEngine.register(automaticTiling);

export function startTiling(): void {
  if (active) return;

  initialise();
  tilingEngine.startAll();
  active = true;
}

export function stopTiling(): void {
  if (!active) return;

  tilingEngine.stopAll();
  active = false;
}

export function isTilingActive(): boolean {
  return active;
}

export function toggleTiling(): void {
  if (active) {
    stopTiling();
  } else {
    startTiling();
  }
}
