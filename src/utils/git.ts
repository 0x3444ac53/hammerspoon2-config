import { showTaskResult } from "./ui";

export function git(
    title: string,
    ...args: string[]
): Promise<void> {
    return hs.task.runAsync("/usr/bin/git", [
        "-C",
        hs.appinfo.configDir,
        ...args,
    ]).then(
        result => showTaskResult(title, result),
        error => showTaskResult(title, error),
    );
}
