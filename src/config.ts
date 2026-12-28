import { setupKeybinds } from "./keys";
import { engine } from "./rules";
import { setupSpoons } from "./spoons";

setupSpoons();
setupKeybinds();
engine.startAll();
console.log(engine.list());
