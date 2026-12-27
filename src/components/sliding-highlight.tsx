"use client";

import { useEffect, useRef } from "react";
import { edgesAt, placeEdges, springEdges } from "@/lib/spring";

/**
 * The grey pill behind the `[data-active]` item of its parent, which must be `relative isolate`.
 * A new selection springs there; a layout change (sections opening, pages loading) just follows.
 */
export function SlidingHighlight() {
  const pill = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = pill.current!;
    const list = el.parentElement!;
    const edges = edgesAt(0, 0);
    let selected: Element | null = null;
    let stop = () => {};

    const draw = () => {
      el.style.transform = `translateY(${edges.start.at}px)`;
      el.style.height = `${edges.end.at - edges.start.at}px`;
    };

    const sync = () => {
      // An item inside a closing section is on its way out, so it has no pill.
      const item = [...list.querySelectorAll<HTMLElement>("[data-active]")].find((a) => !a.closest("[data-closed]"));
      el.hidden = !item;
      if (!item) {
        selected = null;
        stop();
        return;
      }
      const top = item.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
      const bottom = top + item.offsetHeight;
      const isNewSelection = selected !== null && item !== selected;
      selected = item;
      if (!isNewSelection && top === edges.start.to && bottom === edges.end.to) return;
      stop();
      if (isNewSelection) {
        stop = springEdges(edges, top, bottom, 0.5, draw);
      } else {
        placeEdges(edges, top, bottom);
        draw();
      }
    };

    const resized = new ResizeObserver(sync);
    for (const child of list.children) if (child !== el) resized.observe(child);
    const changed = new MutationObserver(sync);
    changed.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-active", "data-closed"] });
    sync();

    return () => {
      resized.disconnect();
      changed.disconnect();
      stop();
    };
  }, []);

  return <span ref={pill} aria-hidden hidden className="pointer-events-none absolute inset-x-1 top-0 -z-10 rounded-lg bg-muted" />;
}
