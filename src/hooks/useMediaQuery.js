import { useCallback, useSyncExternalStore } from "react";

// Faqat kerakli maketni chizish uchun (CSS bilan yashirilgan maket ham DOM va xotirani band qiladi)
export default function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
