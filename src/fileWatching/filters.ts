import { all, any, contramap, not } from "ruleengine";
import {
  type FilePath,
  type FilePredicate,
  isChildOf,
  isFile,
  isHidden,
  isTemporary,
} from "../utils/files";
import type { FileEvent } from "./sources";

function eligible(directory: FilePath): FilePredicate {
  const root = hs.fs.pathToAbsolute(directory);

  if (root === null)
    throw new Error(`Cannot resolve ${directory}`);

  return all(
    isChildOf(root),
    isFile,
    not(isHidden),
    not(isTemporary),
  );
}

const hasFlag = (flag: string) => (flags: string[]) =>
  flags.includes(flag);

export function fileFilter(directory: FilePath) {
  return all<FileEvent>(
    contramap(
      event => event.path,
      eligible(directory),
    ),
    contramap(
      event => event.flags,
      all(
        any(hasFlag("itemCreated"), hasFlag("itemRenamed")),
        not(hasFlag("ownEvent")),
      ),
    ),
  );
}
