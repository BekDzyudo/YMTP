// Login'dan keyin foydalanuvchi qaytadigan manzil.
// state.from — login'ga olib kelgan sahifaning location'i ({ pathname, search, hash }).
export const getReturnPath = (state) => {
  const from = state?.from;
  if (!from?.pathname) return "/";
  return `${from.pathname}${from.search || ""}${from.hash || ""}`;
};
