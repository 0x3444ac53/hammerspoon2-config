import {setupSpoons} from "./spoons"
import {setupKeybinds} from "./keys"
import { organiseDirectory, watchDirectory } from "./files"
setupSpoons()
setupKeybinds()
organiseDirectory("~/Downloads/")
const dw = watchDirectory("~/Downloads/")
dw.start()
