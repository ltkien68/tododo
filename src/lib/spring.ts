/* A highlight whose two edges are separate springs: the leading one is stiffer, so it stretches, then the tail catches up. */

const SPRING_STEPS = 32;

/** Đổi đáp ứng lò xo thành hàm `linear()` cho CSS và WAAPI; `span` là quãng thời gian lò xo được lấy mẫu. */
const springEasing = (span: number, response: (t: number) => number) =>
  `linear(${Array.from({ length: SPRING_STEPS + 1 }, (_, step) => (step === SPRING_STEPS ? 1 : response((span * step) / SPRING_STEPS).toFixed(4))).join(",")})`;

// Lò xo giảm chấn tới hạn kiểu Apple: rời chỗ êm, hãm êm, không nảy
export const APPLE_SPRING = springEasing(8.5, (t) => 1 - (1 + t) * Math.exp(-t));

// Lò xo thiếu giảm chấn: lao quá đích một chút rồi dội về, như có quán tính
const DAMPING = 0.68;
const DAMPED = Math.sqrt(1 - DAMPING ** 2);
export const BOUNCY_SPRING = springEasing(10, (t) => 1 - Math.exp(-DAMPING * t) * (Math.cos(DAMPED * t) + (DAMPING / DAMPED) * Math.sin(DAMPED * t)));

const LEAD = { stiffness: 420, damping: 30 };
const TAIL = { stiffness: 170, damping: 19 };
const STEP_MS = 4;
const MAX_FRAME_MS = 64;

type Edge = typeof LEAD & { at: number; to: number; speed: number };
export type Edges = { start: Edge; end: Edge };

const edgeAt = (at: number): Edge => ({ ...LEAD, at, to: at, speed: 0 });
export const edgesAt = (start: number, end: number): Edges => ({ start: edgeAt(start), end: edgeAt(end) });

/** Jumps there with no motion. */
export function placeEdges({ start, end }: Edges, from: number, to: number) {
  Object.assign(start, { at: from, to: from, speed: 0 });
  Object.assign(end, { at: to, to, speed: 0 });
}

function step(edge: Edge, seconds: number) {
  edge.speed += (edge.stiffness * (edge.to - edge.at) - edge.damping * edge.speed) * seconds;
  edge.at += edge.speed * seconds;
}

/**
 * Springs the edges to a new position, keeping their velocity. `rest` is the distance (in the caller's unit) that counts as arrived.
 * Returns a function that stops the animation.
 */
export function springEdges(edges: Edges, from: number, to: number, rest: number, draw: () => void) {
  const { start, end } = edges;
  if (from !== start.to) {
    const forward = from > start.to;
    Object.assign(start, forward ? TAIL : LEAD);
    Object.assign(end, forward ? LEAD : TAIL);
  }
  start.to = from;
  end.to = to;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    placeEdges(edges, from, to);
    draw();
    return () => {};
  }

  const isMoving = (edge: Edge) => Math.abs(edge.to - edge.at) > rest || Math.abs(edge.speed) > rest * 10;
  let last = performance.now();
  let frame = requestAnimationFrame(function tick(now) {
    // Fixed small steps keep the spring stable after a dropped frame or a background tab.
    for (let ms = Math.min(now - last, MAX_FRAME_MS); ms > 0; ms -= STEP_MS) {
      step(start, Math.min(ms, STEP_MS) / 1000);
      step(end, Math.min(ms, STEP_MS) / 1000);
    }
    last = now;
    draw();
    if (isMoving(start) || isMoving(end)) frame = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(frame);
}
