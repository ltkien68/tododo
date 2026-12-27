"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { createDiaryPassphrase, deleteDiaryEntry, loadDiary, saveDiaryEntry } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { DiaryContent, DiaryEntry, SealedEntry } from "@/lib/diary";
import { createDiaryKey, openDiaryKey, seal, unseal, type WrappedKey } from "@/lib/diary-crypto";
import { cn } from "@/lib/utils";

const MIN_PASSPHRASE = 8;
const IDLE_LOCK_MS = 10 * 60 * 1000;
const SAVE_DELAY_MS = 800;
// Đủ để thấy ổ khoá mở ra trước khi chuyển vào nhật ký.
const UNLOCK_ANIMATION_MS = 700;

export type SaveState = "saved" | "saving" | "failed";

type Ctx = {
  entries: DiaryEntry[];
  saveState: SaveState;
  write: (entry: DiaryEntry) => void;
  erase: (entry: DiaryEntry) => void;
  lock: () => void;
};

const C = createContext<Ctx | null>(null);
export const useDiary = () => useContext(C)!;

// Binds a ciphertext to its row, see seal().
const contextOf = (e: { id: string; kind: string; date: string }) => `${e.id}|${e.kind}|${e.date}`;

const openEntry = async (key: CryptoKey, sealed: SealedEntry): Promise<DiaryEntry> => ({
  id: sealed.id,
  kind: sealed.kind,
  date: sealed.date,
  ...(await unseal<DiaryContent>(key, sealed, contextOf(sealed))),
});

type Session = { key: CryptoKey; entries: DiaryEntry[] };

/** Shows the diary only after its passphrase; the key lives in memory and is gone on reload or on leaving. */
export function DiaryGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  if (!session) return <LockScreen onOpen={setSession} />;
  return (
    <OpenDiary session={session} onLock={() => setSession(null)}>
      {children}
    </OpenDiary>
  );
}

function OpenDiary({ session, onLock, children }: { session: Session; onLock: () => void; children: React.ReactNode }) {
  const [entries, setEntries] = useState(session.entries);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const pending = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; send: () => void }>());
  const queue = useRef(Promise.resolve());
  const inFlight = useRef(0);
  const failed = useRef(new Set<string>());

  // Server calls run one after another so an older save never lands on top of a newer one.
  const run = useCallback((id: string, call: () => Promise<unknown>) => {
    inFlight.current++;
    queue.current = queue.current.then(async () => {
      try {
        await call();
        failed.current.delete(id);
      } catch {
        failed.current.add(id);
        toast.error("Chưa lưu được. Hãy chép lại nội dung trước khi tải lại trang");
      }
      inFlight.current--;
      if (inFlight.current === 0 && pending.current.size === 0) setSaveState(failed.current.size ? "failed" : "saved");
    });
  }, []);

  const schedule = useCallback(
    (id: string, call: () => Promise<unknown>) => {
      clearTimeout(pending.current.get(id)?.timer);
      const send = () => {
        clearTimeout(pending.current.get(id)?.timer);
        pending.current.delete(id);
        run(id, call);
      };
      pending.current.set(id, { timer: setTimeout(send, SAVE_DELAY_MS), send });
      setSaveState("saving");
    },
    [run],
  );

  const flush = useCallback(() => pending.current.forEach((p) => p.send()), []);

  const write = useCallback(
    (entry: DiaryEntry) => {
      setEntries((list) => (list.some((e) => e.id === entry.id) ? list.map((e) => (e.id === entry.id ? entry : e)) : [...list, entry]));
      const { id, kind, date, title, doc } = entry;
      schedule(id, async () => saveDiaryEntry({ id, kind, date, ...(await seal(session.key, { title, doc }, contextOf(entry))) }));
    },
    [schedule, session.key],
  );

  const erase = useCallback(
    (entry: DiaryEntry) => {
      setEntries((list) => list.filter((e) => e.id !== entry.id));
      schedule(entry.id, () => deleteDiaryEntry(entry.id, entry.date));
    },
    [schedule],
  );

  // Leaving the diary sends what is still waiting.
  useEffect(() => flush, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current.size === 0 && inFlight.current === 0 && failed.current.size === 0) return;
      flush();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [flush]);

  // Lock after a while without input, but never while something exists only on this screen.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const restart = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (pending.current.size || inFlight.current || failed.current.size) restart();
        else onLock();
      }, IDLE_LOCK_MS);
    };
    const events = ["keydown", "pointerdown", "pointermove"] as const;
    events.forEach((name) => window.addEventListener(name, restart));
    restart();
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, restart));
    };
  }, [onLock]);

  const lock = () => {
    if (failed.current.size) return void toast.error("Còn bài chưa lưu được, chưa thể khoá");
    flush();
    onLock();
  };

  return <C.Provider value={{ entries, saveState, write, erase, lock }}>{children}</C.Provider>;
}

