import {setupSpoons} from "./spoons"
import {setupKeybinds} from "./keys"
setupSpoons()
setupKeybinds()
hs.spoons.use(
  "RuleEngine",
  {source: "0x3444ac53/hs2-RuleEngine"}
  ).then(async () => {
    const {organiseDirectory, watchDirectory} = await import("./files");
    organiseDirectory("~/Downloads/")
    watchDirectory("~/Downloads/")
  })
