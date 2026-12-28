import { EventSource } from "../../../repos/RuleEngine/RuleEngine.spoon2/init";

type FilePath = string;
type FilePredicate = (path: FilePath) => boolean;
type FileAction = (path: FilePath) =>  FilePath | Promise<FilePath>;


// Helpers

const parent = (path: FilePath) => path.substring(0, path.lastIndexOf("/"));
const filename = (path: FilePath) => path.split("/").at(-1) ?? "";
// predicates

const isFile: FilePredicate = (path) => hs.fs.isFile(path);

const isHidden: FilePredicate = (path) => filename(path).startsWith(".");

// predicate factories
export function hasExtension(...extensions: string[]): FilePredicate {
  return (path: FilePath) =>
    extensions.some((extension) =>
      path.toLowerCase().endsWith(`.${extension.toLowerCase()}`),
    );
}
function isChildOf(directory: FilePath): FilePredicate {
  return (path) => parent(path) === directory;
}

// TempFile Pred
const isTemporary: FilePredicate = hasExtension(
  "part",
  "download",
  "crdownload",
  "tmp",
);

export function eligible(directory: FilePath): FilePredicate {
  const root = hs.fs.pathToAbsolute(directory);
  const { all, not } = hs.spoons.RuleEngine;
  if (root === null) throw new Error(`Cannot resolve ${directory}`);

  return all(isChildOf(root), isFile, not(isHidden), not(isTemporary));
}

export function move(directory: FilePath): FileAction {
  return (source: FilePath): FilePath => {
    const destination = `${directory}/${filename(source)}`;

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

export function scanDirectory(directory: FilePath): EventSource<FilePath> {
  return (emit) => {
    const root = hs.fs.pathToAbsolute(directory);
    if (root === null) throw new Error(`Cannot resolve ${directory}`);
    const items = hs.fs.list(root);
    if (items === null)
      throw new Error(`Cannot peek at contents of ${directory}`);
    items.forEach((item) => emit(`${root}/${item}`));
    return () => {}
  };
}

export function watchDirectory(
  directory: FilePath,
): EventSource<FilePath> {
  return (emit) => {
  const root = hs.fs.pathToAbsolute(directory);
  if (root === null) throw new Error(`Cannot resolve ${directory}`);
  const watcher = hs.fs.createPathWatcher(root).setCallback((paths, flags) => {
      paths.forEach((path, i) => {
        if (
          ["itemCreated", "itemRenamed"].some((flag) =>
            flags[i].includes(flag),
          ) &&
          !flags[i].includes("ownEvent")
        ) {
          emit(path);
        }
      });
    })
    .start();
  return () => watcher.stop()
  }
}