function LockScreen({ onOpen }: { onOpen: (s: Session) => void }) {
  const [stored, setStored] = useState<{ wrappedKey: WrappedKey | null; entries: SealedEntry[] } | "error" | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [again, setAgain] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);

  // Fetched here and not in the server layout, so unlocking never starts from a stale cached copy.
  useEffect(() => {
    loadDiary().then(setStored, () => setStored("error"));
  }, []);

  if (stored === null) return <p className="p-8 text-sm text-muted-foreground">Đang mở nhật ký</p>;
  if (stored === "error") return <p className="p-8 text-sm text-destructive">Không tải được nhật ký, hãy tải lại trang</p>;

  const { wrappedKey } = stored;
  const isNew = wrappedKey === null;

  const enter = (session: Session) => {
    setOpened(true);
    setTimeout(() => onOpen(session), UNLOCK_ANIMATION_MS);
  };

  const create = async () => {
    if (passphrase.length < MIN_PASSPHRASE) return setError(`Mật khẩu cần ít nhất ${MIN_PASSPHRASE} ký tự`);
    if (passphrase !== again) return setError("Hai lần nhập không giống nhau");
    const { wrapped, key } = await createDiaryKey(passphrase);
    try {
      await createDiaryPassphrase(wrapped);
    } catch {
      return setError("Không tạo được mật khẩu, hãy tải lại trang");
    }
    enter({ key, entries: [] });
  };

  const unlock = async (wrapped: WrappedKey, sealed: SealedEntry[]) => {
    let key: CryptoKey;
    try {
      key = await openDiaryKey(passphrase, wrapped);
    } catch {
      return setError("Mật khẩu không đúng");
    }
    try {
      enter({ key, entries: await Promise.all(sealed.map((s) => openEntry(key, s))) });
    } catch {
      setError("Có bài viết bị hỏng nên không mở được");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    await (wrappedKey ? unlock(wrappedKey, stored.entries) : create());
    setBusy(false);
  };

  return (
    <div className="grid min-h-full place-items-center p-6">
      <form onSubmit={submit} className="flex w-full max-w-xs flex-col gap-3">
        {/* Khi mở khoá, chỉ phần quai (path) bật lên và nghiêng quanh chân trái. */}
        <Lock
          aria-hidden
          className={cn(
            "size-10 self-center overflow-visible text-[#5ac8fa] transition-[color,scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
            "[&>path]:origin-[7px_11px] [&>path]:transition-[translate,rotate] [&>path]:duration-500 [&>path]:ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:[&>path]:transition-none",
            opened && "scale-115 text-[#34c759] [&>path]:-translate-y-[2px] [&>path]:-rotate-28",
          )}
        />
        <h1 className="text-center text-xl font-semibold tracking-tight">{isNew ? "Đặt mật khẩu nhật ký" : "Nhật ký đang khoá"}</h1>
        {isNew && (
          <p className="text-sm text-muted-foreground">
            Bài viết được mã hoá ngay trên máy bạn, không ai khác đọc được. Vì vậy nếu quên mật khẩu này, toàn bộ nhật ký sẽ mất và không lấy lại được.
          </p>
        )}
        <Input type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} aria-label="Mật khẩu nhật ký" placeholder="Mật khẩu nhật ký" autoComplete={isNew ? "new-password" : "current-password"} autoFocus required />
        {isNew && (
          <>
            <Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} aria-label="Nhập lại mật khẩu" placeholder="Nhập lại mật khẩu" autoComplete="new-password" required />
            <label className="flex items-start gap-2 text-sm">
              <Checkbox checked={accepted} onCheckedChange={(v) => setAccepted(v === true)} className="mt-0.5" />
              Tôi hiểu quên mật khẩu là mất nhật ký
            </label>
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={busy || opened || (isNew && !accepted)}>
          {opened ? "Đã mở khoá" : busy ? "Đang xử lý" : isNew ? "Tạo mật khẩu" : "Mở nhật ký"}
        </Button>
      </form>
    </div>
  );
}
