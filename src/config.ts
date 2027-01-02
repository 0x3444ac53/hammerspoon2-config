import { setupFileWatching } from "./fileWatching";
import { setupKeybinds } from "./keys";
import { setupModes } from "./modes";
import { setupSpoons } from "./spoons";

setupSpoons();
setupKeybinds();
setupModes();
setupFileWatching();
