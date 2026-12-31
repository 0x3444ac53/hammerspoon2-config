import { mergeSources, rule, type Automation } from "ruleengine";
import {
  type FilePath,
  hasExtension,
  move,
} from "../utils/files";
import {
  type FileEvent,
  directorySource,
  directoryScanSource,
  fileEventTransform,
} from "./sources";
import { fileFilter } from "./filters";

const downloads = "~/Downloads";

export const downloadsAutomation: Automation<
  FilePath,
  FilePath,
  FileEvent
> = {
  name: "downloads",
  source: mergeSources(
    directoryScanSource(downloads),
    directorySource(downloads),
  ),
  transform: fileEventTransform,
  filter: fileFilter(downloads),
  rules: [
    rule(
      hasExtension("png", "jpg", "jpeg", "gif", "webp", "svg", "heic"),
      move(`${downloads}/Images`),
    ),
    rule(
      hasExtension("pdf", "doc", "docx", "txt", "odt", "epub"),
      move(`${downloads}/Documents`),
    ),
    rule(
      hasExtension("zip", "tar", "gz", "7z", "rar", "xz"),
      move(`${downloads}/Archives`),
    ),
    rule(
      hasExtension("mp4", "mov", "mkv", "webm"),
      move(`${downloads}/Videos`),
    ),
    rule(
      hasExtension("mp3", "wav", "flac", "m4a", "ogg"),
      move(`${downloads}/Audio`),
    ),
    rule(
      hasExtension("dmg", "pkg"),
      move(`${downloads}/Installers`),
    ),
    rule(
      hasExtension("puzzle", "solution"),
      move(`${downloads}/omFiles`),
    ),
    rule(
      hasExtension("jar"),
      move(`${downloads}/jars`),
    ),
    rule(
      hasExtension("ttf", "otf", "woff", "woff2"),
      move(`${downloads}/fonts`),
    ),
  ],
};
