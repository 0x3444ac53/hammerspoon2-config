import { createEngine, rule } from "ruleengine";
import { hotkeySource } from "../utils/commands";
import { commandMode } from "./command";

export const modeEngine = createEngine();

modeEngine.register({
  name: "command-activation",
  source: hotkeySource(["cmd"], "space"),
  filter: () => true,
  rules: [
    rule(
      () => true,
      () => {
        commandMode.start();
        console.log("command mode");
      },
    ),
  ],
});

export function setupModes(): void {
  modeEngine.startAll();
}
