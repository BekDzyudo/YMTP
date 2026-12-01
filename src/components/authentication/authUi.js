import { useEffect, useState } from "react";

export const inputClass =
  "w-full px-4 py-2.5 sm:py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm sm:text-base";

export const submitClass =
  "w-full py-2.5 sm:py-3 bg-[#0B2B4E] hover:bg-[#0a2442] disabled:opacity-60 disabled:cursor-wait text-white font-semibold rounded-lg transition-all duration-200 cursor-pointer text-sm sm:text-base flex items-center justify-center gap-2";

// Qayta yuborish uchun teskari sanoq (soniyada)
export function useCountdown(initial = 0) {
  const [seconds, setSeconds] = useState(initial);
  useEffect(() => {
    if (seconds <= 0) return undefined;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);
  return [seconds, setSeconds];
}
