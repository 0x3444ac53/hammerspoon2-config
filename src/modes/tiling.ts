import { tileDirection } from "../utils/tiling";
import { createMode } from ".";

export const tilingMode = createMode("tiling", [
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
