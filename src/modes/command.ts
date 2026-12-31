import { managementMode } from "./management";
import { tilingMode } from "./tiling";
import { createMode } from "./modes";

export const commandMode = createMode("command-mode", [
  {
    key: "t",
    description: "Tiling Mode",
    action: () => {
      commandMode.stop();
      tilingMode.start(() => commandMode.start());
    },
  },
  {
    key: "v",
    description: "Management Mode",
    action: () => {
      commandMode.stop();
      managementMode.start(() => commandMode.start());
    },
  },
]);
