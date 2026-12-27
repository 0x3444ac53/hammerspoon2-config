type FilePath = string;
type FilePredicate = (path: FilePath) => boolean;
type FileAction = (path: FilePath) => () => FilePath | Promise<FilePath>;

type FileRule = {
  predicate: FilePredicate;
  action: FileAction;
};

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

function eligible(directory: FilePath): FilePredicate {
  const { all, not } = hs.spoons.RuleEngine;
  return all(isChildOf(directory), isFile, not(isHidden), not(isTemporary));
}

export function move(directory: FilePath) {
  return (source: FilePath) => (): FilePath => {
    const destination = `${directory}/${filename(source)}`;
    if (!hs.fs.isDirectory(directory) && !hs.fs.mkdir(directory)) {
      throw new Error(`unable to create ${directory}`);
    }
    if (hs.fs.exists(destination)) {
      throw new Error(`file already exist at ${destination}`);
    }
    if (!hs.fs.move(source, destination)) {
      throw new Error(`Unable to move ${source} to ${destination}`);
    }
    return destination;
  };
}

async function organiseSafely(
  directory: FilePath,
  path: FilePath,
  rules: readonly FileRule[],
): Promise<void> {
  try {
    await organise(directory, path, rules);
  } catch (error) {
    console.log(`Failed on ${path}:`, error);
  }
}

export function remove(path: FilePath): () => FilePath {
  return () => {
    if (hs.fs.deletePath(path)) {
      return path;
    } else {
      throw new Error(`Could not delete ${path}`);
    }
  };
}

export function organise(
  directory: FilePath,
  path: FilePath,
  rules: readonly FileRule[],
): FilePath | Promise<FilePath> | undefined {
  const root = hs.fs.pathToAbsolute(directory);
  if (root === null) throw new Error(`Cannot resolve ${directory}`);
  const isEligible = eligible(root);
  if (!isEligible(path)) return;
  const { evaluate } = hs.spoons.RuleEngine;
  const effect = evaluate(path, rules);
  return effect?.();
}

export function organiseDirectory(
  directory: FilePath,
  rules: readonly FileRule[],
): void {
  const root = hs.fs.pathToAbsolute(directory);
  if (root === null) throw new Error(`Cannot resolve ${directory}`);
  const items = hs.fs.list(root);
  if (items === null)
    throw new Error(`Cannot peek at contents of ${directory}`);
  items.forEach((item) => organiseSafely(directory, `${root}/${item}`, rules));
}

export function watchDirectory(
  directory: FilePath,
  rules: readonly FileRule[],
): HSPathWatcher {
  const root = hs.fs.pathToAbsolute(directory);
  if (root === null) throw new Error(`Cannot resolve ${directory}`);
  return hs.fs
    .createPathWatcher(root)
    .setCallback((paths, flags) => {
      paths.forEach((path, i) => {
        if (
          ["itemCreated", "itemRenamed"].some((flag) =>
            flags[i].includes(flag),
          ) &&
          !flags[i].includes("ownEvent")
        ) {
          organiseSafely(root, path, rules);
        }
      });
    })
    .start();
}
