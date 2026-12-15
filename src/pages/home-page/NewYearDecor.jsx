import { useEffect, useRef } from "react";
import { isLite } from "../../utils/perfMode";
import "./newYear.css";

// Yengil qor: faqat transform animatsiyasi (videokartada ishlaydi), rasm yuklanmaydi.
// Qor zarralari: joylashuv bir marta hisoblanadi, qayta chizilganda sakramaydi
const frac = (n) => n - Math.floor(n);
const FLAKES = Array.from({ length: isLite ? 18 : 36 }, (_, i) => {
  const size = 4 + frac(i * 0.754) * 7;
  const duration = 18 - size + frac(i * 0.37) * 5;
  return {
    left: `${frac(i * 0.618) * 100}%`,
    width: size,
    height: size,
    opacity: 0.45 + frac(i * 0.29) * 0.5,
    animationDuration: `${duration}s`,
    animationDelay: `${-frac(i * 0.83) * duration}s`,
    "--drift": `${Math.round((frac(i * 0.47) - 0.5) * 140)}px`,
  };
});

export default function NewYearDecor() {
  const ref = useRef(null);

  // Hero ekrandan chiqsa animatsiyalar to'xtaydi
  useEffect(() => {
    const el = ref.current;
    const observer = new IntersectionObserver(([entry]) => {
      el.classList.toggle("ny-paused", !entry.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="ny-decor" aria-hidden="true">
      {FLAKES.map((style, i) => (
        <span key={i} className="ny-flake" style={style} />
      ))}
    </div>
  );
}
