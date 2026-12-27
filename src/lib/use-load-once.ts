"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

/** `load` fetches the first time it is called (again only after a failure); `ready` turns true once the data is in. */
export function useLoadOnce<T>(fetch: () => Promise<T>, apply: (data: T) => void) {
  const [ready, setReady] = useState(false);
  const started = useRef(false);
  const latest = useRef({ fetch, apply });
  useEffect(() => {
    latest.current = { fetch, apply };
  });
  const load = useCallback(() => {
    if (started.current) return;
    started.current = true;
    latest.current.fetch().then(
      (data) => {
        latest.current.apply(data);
        setReady(true);
      },
      () => {
        started.current = false;
        toast.error("Không tải được dữ liệu, hãy tải lại trang");
      },
    );
  }, []);
  return { ready, load };
}
