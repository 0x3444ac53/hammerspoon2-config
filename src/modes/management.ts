import { createMode } from "./modes";
import { showTaskResult } from "../utils/ui";

export const managementMode = createMode("Management", [
  {
    key: "r",
    description: "Reload Hammerspoon",
    transition: "stop",
    action: () => {
      hs.reload();
    },
  },
  {
    key: "b",
    description: "Rebuild Hammerspoon",
    transition: "stop",
    action: () =>
      hs.task
        .runAsync("/usr/bin/env", [
          "PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin",
          "/opt/homebrew/bin/npm",
          "--prefix",
          hs.appinfo.configDir,
          "run",
          "build",
        ])
        .then(
          result => showTaskResult("Build Successful", result),
          error => showTaskResult("Build Failed", error),
        ),
  },
]);
