import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";

interface Options {
  /** Root .card element — CSS variables and state classes live here. */
  card: Ref<HTMLElement | null>;
  /** .card__rotator button — receives pointer events (the root has pointer-events: none). */
  rotator: Ref<HTMLElement | null>;
  /** Focus state, owned by the parent so only one card is active at a time. */
  active: Ref<boolean>;
  /** Called on click; the parent flips `active` in response. */
  onToggle: () => void;
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);
const round = (v: number, precision = 3) => parseFloat(v.toFixed(precision));
/** Focus view target: slightly larger than the grid card, capped to the viewport. */
const FOCUS_SCALE = 1.4;

const adjust = (
  v: number,
  fromMin: number,
  fromMax: number,
  toMin: number,
  toMax: number,
) => round(toMin + ((toMax - toMin) * (v - fromMin)) / (fromMax - fromMin));

/**
 * Pointer position drives CSS custom properties on the card root
 * (simey/pokemon-cards-css variable contract). Styles are mutated
 * imperatively inside rAF — Vue never re-renders during pointermove.
 * Easing back to rest is handled by CSS transitions on the
 * non-.interacting state.
 */
export function useCardInteraction({ card, rotator, active, onToggle }: Options) {
  let raf: number | null = null;
  let returnTimer: number | null = null;

  const setVar = (key: string, value: string) =>
    card.value?.style.setProperty(key, value);

  const applyPointer = (clientX: number, clientY: number) => {
    const el = rotator.value;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const py = clamp(((clientY - rect.top) / rect.height) * 100, 0, 100);
    const cx = px - 50;
    const cy = py - 50;

    setVar("--pointer-x", `${round(px)}%`);
    setVar("--pointer-y", `${round(py)}%`);
    setVar("--pointer-from-center", `${clamp(Math.hypot(cx, cy) / 50, 0, 1)}`);
    setVar("--pointer-from-top", `${round(py / 100)}`);
    setVar("--pointer-from-left", `${round(px / 100)}`);
    setVar("--background-x", `${adjust(px, 0, 100, 37, 63)}%`);
    setVar("--background-y", `${adjust(py, 0, 100, 33, 67)}%`);
    setVar("--rotate-x", `${round(-(cx / 3.5))}deg`);
    setVar("--rotate-y", `${round(cy / 2)}deg`);
    setVar("--card-opacity", "1");
  };

  const rest = () => {
    setVar("--pointer-x", "50%");
    setVar("--pointer-y", "50%");
    setVar("--pointer-from-center", "0");
    setVar("--pointer-from-top", "0.5");
    setVar("--pointer-from-left", "0.5");
    setVar("--background-x", "50%");
    setVar("--background-y", "50%");
    setVar("--rotate-x", "0deg");
    setVar("--rotate-y", "0deg");
    // Keep the holo visible while the card sits in the focused view.
    setVar("--card-opacity", active.value ? "0.75" : "0");
  };

  const handleMove = (e: PointerEvent) => {
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => applyPointer(e.clientX, e.clientY));
  };

  const handleEnter = () => {
    card.value?.classList.add("interacting");
  };

  const handleLeave = () => {
    if (raf) cancelAnimationFrame(raf);
    card.value?.classList.remove("interacting");
    rest();
  };

  const activate = () => {
    const el = rotator.value;
    const c = card.value;
    if (!el || !c) return;
    if (returnTimer) {
      clearTimeout(returnTimer);
      returnTimer = null;
    }
    c.classList.remove("returning");
    // Measured at rest (scale 1, no translate) — activation only ever
    // starts from the grid position.
    const rect = el.getBoundingClientRect();
    const scale = Math.min(
      FOCUS_SCALE,
      (window.innerHeight * 0.9) / rect.height,
      (window.innerWidth * 0.9) / rect.width,
    );
    setVar("--translate-x", `${round(window.innerWidth / 2 - (rect.left + rect.width / 2))}px`);
    setVar("--translate-y", `${round(window.innerHeight / 2 - (rect.top + rect.height / 2))}px`);
    setVar("--card-scale", `${round(Math.max(scale, 1))}`);
    setVar("--card-opacity", "1");
    c.classList.add("active");
  };

  const deactivate = () => {
    const c = card.value;
    if (!c) return;
    c.classList.remove("active");
    // Hold the card above its neighbours until the return transition ends.
    c.classList.add("returning");
    setVar("--translate-x", "0px");
    setVar("--translate-y", "0px");
    setVar("--card-scale", "1");
    rest();
    returnTimer = window.setTimeout(() => {
      c.classList.remove("returning");
      returnTimer = null;
    }, 650);
  };

  watch(active, (isActive) => (isActive ? activate() : deactivate()));

  const handleClick = () => onToggle();

  onMounted(() => {
    const el = rotator.value;
    if (!el) return;
    el.addEventListener("pointerenter", handleEnter);
    el.addEventListener("pointermove", handleMove);
    el.addEventListener("pointerleave", handleLeave);
    el.addEventListener("blur", handleLeave);
    el.addEventListener("click", handleClick);
  });

  onBeforeUnmount(() => {
    const el = rotator.value;
    if (el) {
      el.removeEventListener("pointerenter", handleEnter);
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      el.removeEventListener("blur", handleLeave);
      el.removeEventListener("click", handleClick);
    }
    if (raf) cancelAnimationFrame(raf);
    if (returnTimer) clearTimeout(returnTimer);
  });
}
