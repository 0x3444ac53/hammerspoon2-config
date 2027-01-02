# Hammerspoon Configuration

My personal [Hammerspoon 2](https://github.com/Hammerspoon/Hammerspoon2) configuration, written in TypeScript.

This repository is shared as a reference for anyone exploring Hammerspoon 2 and macOS automation. Feel free to borrow or adapt individual parts of the configuration.

## Project Structure

| Path | Description |
|---|---|
| [`src/config.ts`](src/config.ts) | Configuration values |
| [`src/keys.ts`](src/keys.ts) | Keyboard bindings |
| [`src/spoons.ts`](src/spoons.ts) | Spoon configuration |
| [`src/tiling/`](src/tiling/) | BSP window management |
| [`src/modes/`](src/modes/) | Modal keyboard bindings |
| [`src/fileWatching/`](src/fileWatching/) | Filesystem automation |
| [`src/utils/`](src/utils/) | Shared utilities |

## A Note on RuleEngine

Much of this configuration is built around [RuleEngine](https://github.com/0x3444ac53/hs2-RuleEngine), a small TypeScript library I wrote for defining and managing event-driven automations.

It serves as an intermediary between Hammerspoon's event APIs and the configuration's automation logic, providing a consistent way to compose event sources, predicates, and actions across different parts of the configuration.

While RuleEngine is not a requirement for implementing these automations in Hammerspoon, its use here reflects my preference for separating event handling from application logic. Readers looking to adapt parts of this configuration may find it helpful to familiarise themselves with the library first.
