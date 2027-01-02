type EventTypes = Parameters<typeof hs.eventtap.addWatcher>[0];

type TapCallback = Parameters<typeof hs.eventtap.addWatcher>[1];
export type TapEvent = Parameters<TapCallback>[0];
type Source<T> = (emit: (event: T) => void) => () => void;

export function withIdleTimeout<T>(
	source: Source<T>,
	seconds: number,
	onTimeout: () => void,
): Source<T> {
	return (emit) => {
		const timer = hs.timer.doAfter(seconds, onTimeout);
		const stop = source((event) => {
			timer.setNextTrigger(seconds);
			emit(event);
		});
		return () => {
			timer.stop();
			stop();
		};
	};
}
export function hotkeySource(
	modifiers: string[],
	key: string,
): (emit: (event: void) => void) => () => void {
	return (emit) => {
		const hk = hs.hotkey.bind(modifiers, key, emit);
		if (!hk) throw new Error("COULD NOT BIND");
		return () => hk?.destroy();
	};
}

export function eventTapSource(
	events: EventTypes,
	consume: boolean = false,
): (emit: (event: TapEvent) => void) => () => void {
	return (emit) => {
		const et = hs.eventtap.addWatcher(events, (event) => {
			emit(event);
			return consume ? hs.eventtap.consume : hs.eventtap.emit;
		});

		if (!et) throw new Error("COULD NOT TAP EVENTS");

		et.start();
		return () => hs.eventtap.removeWatcher(et);
	};
}

export function isKey(key: number | string): (event: TapEvent) => boolean {
	const keyCode = typeof key === "number" ? key : hs.keycodes.map[key];
	return (event) => event.keyCode === keyCode;
}
