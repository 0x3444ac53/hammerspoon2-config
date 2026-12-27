const RuleEngine = hs.spoons.load("RuleEngine", {
  path : "~/repos/RuleEngine/RuleEngine.spoon2/"
});

const { evaluate } = RuleEngine;

type FilePath = string;

// Predicates

function hasExtension(
    ...extensions: string[]
): (path: FilePath) => boolean {
    return path => extensions.some(
        ext => path.toLowerCase().endsWith(`.${ext.toLowerCase()}`)
    );
}

// Actions

function move(
    directory: string
): (source: FilePath) => () => FilePath {
    return source => () => {
        const filename = source.split("/").pop();
        const destination = `${directory.replace(/\/+$/, "")}/${filename}`;
        if (!hs.fs.mkdir(directory)){
          throw new Error(
            `failed to create dir: ${directory}`
          )
        }
        if (!hs.fs.move(source, destination)) {
            throw new Error(
                `Failed to move ${source} to ${destination}`
            );
        }
        return destination;
    };
}

// Rules
const downloads = "~/Downloads";

const rules = [
    {
        predicate: hasExtension("png", "jpg", "jpeg", "gif", "webp", "svg", "heic"),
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
        predicate: hasExtension('jar'),
        action: move(`${downloads}/jars`),
    },
    {
        predicate: hasExtension('ttf', 'otf', 'woff', 'woff2'),
        action: move(`${downloads}/fonts`)
    }
];

// Entry point

export function organiseDirectory(directory: string): void {
    const entries = hs.fs.list(directory);

    if (entries === null) {
        throw new Error(`Unable to read directory: ${directory}`);
    }

    const root = directory.replace(/\/+$/, "");

    entries
        .filter(name => !name.startsWith("."))
        .map(name => `${root}/${name}`)
        .filter(path => hs.fs.isFile(path))
        .forEach(path => {
            try {
                organise(path);
            } catch (error) {
                console.log(`Failed to organise ${path}: ${error}`);
            }
        });
}
export function organise(path: FilePath) {
    return evaluate(path, rules)?.();
}
export function watchDirectory(directory: string) {
    const root = hs.fs.pathToAbsolute(directory);
    if (root === null){
      throw new Error(`Unable to resolve ${directory}`)
    }
    return hs.fs.createPathWatcher(root)
        .setCallback((paths, flags) => {
            paths.forEach((path, i) => {
                const events = flags[i];

                if (events.includes("ownEvent")) return;

                if (
                    !events.includes("itemCreated") &&
                    !events.includes("itemRenamed")
                ) return;

                const parent = path.substring(0, path.lastIndexOf("/"));
                const filename = path.split("/").pop() ?? "";

                if (parent !== root) return;
                if (filename.startsWith(".")) return;
                if (!hs.fs.isFile(path)) return;

                try {
                    organise(path);
                } catch (error) {
                    console.log(`Failed to organise ${path}: ${error}`);
                }
            });
        })
        .start();
}
