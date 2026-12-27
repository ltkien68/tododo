"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as api from "@/app/actions";
import { addDays, addMonths, daysBetween, parse, iso, todayISO } from "@/lib/date";
import { normalizeUrl } from "@/lib/url";
import { onDay, type Task, type TaskPatch } from "@/lib/types";

export type CalView = "ngay" | "tuan" | "thang";

type Store = {
  view: CalView; // calendar mode, remembered between visits
  setView: (v: CalView) => void;
  tasks: Task[];
  openId: string | null; // last opened task, kept after closing so the sheet can finish its exit animation
  sheetOpen: boolean;
  setOpenId: (id: string | null) => void;
  cur: string; // date the calendar is showing
  setCur: (d: string) => void;
  q: string;
  setQ: (q: string) => void;
  create: (init?: TaskPatch) => Task;
  patch: (id: string, p: TaskPatch) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  addSub: (taskId: string, title: string) => void;
  toggleSub: (taskId: string, subId: string) => void;
  removeSub: (taskId: string, subId: string) => void;
  addLink: (taskId: string, raw: string) => boolean;
  removeLink: (taskId: string, linkId: string) => void;
};

const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

function nextDate(date: string, repeat: Task["repeat"]) {
  if (repeat === "daily") return addDays(date, 1);
  if (repeat === "weekly") return addDays(date, 7);
  return iso(parse(addMonths(date, 1)));
}

