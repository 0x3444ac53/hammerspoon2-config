import { createEngine } from "ruleengine";
import { booksAutomation } from "./books";
import { downloadsAutomation } from "./downloads";

export const fileWatchingEngine = createEngine();

fileWatchingEngine.register(booksAutomation);
fileWatchingEngine.register(downloadsAutomation);

export function setupFileWatching(): void {
  fileWatchingEngine.startAll();
}
