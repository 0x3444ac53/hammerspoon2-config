const shellQuote = (value: string): string =>
	`'${value.replace(/'/g, "'\\''")}'`;

export async function extractSearchResults(path: string): Promise<string> {
	const result = await hs.task.shell(`/usr/bin/unzip -p ${shellQuote(path)}`);

	if (result.exitCode !== 0)
		throw new Error(
			`"/usr/bin/unzip -p ${shellQuote(path)}" exited ${result.exitCode}: ${result.stderr}`,
		);

	return result.stdout;
}

export function parseSearchResults(contents: string): string[] {
	return contents.split(/\r?\n/).filter((val) => val.startsWith("!"));
}

export function chooseBook(results: string[]): Promise<string> {
	return new Promise<string>((resolve, reject) => {
		const choices = results.map((text) => ({ text }));
		const chooser = hs.chooser.create().setChoices(choices);

		chooser.placeholder = "Search Results...";

		chooser.onSelect = (item) => {
			if (item === null) {
				reject(new Error("Book selection cancelled"));
			} else {
				resolve(item.text);
			}
		};

		chooser.show();
	});
}

export function copyToClipboard(text: string): string {
	hs.pasteboard.writeString(text);
	return text;
}

