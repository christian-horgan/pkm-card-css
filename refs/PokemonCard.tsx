import { useEffect, useRef } from "react";

interface Props {
  src: string;
  alt: string;
}

// Modeled after simeydotme/pokemon-cards-css: pointer position drives CSS
// custom properties on the rotator (rotation + gradient origin). React never
// re-renders during pointermove — we mutate styles imperatively.
const MAX_TILT = 16;

export default function PokemonCard({ src, alt }: Props) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rotatorRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const card = cardRef.current;
    const rot = rotatorRef.current;
    if (!card || !rot) return;

    const setVar = (k: string, v: string) => rot.style.setProperty(k, v);

    const handleMove = (e: PointerEvent) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width; // 0..1
        const py = (e.clientY - rect.top) / rect.height; // 0..1
        const cx = px - 0.5;
        const cy = py - 0.5;
        setVar("--rx", `${cx * MAX_TILT * 2}deg`);   // rotateY follows X
        setVar("--ry", `${-cy * MAX_TILT * 2}deg`);  // rotateX follows Y inverted
        setVar("--mx", `${px * 100}%`);
        setVar("--my", `${py * 100}%`);
        setVar("--pos", `${px * 100}% ${py * 100}%`);
      });
    };

    const handleEnter = () => {
      card.classList.remove("is-idle");
    };
    const handleLeave = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setVar("--rx", "0deg");
      setVar("--ry", "0deg");
      setVar("--mx", "50%");
      setVar("--my", "50%");
      setVar("--pos", "50% 50%");
      // Re-enable idle float after the spring-back settles.
      window.setTimeout(() => card.classList.add("is-idle"), 320);
    };

    card.addEventListener("pointerenter", handleEnter);
    card.addEventListener("pointermove", handleMove);
    card.addEventListener("pointerleave", handleLeave);
    card.addEventListener("blur", handleLeave);

    // Start idle.
    card.classList.add("is-idle");

    return () => {
      card.removeEventListener("pointerenter", handleEnter);
      card.removeEventListener("pointermove", handleMove);
      card.removeEventListener("pointerleave", handleLeave);
      card.removeEventListener("blur", handleLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className="poke-card"
      tabIndex={0}
      role="img"
      aria-label={alt}
    >
      <div ref={rotatorRef} className="poke-card__rotator">
        <img className="poke-card__img" src={src} alt={alt} draggable={false} />
        <div className="poke-card__shine" />
        <div className="poke-card__glare" />
      </div>
    </div>
  );
}
