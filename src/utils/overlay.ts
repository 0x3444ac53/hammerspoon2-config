export type Overlay = {
	show: () => void;
	hide: () => void;
};
function overlayFrame(frame: HSRect, width: number, height: number): HSRect {
	const margin = 20;
	return new HSRect(
		frame.x + frame.w - width - margin,
		frame.y + frame.h - height - margin,
		width,
		height,
	);
}

export type OverlayRow = {
	label: string;
	description: string;
};
export function createOverlay(text: string, rows: OverlayRow[] = []): Overlay {
	let canvas: HSCanvas | undefined;
	const width = 260;
	const headerHeight = 40;
	const rowHeight = 24;
	const bottomPadding = 12;
	const height = headerHeight + rows.length * rowHeight + bottomPadding;
	const horizontalPadding = 12;
	const labelWidth = 36;
	const columnGap = 12;
	const descriptionWidth =
		width - 2 * horizontalPadding - labelWidth - columnGap;
	const show = () => {
		if (!canvas) {
			const screen = hs.screen.main();
			if (!screen) throw new Error("omg why isn't there a screen");
			canvas = hs.canvas.create(overlayFrame(screen.fullFrame, width, height));
			const rowElements = rows.flatMap<
				Parameters<HSCanvas["appendElements"]>[0][number]
			>((row, index) => {
				const y = headerHeight + index * rowHeight;
				return [
					{
						type: "text",
						text: row.label,
						frame: { x: horizontalPadding, y: y, w: labelWidth, h: rowHeight },
						textAlignment: "center",
						textSize: 13,
					},
					{
						type: "text",
						textSize: 13,
						text: row.description,
						frame: {
							x: horizontalPadding + labelWidth + columnGap,
							y: y,
							w: descriptionWidth,
							h: rowHeight,
						},
						textAlignment: "left",
					},
				];
			});
			canvas.appendElements([
				{
					type: "rectangle",
					action: "fill",
					fillColor: { red: 0.2, green: 0.5, blue: 0.9, alpha: 1 },
					radius: 2,
				},
				{
					type: "text",
					text: text,
					frame: { x: 0, y: 0, w: canvas.frame().w, h: headerHeight },
					textAlignment: "center",
				},
				...rowElements,
			]);
		}
		canvas.show();
	};
	const hide = () => {
		if (canvas) {
			canvas.destroy();
			canvas = undefined;
		}
	};
	return {
		show,
		hide,
	};
}
