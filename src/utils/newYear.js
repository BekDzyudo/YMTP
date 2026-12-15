// Yangi yil bezagi har yili 10-dekabrdan 14-yanvargacha o'zi chiqadi va o'zi yo'qoladi.
// Qaytadi: kelayotgan (yoki endi kirgan) yil, mavsum bo'lmasa — null.
export function getNewYear(date = new Date()) {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 11 && day >= 10) return date.getFullYear() + 1;
  if (month === 0 && day <= 14) return date.getFullYear();
  return null;
}
