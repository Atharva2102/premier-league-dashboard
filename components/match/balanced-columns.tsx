"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Item = { key: string; node: React.ReactNode };
const GAP = 16; // gap-4

/**
 * Two columns of cards with (almost) no gap at the bottom. CSS columns can only break between whole cards, which
 * left ~180 px of empty space under one column on the Stats tab. Instead, every card is measured at column width
 * and the split that best evens out the two column heights is chosen (each column keeps the original order). The
 * `tail` card goes last in the shorter column and stretches to absorb whatever difference is left.
 * Below `lg` everything is one column in the original order.
 */
export function BalancedColumns({ items, tail }: { items: Item[]; tail?: React.ReactNode }) {
  const wide = useMediaQuery("(min-width: 1024px)");
  const refs = useRef(new Map<string, HTMLDivElement>());
  const tailRef = useRef<HTMLDivElement | null>(null);
  const [heights, setHeights] = useState<Record<string, number>>({});

  const measure = useCallback(() => {
    const next: Record<string, number> = {};
    for (const [k, el] of refs.current) next[k] = el.offsetHeight;
    const t = tailRef.current;
    if (t) {
      // The tail is stretched; read its natural height with the stretch switched off for a moment.
      const prev = t.style.flexGrow;
      t.style.flexGrow = "0";
      next.__tail = t.offsetHeight;
      t.style.flexGrow = prev;
    }
    setHeights((old) => (Object.keys(next).length === Object.keys(old).length && Object.entries(next).every(([k, v]) => Math.abs((old[k] ?? -99) - v) < 2) ? old : next));
  }, []);

  const [left, right, tailLeft] = split(items, heights, tail ? (heights.__tail ?? 0) : null);
  // Cards that change column are remounted, so observe again whenever the split changes. ResizeObserver reports
  // every element once when observation starts, which also takes the first measurement.
  const layoutKey = `${left.map((i) => i.key).join(",")}|${tailLeft}`;

  useEffect(() => {
    if (!wide) return;
    const ro = new ResizeObserver(() => measure());
    for (const el of refs.current.values()) ro.observe(el);
    // Watch the tail's contents (its own box changes when stretched, which would loop).
    if (tailRef.current?.firstElementChild?.lastElementChild) ro.observe(tailRef.current.firstElementChild.lastElementChild);
    return () => ro.disconnect();
  }, [wide, measure, layoutKey]);

  const setRef = (key: string) => (el: HTMLDivElement | null) => {
    if (el) refs.current.set(key, el);
    else refs.current.delete(key);
  };

  if (!wide) {
    return (
      <div className="flex flex-col gap-4">
        {items.map((it) => (
          <div key={it.key}>{it.node}</div>
        ))}
        {tail ? <div>{tail}</div> : null}
      </div>
    );
  }

  const column = (list: Item[], withTail: boolean) => (
    <div className="flex min-w-0 flex-col gap-4">
      {list.map((it) => (
        <div key={it.key} ref={setRef(it.key)}>
          {it.node}
        </div>
      ))}
      {withTail ? (
        <div ref={tailRef} className="flex flex-1 flex-col [&>*]:flex-1">
          {tail}
        </div>
      ) : null}
    </div>
  );
  return (
    <div className="grid grid-cols-2 items-stretch gap-4">
      {column(left, Boolean(tail) && tailLeft)}
      {column(right, Boolean(tail) && !tailLeft)}
    </div>
  );
}

/** Best two-column split by brute force (fine for the ~10 cards here); before measuring, alternate. */
function split(items: Item[], h: Record<string, number>, tailH: number | null): [Item[], Item[], boolean] {
  const known = items.every((it) => h[it.key] !== undefined) && (tailH === null || tailH > 0);
  if (!known || items.length > 16) {
    return [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1), false];
  }
  const colH = (list: Item[]) => (list.length ? list.reduce((a, it) => a + h[it.key], 0) + GAP * (list.length - 1) : 0);
  const withTail = (base: number, empty: boolean) => (tailH === null ? base : base + tailH + (empty ? 0 : GAP));
  let best: [Item[], Item[], boolean] = [items, [], false];
  let bestCost = Infinity;
  for (let mask = 0; mask < 1 << items.length; mask++) {
    if (mask & 1) continue; // the first card always heads the left column, so the reading order starts where expected
    const left = items.filter((_, i) => !(mask & (1 << i)));
    const right = items.filter((_, i) => mask & (1 << i));
    for (const tailLeft of tailH === null ? [false] : [true, false]) {
      const l = tailLeft ? withTail(colH(left), !left.length) : colH(left);
      const r = tailLeft ? colH(right) : withTail(colH(right), !right.length);
      // The tail's column should be the shorter one (the tail stretches to fill it); a gap in the other column
      // costs more. Without a tail, any difference is a gap.
      const diff = tailH === null ? Math.abs(l - r) : tailLeft ? r - l : l - r;
      const cost = diff >= 0 ? diff : -diff * 3;
      if (cost < bestCost - 0.5) {
        bestCost = cost;
        best = [left, right, tailLeft];
      }
    }
  }
  return best;
}

function useMediaQuery(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}
