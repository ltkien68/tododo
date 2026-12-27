export { cn } from "cn"

/** Classes for a shadcn CollapsibleContent that slides and fades open and shut. */
export const COLLAPSE_SLIDE =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-[280ms] ease-[cubic-bezier(0.65,0,0.35,1)] data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-[opacity]"

// Cookie nhớ thanh bên đang ẩn hay hiện; server đọc được nên tải trang không bị nháy
export const SIDEBAR_COOKIE = "tododo.sidebar.open";
