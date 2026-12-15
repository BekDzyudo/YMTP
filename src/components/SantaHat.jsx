// Logotip ustidagi yangi yil qalpoqchasi (faqat mavsumda ko'rsatiladi: utils/newYear.js)
export default function SantaHat({ className = "" }) {
  return (
    <svg viewBox="0 0 112 62" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="santa-hat-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4b45" />
          <stop offset="0.55" stopColor="#e0151f" />
          <stop offset="1" stopColor="#9d0a14" />
        </linearGradient>
        <linearGradient id="santa-hat-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#d5dfec" />
        </linearGradient>
      </defs>
      <path d="M10 46C14 20 38 2 64 3c22 1 36 14 38 32l-10 3c-2-8-7-12-14-13 6 6 9 13 9 21z" fill="url(#santa-hat-red)" />
      <path d="M78 25C71 18 61 15 51 17M30 38c4-9 10-15 19-19" fill="none" stroke="#8c0812" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 41q40-9 80 0c9 2 9 19 0 20q-40-8-80 0c-9-1-9-18 0-20z" fill="url(#santa-hat-fur)" />
      <circle cx="100" cy="39" r="10" fill="url(#santa-hat-fur)" />
    </svg>
  );
}
