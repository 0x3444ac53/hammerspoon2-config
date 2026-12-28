import { setupSpoons } from "./spoons";
import { setupKeybinds } from "./keys";
import {
  hasExtension,
  move,
  eligible,
  scanDirectory,
  watchDirectory,
} from "./files";
import { selectBook } from "./books";

setupSpoons();
setupKeybinds();

function protonDrive() {
  const cs = hs.fs.pathToAbsolute("~/Library/CloudStorage/");
  if (!cs) throw new Error("No CloudStorage");

  const proton = hs.fs.list(cs)?.find((name) =>
    name.includes("Proton"),
  );

  if (!proton) throw new Error("No Proton Drive");

  return `${cs}/${proton}`;
}

hs.spoons.use("RuleEngine", {
  source: "0x3444ac53/hs2-ruleengine",
  path: "~/repos/RuleEngine/RuleEngine.spoon2/",
  fn: () => {
    const { createEngine, mergeSources } = hs.spoons.RuleEngine;

    const engine = createEngine();

    const books = "~/.local/share/weechat/xfer/";
    const downloads = "~/Downloads";

    engine.register({
      name: "books",
      source: watchDirectory(books),
      filter: eligible(books),
      rules: [
        {
          predicate: hasExtension("txt.zip"),
          action: selectBook,
        },
        {
          predicate: hasExtension("epub"),
          action: move(`${protonDrive()}/Books`),
        },
      ],
    });

    engine.register({
      name: "downloads",
      source: mergeSources(
        scanDirectory(downloads),
        watchDirectory(downloads),
      ),
      filter: eligible(downloads),
      rules: [
        {
          predicate: hasExtension(
            "png", "jpg", "jpeg", "gif",
            "webp", "svg", "heic",
          ),
          action: move(`${downloads}/Images`),
        },
        {
          predicate: hasExtension(
            "pdf", "doc", "docx", "txt", "odt", "epub",
          ),
          action: move(`${downloads}/Documents`),
        },
        {
          predicate: hasExtension(
            "zip", "tar", "gz", "7z", "rar", "xz",
          ),
          action: move(`${downloads}/Archives`),
        },
        {
          predicate: hasExtension("mp4", "mov", "mkv", "webm"),
          action: move(`${downloads}/Videos`),
        },
        {
          predicate: hasExtension(
            "mp3", "wav", "flac", "m4a", "ogg",
          ),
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

    engine.startAll();

    console.log(engine.list());
  },
});
