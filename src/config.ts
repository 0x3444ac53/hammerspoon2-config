import { setupSpoons } from "./spoons";
import { setupKeybinds } from "./keys";
import { hasExtension, move, organiseDirectory, watchDirectory } from "./files";
import { selectBook } from "./books";

setupSpoons();
setupKeybinds();

function protonDrive() {
  const cs = hs.fs.pathToAbsolute("~/Library/CloudStorage/");
  if (!cs) {
    throw new Error("No CloudStorage");
  }
  return `${cs}/${hs.fs.list(cs)?.find((name) => name.includes("Proton"))}`;
}

hs.spoons.use("RuleEngine", {
  source: "0x3444ac53/hs2-ruleengine",
  path: "~/repos/RuleEngine/RuleEngine.spoon2/",
  fn: () => {
    const books = "~/.local/share/weechat/xfer/";
    const bookHelper = [
      {
        predicate: hasExtension("txt.zip"),
        action: selectBook,
      },
      {
        predicate: hasExtension("epub"),
        action: move(`${protonDrive()}/Books`),
      },
    ];
    watchDirectory(books, bookHelper);

    const downloads = "~/Downloads";
    const downloadRules = [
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
    ];
    organiseDirectory(downloads, downloadRules);
    watchDirectory(downloads, downloadRules);
  },
});
