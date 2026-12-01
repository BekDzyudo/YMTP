import { langHeaders } from "../../i18n/i18n";

// Barcha auth so'rovlari saytning asosiy backendiga boradi (.env: VITE_BASE_URL).
// Backend shartnomasi: docs/auth-backend.md
const BASE_URL = import.meta.env.VITE_BASE_URL;

const postJson = async (path, data) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...langHeaders() },
    body: JSON.stringify(data),
  });
  let body = {};
  try {
    body = await response.json();
  } catch {
    // javob JSON bo'lmasa (masalan 502 HTML sahifa) — bo'sh obyekt
  }
  return { ok: response.ok, status: response.status, data: body };
};

// Backend xato javobidan foydalanuvchiga ko'rsatiladigan matnlarni yig'adi.
// DRF formatlari: {"detail": "..."}, {"email": ["..."]}, {"non_field_errors": ["..."]}
// Biznes xatolari: {"code": "invalid_code", "detail": "...", "retry_after": 42} — `code` matn emas, o'tkazib yuboriladi.
const NON_MESSAGE_KEYS = new Set(["code", "retry_after"]);
export const extractErrors = (data) => {
  if (!data || typeof data !== "object") return [];
  return Object.entries(data)
    .filter(([key]) => !NON_MESSAGE_KEYS.has(key))
    .flatMap(([, v]) => (Array.isArray(v) ? v : [v]))
    .filter((v) => typeof v === "string" && v.trim());
};

// Backend `code` qaytarsa — frontend tarjimasi (auth.err.<code>), aks holda backend matni, aks holda fallback.
// Qaytaradi: ko'rsatiladigan matnlar ro'yxati.
export const errorMessages = (data, t, fallbackKey = "auth.serverError") => {
  const code = data?.code;
  if (code) {
    const key = `auth.err.${code}`;
    const translated = t(key, { seconds: data.retry_after ?? "" });
    if (translated && translated !== key) return [translated];
  }
  const msgs = extractErrors(data);
  return msgs.length ? msgs : [t(fallbackKey)];
};

// -> { ok, status, data: {access, refresh} | xato }
export const login = (data) => postJson("/login/", data);

// Google Identity Services bergan ID token (credential) ni backendga yuboradi.
// -> { ok, status, data: {access, refresh, created} | xato }
export const googleLogin = (credential) => postJson("/auth/google/", { credential });

// Email tasdiqlash: -> 200 {access, refresh}
export const verifyEmail = (email, code) => postJson("/auth/email/verify/", { email, code });

// Tasdiqlash kodini qayta yuborish: -> 200 {resend_after}, 429 {code, retry_after}
export const resendVerification = (email) => postJson("/auth/email/resend/", { email });

// Parolni tiklash kodi: -> doim 200 {resend_after}
export const forgotPassword = (email) => postJson("/auth/password/forgot/", { email });

// Yangi parol: -> 200, 400 {password: [...]} yoki {code: "invalid_code"}
export const resetPassword = (data) => postJson("/auth/password/reset/", data);

// Parolni tiklash kodini ishlatmasdan tekshiradi (2 bosqichli UI uchun): -> 200 {} yoki 400 {code: "invalid_code"|...}
export const verifyResetCode = (email, code) => postJson("/auth/password/verify-code/", { email, code });

// Token bilan so'rov. 401 bo'lsa `refresh()` (AuthContext) chaqirilib, bir marta qayta uriniladi.
const authFetch = async (path, { method = "GET", body, json } = {}, refresh) => {
  const send = () => {
    const headers = { ...langHeaders(), Authorization: "Bearer " + localStorage.getItem("accessToken") };
    if (json !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: json !== undefined ? JSON.stringify(json) : body,
    });
  };
  let response = await send();
  if (response.status === 401 && refresh) {
    await refresh();
    response = await send();
  }
  let data = {};
  try {
    data = await response.json();
  } catch {
    // ignore
  }
  return { ok: response.ok, status: response.status, data };
};

// Profil rasmini (va keyinchalik boshqa maydonlarni) yangilash: multipart -> 200 {user}
export const updateProfile = (formData, refresh) =>
  authFetch("/auth/me/", { method: "PATCH", body: formData }, refresh);

// Parolni o'zgartirish: {old_password, password, password2} -> 200 {access, refresh}
export const changePassword = (data, refresh) =>
  authFetch("/auth/password/change/", { method: "POST", json: data }, refresh);

// -> 201 {email, email_sent, resend_after}
export const register = async (formData) => {
  const response = await fetch(`${BASE_URL}/register/ordinary/`, {
    method: "POST",
    headers: { ...langHeaders() },
    body: formData,
  });
  let body = {};
  try {
    body = await response.json();
  } catch {
    // ignore
  }
  return { ok: response.ok, status: response.status, data: body };
};

export const refreshAccessToken = async (refreshToken) => {
  const { data } = await postJson("/login/refresh/", { refresh: refreshToken });
  return data;
};
