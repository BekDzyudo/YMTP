// Yengil rejim: telefon, planshet, sensorli panel va kuchsiz qurilmalarda og'ir effektlar
// (fon video, blur, cheksiz animatsiyalar) o'chiriladi. Qoidalar index.css dagi `.lite` da.
const matches = (query) => window.matchMedia?.(query).matches ?? false;

const detectLite = () =>
  matches("(any-pointer: coarse)") || // sensorli ekran: telefon, planshet, interaktiv panel
  matches("(max-width: 1023px)") ||
  matches("(prefers-reduced-motion: reduce)") ||
  Boolean(navigator.connection?.saveData) ||
  (navigator.deviceMemory ?? 8) <= 4 ||
  (navigator.hardwareConcurrency ?? 8) <= 4;

export const isLite = detectLite();

if (isLite) document.documentElement.classList.add("lite");
