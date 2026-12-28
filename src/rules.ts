import { chooseBook, extractSearchResults, parseSearchResults } from "./books";
import {
	type FilePath,
	type FilePredicate,
	hasExtension,
	isChildOf,
	isFile,
	isHidden,
	isTemporary,
	move,
	remove,
	scanDirectory,
	watchDirectory,
} from "./files";

const {
	createEngine,
	mergeSources,
	fromIterable,
	fromSubscription,
	any,
	all,
	not,
	contramap,
} = hs.spoons.load("RuleEngine", {
	path: "~/repos/RuleEngine/RuleEngine.spoon2/",
});

type WatcherCallback = Parameters<HSPathWatcher["setCallback"]>[0];
export function subscribeDirectory(directory: FilePath) {
	return (callback: WatcherCallback) =>
		watchDirectory(directory).setCallback(callback);
}

function protonDrive() {
	const cs = hs.fs.pathToAbsolute("~/Library/CloudStorage/");
	if (!cs) throw new Error("No CloudStorage");

	const proton = hs.fs.list(cs)?.find((name) => name.includes("Proton"));

	if (!proton) throw new Error("No Proton Drive");

	return `${cs}/${proton}`;
}

function eligible(directory: FilePath): FilePredicate {
	const root = hs.fs.pathToAbsolute(directory);
	if (root === null) throw new Error(`Cannot resolve ${directory}`);
	return all(isChildOf(root), isFile, not(isHidden), not(isTemporary));
}

const hasFlag = (flag: string) => (flags: string[]) => flags.includes(flag);

const books = "~/.local/share/weechat/xfer/";
const downloads = "~/Downloads";
const fileEventTransform = (event: { path: FilePath }) => event.path;

function fileFilter(directory: FilePath) {
	return all<{ path: FilePath; flags: string[] }>(
		contramap((event) => event.path, eligible(directory)),
		contramap(
			(event) => event.flags,
			all(
				any(hasFlag("itemCreated"), hasFlag("itemRenamed")),
				not(hasFlag("ownEvent")),
			),
		),
	);
}

const downloadsSource = mergeSources(
	fromIterable(
		() => scanDirectory(downloads),
		(path) => ({ path, flags: ["itemCreated"] }),
	),
	fromSubscription(subscribeDirectory(downloads), (paths, flags) =>
		paths.map((path, i) => ({
			path,
			flags: flags[i],
		})),
	),
);
const bookSource = fromSubscription(subscribeDirectory(books), (paths, flags) =>
	paths.map((path, i) => ({
		path,
		flags: flags[i],
	})),
);
export const engine = createEngine();

engine.register({
	name: "books",
	source: bookSource,
	transform: fileEventTransform,
	filter: fileFilter(books),
	rules: [
		{
			predicate: hasExtension("txt.zip"),
			action: (path) =>
				extractSearchResults(path)
					.then(parseSearchResults)
					.then(chooseBook)
					.then(hs.pasteboard.writeString)
					.then(() => remove(path)),
		},
		{
			predicate: hasExtension("epub"),
			action: (path) =>
				hs.task
					.runAsync("/opt/homebrew/bin/exiftool", [
						"-json",
						"-Title",
						"-Creator",
						path,
					])
					.then(({ stdout }) => JSON.parse(stdout)[0])
					.then(({ Title, Creator }) => {
						const sanitise = (value: string) =>
							value
								.replace(/[<>:"/\\|?*\p{Cc}]/gu, "")
								.replace(/\s+/g, " ")
								.trim();
						const title = sanitise(Title ?? "");
						const authors = [Creator ?? []]
							.flat()
							.map((value) => value)
							.filter(Boolean)
							.join(", ");
						if (!title) return undefined;
						return authors ? `${authors} - ${title}.epub` : `${title}.epub`;
					})
					.then((name) => {
						return name ? move(books, name)(path) : path;
					})
					.then(move(`${protonDrive()}/Books`)),
		},
	],
});

engine.register({
	name: "downloads",
	source: downloadsSource,
	transform: fileEventTransform,
	filter: fileFilter(downloads),
	rules: [
		{
			predicate: hasExtension(
				"png",
				"jpg",
				"jpeg",
				"gif",
				"webp",
				"svg",
				"heic",
			),
			action: move(`${downloads}/Images`),
		},
		{
			predicate: hasExtension("pdf", "doc", "docx", "txt", "odt", "epub"),
			action: move(`${downloads}/Documents`),
		},
		{
			predicate: hasExtension("zip", "tar", "gz", "7z", "rar", "xz"),
			action: move(`${downloads}/Archives`),
		},
		{
			predicate: hasExtension("mp4", "mov", "mkv", "webm"),
			action: move(`${downloads}/Videos`),
		},
		{
			predicate: hasExtension("mp3", "wav", "flac", "m4a", "ogg"),
			action: move(`${downloads}/Audio`),
		},
		{
			predicate: hasExtension("dmg", "pkg"),
			action: move(`${downloads}/Installers`),
		},
		{
			predicate: hasExtension("puzzle", "solution"),
			action: move(`${downloads}/omFiles`),
		},
		{
			predicate: hasExtension("jar"),
			action: move(`${downloads}/jars`),
		},
		{
			predicate: hasExtension("ttf", "otf", "woff", "woff2"),
			action: move(`${downloads}/fonts`),
		},
	],
});
