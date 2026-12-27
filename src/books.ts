import {remove } from './files'

const shellQuote = (value: string): string =>
  "'" + value.replace(/'/g, "'\\''") + "'";

function extractSearchResults(path: string): () => Promise<string> {
  return async () => {
    const result = await hs.task.shell(`/usr/bin/unzip -p ${shellQuote(path)}`);
    if (result.exitCode != 0)
      throw new Error(
        `"/usr/bin/unzip -p ${shellQuote(path)}" exited ${result.exitCode}: ${result.stderr}`,
      );
    return result.stdout;
  };
}
function parseSearchResults(contents: string): () => string[] {
  return () => contents.split("\n").filter((val) => val.startsWith("!"));
}
function chooseBook(results: string[]): () => Promise<string> {
  return () =>
    new Promise<string>((resolve, reject) => {
      // Create and display the chooser here.
      const choices = results.map((text) => ({ text }));
      const chooser = hs.chooser.create().setChoices(choices);
      chooser.placeholder = "Search Results...";
      chooser.onSelect = (item) => {
        if (item === null) {
          reject(new Error("Book selection cancled"));
        } else {
          resolve(item.text);
        }
      };
      chooser.show();
    });
}

function copyToClipboard(text: string): () => string {
  return () => {
    hs.pasteboard.writeString(text);
    return text;
  };
}

export function selectBook(path: string): () => Promise<string> {
  return () =>
    extractSearchResults(path)()
      .then((contents) => parseSearchResults(contents)())
      .then((results) => chooseBook(results)())
      .then((request) => copyToClipboard(request)())
      .then(() => remove(path)())
      ;
}
