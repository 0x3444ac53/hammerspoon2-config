import { toggleTiling } from "../tiling";
import { toggleWindowSplit, withFocusedWindow } from "../tiling/manager";
import { tileDirection } from "../utils/tiling";
import { createMode } from "./modes";
export const tilingMode = createMode("tiling", [
	{
		key: "t",
		transition: "stop",
		description: "BSP toggle",
		action: () => {
	 		toggleTiling();
		},
	},
	{
	key: "r",
	description: "Rotate split",
	action: () => withFocusedWindow(toggleWindowSplit),
  },
	{
		key: "h",
		description: "Tile Left",
		action: () => {
			tileDirection("left");
		},
	},
	{
		key: "l",
		description: "Tile Right",
		action: () => {
			tileDirection("right");
		},
	},
	{
		key: "j",
		description: "Tile Bottom",
		action: () => {
			tileDirection("bottom");
		},
	},
	{
		key: "k",
		description: "Tile Top",
		action: () => {
			tileDirection("top");
		},
	},
]);
