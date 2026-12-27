export function setupSpoons(){
  const sealConfig = {
      plugins: [
          "pasteboard",
          "screencapture",
          "useractions",
          "calc",
          "apps"
      ],
      pasteboard_historySize: 500,
      useractions_actions: {
          "Wikipedia": {
              keyword: "wp",
              url: "https://en.wikipedia.org/wiki/Special:Search?search=${query}"
          },
      },
  };
  hs.spoons.use("Seal", {
      source: "cmsj/Spoons2",
      config: sealConfig,
      hotkeys: { toggle: [["alt"], "space"] },
      start: true,
  })
}                                    //asdajlsdajj
