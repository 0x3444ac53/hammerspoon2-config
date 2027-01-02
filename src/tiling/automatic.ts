import { type Automation, mergeSources, rule } from "ruleengine";
import { eventTapSource, type TapEvent } from "../utils/commands";
import {
	deleteWindow,
	reconcileAll,
	reconcileGeometry,
	reconcileWindow,
	setFocusedWindow,
} from "./manager";
import {
	type SpaceEvent,
	spaceSource,
	type WindowEvent,
	windowSource,
} from "./sources";

type TilingEvent = WindowEvent | SpaceEvent;
export const automaticTiling: Automation<TilingEvent, void> = {
	name: "automatic-tiling",
	source: mergeSources<TilingEvent>(
		spaceSource(),
		windowSource([
			"windowVisible",
			"windowNotVisible",
			"windowDestroyed",
			"windowFocused",
			"windowInCurrentSpace",
			"windowNotInCurrentSpace",
			"windowMoved",
		]),
	),
	filter: (event) => {
		if (event.type === "spaceChange") return true;

		const { type, id, window, spaces } = event;

		if (type === "windowNotVisible" || type === "windowDestroyed") return true;

		return id > 0 && window.isStandard && window.isVisible && spaces.length > 0;
	},
	rules: [
		rule(
			(event: TilingEvent) => event.type === "windowMoved",
			({ window, spaces }) => {
				for (const spaceId of spaces) {
					reconcileGeometry(spaceId, window);
				}
			},
		),
		rule(
			(event: TilingEvent) => event.type === "spaceChange",
			() => reconcileAll(),
		),
		rule(
			(event: TilingEvent) =>
				event.type === "windowInCurrentSpace" ||
				event.type === "windowVisible" ||
				event.type === "windowNotInCurrentSpace",
			({ id, spaces }) => reconcileWindow(id, spaces),
		),
		rule(
			(event: TilingEvent) =>
				event.type === "windowNotVisible" || event.type === "windowDestroyed",
			({ id }) => deleteWindow(id),
		),
		rule(
			(event: TilingEvent) => event.type === "windowFocused",
			({ id, spaces }) => setFocusedWindow(id, spaces),
		),
	],
};

export const spaceDebug: Automation<WindowEvent, void> = {
	name: "space-debug",
	filter: () => true,
	source: windowSource([
		"windowVisible",
		"windowNotVisible",
		"windowInCurrentSpace",
		"windowNotInCurrentSpace",
		"windowOnScreen",
		"windowNotOnScreen",
		"windowFocused",
	]),
	rules: [
		rule(
			(_event: WindowEvent) => true,
			({ type, id }) => {
				console.log(
					JSON.stringify({
						type,
						id,
						spaces: hs.window.spacesForID(id).map((space) => space.id),
					}),
				);
			},
		),
	],
};

export const geometryDebug: Automation<WindowEvent, void> = {
	name: "geometry-debug",
	source: windowSource(["windowMoved"]),
	filter: () => true,
	rules: [
		rule(
			() => true,
			({ type, id, window }) => {
				const frame = window.frame;
				if (!frame) return;

				console.log(
					JSON.stringify({
						timestamp: Date.now(),
						type,
						id,
						frame: {
							x: frame.x,
							y: frame.y,
							w: frame.w,
							h: frame.h,
						},
					}),
				);
			},
		),
	],
};
export const mouseDebug: Automation<TapEvent, void> = {
	name: "mouse-debug",
	source: eventTapSource([
		hs.eventtap.eventTypes.leftMouseDown,
		hs.eventtap.eventTypes.leftMouseUp,
	]),
	filter: () => true,
	rules: [
		rule(
			() => true,
			(event) => console.log(JSON.stringify(event.name)),
		),
	],
};
