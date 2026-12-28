export type FilePath = string;
export type FilePredicate = (path: FilePath) => boolean;
export type FileAction = (path: FilePath) => FilePath | Promise<FilePath>;

// Helpers

const parent = (path: FilePath) => path.substring(0, path.lastIndexOf("/"));
const filename = (path: FilePath) => path.split("/").at(-1) ?? "";
// predicates

export const isFile: FilePredicate = (path) => hs.fs.isFile(path);

export const isHidden: FilePredicate = (path) => filename(path).startsWith(".");

// predicate factories
export function hasExtension(...extensions: string[]): FilePredicate {
	return (path: FilePath) =>
		extensions.some((extension) =>
			path.toLowerCase().endsWith(`.${extension.toLowerCase()}`),
		);
}
export function isChildOf(directory: FilePath): FilePredicate {
	return (path) => parent(path) === directory;
}

// TempFile Pred
export const isTemporary: FilePredicate = hasExtension(
	"part",
	"download",
	"crdownload",
	"tmp",
);

export function move(directory: FilePath, newFileName?: string): FileAction {
	return (source: FilePath): FilePath => {
		const destination = `${directory.replace(/\/$/, "")}/${
		  (newFileName ??
		  filename(source)).replace(/\/^/, "")
		}`;
    console.log(destination);
		if (!hs.fs.isDirectory(directory) && !hs.fs.mkdir(directory)) {
			throw new Error(`Unable to create ${directory}`);
		}
		if (hs.fs.exists(destination)) {
			throw new Error(`File already exists at ${destination}`);
		}
		if (!hs.fs.move(source, destination)) {
			throw new Error(`Unable to move ${source} to ${destination}`);
		}
		return destination;
	};
}
export function remove(path: FilePath): FilePath {
	if (hs.fs.deletePath(path)) {
		return path;
	} else {
		throw new Error(`Could not delete ${path}`);
	}
}

export function scanDirectory(directory: FilePath): FilePath[] {
	const root = hs.fs.pathToAbsolute(directory);
	if (root === null) throw new Error(`Cannot resolve ${directory}`);
	const items = hs.fs.list(root);
	if (items === null)
		throw new Error(`Cannot peek at contents of ${directory}`);
	return items.map((item) => `${root}/${item}`);
}
export function watchDirectory(directory: FilePath): HSPathWatcher {
	const root = hs.fs.pathToAbsolute(directory);

	if (root === null) throw new Error(`Cannot resolve ${directory}`);

	return hs.fs.createPathWatcher(root);
}
