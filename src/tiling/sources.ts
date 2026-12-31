import type { EventSource } from "ruleengine";

export type WindowEvent = {
  [K in HSWindowFilterEvent]: {
    type: K;
    id: number;
    window: HSWindow;
    spaces: number[];
  };
}[HSWindowFilterEvent];

export type SpaceEvent = {
  type: "spaceChange";
  from: number | null;
  to: number;
};
export function spaceSource(): EventSource<SpaceEvent> {
  return (emit) => {
    const callback = (change?: {
      screen: HSScreen | null;
      from: HSSpace | null;
      to: HSSpace;
    }) => {
      if (!change) return;

      const { from, to } = change;
      emit({
        type: "spaceChange",
        from: from?.id ?? null,
        to: to.id,
      });
    };

    hs.screen.on("spaceChange", callback);

    return () => {
      hs.screen.off("spaceChange", callback);
    };
  };
}
export function windowSource(
  events: HSWindowFilterEvent[],
): EventSource<WindowEvent> {
  return (emit) => {
    const wf = hs.windowfilter.defaultFilter;
    const subscriptions = events.map((event) => {
      const callback = (win: HSWindow | null) => {
        if (!win) return;
        emit({
          type: event,
          id: win.id,
          window: win,
          spaces: hs.window.spacesForID(win.id).map((space) => space.id),
        });
      };

      wf.on(event, callback);

      return { event, callback };
    });
    return () => {
      subscriptions.forEach(({ event, callback }) => {
        wf.off(event, callback);
      });
    };
  };
}
