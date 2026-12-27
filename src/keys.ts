import { tile, tileDirection } from "./tiling";

export function setupKeybinds() {
    const mods = ["cmd", "ctrl"];

    hs.hotkey.bind(mods, "left",  () => tileDirection("left"));
    hs.hotkey.bind(mods, "right", () => tileDirection("right"));
    hs.hotkey.bind(mods, "up",    () => tileDirection("top"));
    hs.hotkey.bind(mods, "down",  () => tileDirection("bottom"));

    hs.hotkey.bind(mods, "m", () => tile([0, 0, 1, 1]));
}
