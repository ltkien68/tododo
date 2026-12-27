"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createPage, deletePage, movePage, updatePage } from "@/app/actions";
import type { Block, Page } from "@/lib/blocks";
import { addLink, canMove, removeLink } from "@/lib/page-tree";

type Patch = { title?: string; icon?: string | null; blocks?: Block[] };

type Ctx = {
  pages: Page[];
  create: (parentId: string | null) => Page;
  rename: (id: string, title: string) => void;
  setBlocks: (id: string, blocks: Block[]) => void;
  setIcon: (id: string, icon: string | null) => void;
  remove: (id: string) => void;
  move: (id: string, parentId: string | null) => void;
};

const C = createContext<Ctx | null>(null);
export const usePages = () => useContext(C)!;

export function PagesProvider({ initial, children }: { initial: Page[]; children: React.ReactNode }) {
  const [pages, setPages] = useState(initial);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const latest = useRef(new Map<string, Patch>());

  // Server calls run one after another so a page is always created before it is saved.
  const run = useCallback((fn: () => Promise<unknown>) => {
    queue.current = queue.current.then(fn).catch(() => toast.error("Không lưu được, hãy tải lại trang"));
  }, []);

  const save = useCallback(
    (id: string, patch: Patch) => {
      latest.current.set(id, { ...latest.current.get(id), ...patch });
      clearTimeout(timers.current.get(id));
      timers.current.set(
        id,
        setTimeout(() => {
          const p = latest.current.get(id)!;
          latest.current.delete(id);
          run(() => updatePage(id, p));
        }, 600),
      );
    },
    [run],
  );

  const create = useCallback(
    (parentId: string | null) => {
      const p: Page = { id: crypto.randomUUID(), parentId, title: "", blocks: [{ id: crypto.randomUUID(), type: "p", text: "" }], updatedAt: new Date().toISOString() };
      setPages((x) => [...x, p]);
      run(() => createPage({ id: p.id, parentId, title: "" }));
      return p;
    },
    [run],
  );
  const rename = useCallback((id: string, title: string) => {
    setPages((x) => x.map((p) => (p.id === id ? { ...p, title, updatedAt: new Date().toISOString() } : p)));
    save(id, { title });
  }, [save]);
  const setBlocks = useCallback((id: string, blocks: Block[]) => {
    setPages((x) => x.map((p) => (p.id === id ? { ...p, blocks, updatedAt: new Date().toISOString() } : p)));
    save(id, { blocks });
  }, [save]);
  const setIcon = useCallback((id: string, icon: string | null) => {
    setPages((x) => x.map((p) => (p.id === id ? { ...p, icon, updatedAt: new Date().toISOString() } : p)));
    save(id, { icon });
  }, [save]);
  const remove = useCallback((id: string) => {
    // sub-pages go with their parent (the database cascades the same way)
    setPages((x) => {
      const gone = new Set([id]);
      for (let grew = true; grew; ) {
        grew = false;
        for (const p of x) if (p.parentId && gone.has(p.parentId) && !gone.has(p.id)) {
          gone.add(p.id);
          grew = true;
        }
      }
      return x.filter((p) => !gone.has(p.id));
    });
    clearTimeout(timers.current.get(id));
    latest.current.delete(id);
    run(() => deletePage(id));
  }, [run]);

  // Moves the page and the link to it, which lives in the parent's content.
  const move = useCallback((id: string, parentId: string | null) => {
    if (!canMove(pages, id, parentId)) return;
    const from = pages.find((p) => p.id === pages.find((x) => x.id === id)?.parentId);
    const to = pages.find((p) => p.id === parentId);
    setPages((x) => x.map((p) => (p.id === id ? { ...p, parentId } : p)));
    run(() => movePage(id, parentId));
    if (from) setBlocks(from.id, removeLink(from.blocks, id));
    if (to) setBlocks(to.id, addLink(to.blocks, id));
  }, [pages, run, setBlocks]);

  const value = useMemo(() => ({ pages, create, rename, setBlocks, setIcon, remove, move }), [pages, create, rename, setBlocks, setIcon, remove, move]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
