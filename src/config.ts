import {setupSpoons} from "./spoons"
import {setupKeybinds} from "./keys"
import { watchDirectory, organiseDirectory } from "./files";
setupSpoons()
setupKeybinds()
hs.spoons.use("RuleEngine", {
    source: "0x3444ac53/hs2-ruleengine",
    fn: () => {
        organiseDirectory("~/Downloads")
        watchDirectory("~/Downloads").start()
    },
});
