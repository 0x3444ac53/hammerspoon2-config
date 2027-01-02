import { managementMode } from "./management";
import { createMode } from "./modes";
import { tilingMode } from "./tiling";

export const commandMode = createMode("command-mode", [
	{
		key: "t",
		description: "Tiling Mode",
		action: () => {
			commandMode.stop();
			tilingMode.start(() => commandMode.start());
		},
	},
	{
		key: "v",
		description: "Management Mode",
		action: () => {
			commandMode.stop();
			managementMode.start(() => commandMode.start());
		},
	},
]);
