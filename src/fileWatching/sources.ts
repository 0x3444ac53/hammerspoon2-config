import {
  fromIterable,
  fromSubscription,
  type EventSource,
} from "ruleengine";
import {
  type FilePath,
  scanDirectory,
  watchDirectory,
} from "../utils/files";

export type FileEvent = {
  path: FilePath;
  flags: string[];
};
export const fileEventTransform = (event: FileEvent): FilePath =>
  event.path;
type WatcherCallback = Parameters<HSPathWatcher["setCallback"]>[0];

function subscribeDirectory(directory: FilePath) {
  return (callback: WatcherCallback) =>
    watchDirectory(directory).setCallback(callback);
}

export function directorySource(
  directory: FilePath,
): EventSource<FileEvent> {
  return fromSubscription(
    subscribeDirectory(directory),
    (paths, flags) =>
      paths.map((path, i) => ({
        path,
        flags: flags[i],
      })),
  );
}

export function directoryScanSource(
  directory: FilePath,
): EventSource<FileEvent> {
  return fromIterable(
    () => scanDirectory(directory),
    (path) => ({
      path,
      flags: ["itemCreated"],
    }),
  );
}
