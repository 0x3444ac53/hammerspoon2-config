import { rule, type Automation } from "ruleengine";
import {
  chooseBook,
  extractSearchResults,
  parseSearchResults,
} from "../utils/books";
import {
  type FilePath,
  hasExtension,
  move,
  remove,
} from "../utils/files";
import {
  type FileEvent,
  directorySource,
  fileEventTransform,
} from "./sources";
import { fileFilter } from "./filters";

const books = "~/.local/share/weechat/xfer/";

function protonDrive(): FilePath {
  const cs = hs.fs.pathToAbsolute("~/Library/CloudStorage/");
  if (!cs) throw new Error("No CloudStorage");

  const proton = hs.fs.list(cs)?.find(name => name.includes("Proton"));
  if (!proton) throw new Error("No Proton Drive");

  return `${cs}/${proton}`;
}

function sanitise(value: string): string {
  return value
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function processSearchResults(path: FilePath): Promise<FilePath> {
  return extractSearchResults(path)
    .then(parseSearchResults)
    .then(chooseBook)
    .then(hs.pasteboard.writeString)
    .then(() => remove(path));
}

function processEpub(path: FilePath): Promise<FilePath> {
  return hs.task
    .runAsync("/opt/homebrew/bin/exiftool", [
      "-json",
      "-Title",
      "-Creator",
      path,
    ])
    .then(({ stdout }) => JSON.parse(stdout)[0])
    .then(({ Title, Creator }) => {
      const title = sanitise(Title ?? "");
      const authors = [Creator ?? []]
        .flat()
        .filter(Boolean)
        .join(", ");

      if (!title) return undefined;

      return authors
        ? `${authors} - ${title}.epub`
        : `${title}.epub`;
    })
    .then(name => name ? move(books, name)(path) : path)
    .then(path => move(`${protonDrive()}/Books`)(path));
}

export const booksAutomation: Automation<
  FilePath,
  FilePath,
  FileEvent
> = {
  name: "books",
  source: directorySource(books),
  transform: fileEventTransform,
  filter: fileFilter(books),
  rules: [
    rule(hasExtension("txt.zip"), processSearchResults),
    rule(hasExtension("epub"), processEpub),
  ],
};