export function TasksProvider({ initial, children }: { initial: Task[]; children: React.ReactNode }) {
  const [tasks, setTasks] = useState(initial);
  const [sheet, setSheet] = useState<{ id: string | null; open: boolean }>({ id: null, open: false });
  const setOpenId = useCallback((id: string | null) => setSheet((s) => ({ id: id ?? s.id, open: id !== null })), []);
  const [cur, setCur] = useState(todayISO);
  const [q, setQ] = useState("");
  const [view, setViewState] = useState<CalView>("tuan");
  useEffect(() => {
    const saved = localStorage.getItem("tododo.calview") as CalView | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage and screen size are only known after mount
    setViewState(saved ?? (matchMedia("(max-width: 767px)").matches ? "ngay" : "tuan"));
  }, []);
  const setView = useCallback((v: CalView) => {
    setViewState(v);
    localStorage.setItem("tododo.calview", v);
  }, []);

  // Server calls run one after another so "create" always lands before "add subtask" on the same task.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const run = useCallback((fn: () => Promise<unknown>) => {
    queue.current = queue.current.then(fn).catch(() => toast.error("Không lưu được, hãy tải lại trang"));
  }, []);

  const pending = useRef(new Map<string, { p: TaskPatch; t: ReturnType<typeof setTimeout> }>());
  const set = useCallback((id: string, fn: (t: Task) => Task) => setTasks((ts) => ts.map((t) => (t.id === id ? fn(t) : t))), []);

  const create = useCallback(
    (init: TaskPatch = {}) => {
      const t: Task = {
        id: crypto.randomUUID(),
        title: "",
        notes: "",
        date: null,
        endDate: null,
        progress: 0,
        checked: [],
        start: null,
        end: null,
        group: null,
        quad: null,
        repeat: "none",
        done: false,
        spawned: false,
        subs: [],
        links: [],
        ...init,
      };
      setTasks((ts) => [t, ...ts]);
      run(() => api.createTask({ id: t.id, title: t.title, notes: t.notes, date: t.date, endDate: t.endDate, start: t.start, end: t.end, group: t.group, quad: t.quad, repeat: t.repeat }));
      return t;
    },
    [run],
  );

  const patch = useCallback(
    (id: string, patchIn: TaskPatch) => {
      let p = patchIn;
      const cur = tasks.find((x) => x.id === id);
      // moving the start day moves the end day too, so a multi-day task keeps its length
      if ("date" in p && !("endDate" in p) && cur?.endDate) p = { ...p, endDate: p.date && cur.date ? addDays(p.date, daysBetween(cur.endDate, cur.date)) : null };
      if (p.endDate && (p.date ?? cur?.date) && p.endDate <= (p.date ?? cur?.date)!) p = { ...p, endDate: null };
      // progress and done stay in step: 100% is done, unticking a finished task resets it
      if (p.progress !== undefined) p = { ...p, done: p.progress === 100 };
      else if (p.done !== undefined) p = { ...p, progress: p.done ? 100 : cur?.progress === 100 ? 0 : (cur?.progress ?? 0) };
      // finishing a repeating task creates the next one, whether by checkbox or by progress reaching 100
      if (p.done && cur && !cur.done && cur.repeat !== "none" && cur.date && !cur.spawned) {
        p = { ...p, spawned: true };
        const date = nextDate(cur.date, cur.repeat);
        create({
          title: cur.title,
          notes: cur.notes,
          date,
          endDate: cur.endDate ? addDays(date, daysBetween(cur.endDate, cur.date)) : null,
          start: cur.start,
          end: cur.end,
          group: cur.group,
          quad: cur.quad,
          repeat: cur.repeat,
        });
      }
      set(id, (t) => ({ ...t, ...p }));
      const m = pending.current;
      const prev = m.get(id);
      if (prev) clearTimeout(prev.t);
      const merged = { ...prev?.p, ...p };
      // typing in a field would otherwise fire a request per keystroke
      m.set(id, {
        p: merged,
        t: setTimeout(() => {
          m.delete(id);
          run(() => api.updateTask(id, merged));
        }, 400),
      });
    },
    [run, set, tasks, create],
  );

  const toggle = useCallback(
    (id: string) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      const today = todayISO();
      // unfinished multi-day task, inside its range: tick today only, progress stays as set by hand
      if (t.endDate && !t.done && onDay(t, today)) patch(id, { checked: t.checked.includes(today) ? t.checked.filter((d) => d !== today) : [...t.checked, today] });
      else patch(id, t.done && t.endDate ? { done: false, checked: t.checked.filter((d) => d !== today) } : { done: !t.done });
    },
    [tasks, patch],
  );

  const remove = useCallback(
    (id: string) => {
      const e = pending.current.get(id);
      if (e) clearTimeout(e.t);
      pending.current.delete(id);
      setTasks((ts) => ts.filter((t) => t.id !== id));
      run(() => api.deleteTask(id));
    },
    [run],
  );

  const addSub = useCallback(
    (taskId: string, title: string) => {
      const sub = { id: crypto.randomUUID(), title, done: false };
      set(taskId, (t) => ({ ...t, subs: [...t.subs, sub] }));
      run(() => api.addSub(taskId, sub.id, title));
    },
    [run, set],
  );

  const toggleSub = useCallback(
    (taskId: string, subId: string) => {
      const cur = tasks.find((t) => t.id === taskId)?.subs.find((s) => s.id === subId);
      if (!cur) return;
      const done = !cur.done;
      set(taskId, (t) => ({ ...t, subs: t.subs.map((s) => (s.id === subId ? { ...s, done } : s)) }));
      run(() => api.setSub(subId, { done }));
    },
    [tasks, run, set],
  );

  const removeSub = useCallback(
    (taskId: string, subId: string) => {
      set(taskId, (t) => ({ ...t, subs: t.subs.filter((s) => s.id !== subId) }));
      run(() => api.deleteSub(subId));
    },
    [run, set],
  );

  const addLink = useCallback(
    (taskId: string, raw: string) => {
      let n;
      try {
        n = normalizeUrl(raw);
      } catch {
        toast.error("Link không hợp lệ");
        return false;
      }
      const link = { id: crypto.randomUUID(), ...n };
      set(taskId, (t) => ({ ...t, links: [...t.links, link] }));
      run(() => api.addLink(taskId, link.id, n.url));
      return true;
    },
    [run, set],
  );

  const removeLink = useCallback(
    (taskId: string, linkId: string) => {
      set(taskId, (t) => ({ ...t, links: t.links.filter((l) => l.id !== linkId) }));
      run(() => api.deleteLink(linkId));
    },
    [run, set],
  );

  const value = useMemo(
    () => ({ view, setView, tasks, openId: sheet.id, sheetOpen: sheet.open, setOpenId, cur, setCur, q, setQ, create, patch, toggle, remove, addSub, toggleSub, removeSub, addLink, removeLink }),
    [view, setView, tasks, sheet, setOpenId, cur, q, create, patch, toggle, remove, addSub, toggleSub, removeSub, addLink, removeLink],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
