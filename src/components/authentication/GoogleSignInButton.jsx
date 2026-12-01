import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { useTranslation } from "../../i18n/LanguageContext";

// Google Identity Services: https://developers.google.com/identity/gsi/web
// Tugma Google'dan ID token (JWT) oladi va onCredential(credential) ni chaqiradi.
// Tokenni tekshirish va foydalanuvchini yaratish — backend ishi (docs/auth-backend.md).
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GSI_SRC = "https://accounts.google.com/gsi/client";

let gsiPromise;
const loadGsi = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => {
        gsiPromise = undefined;
        reject(new Error("Google script yuklanmadi"));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
};

const LOCALES = { uz: "uz", ru: "ru", en: "en" };

function GoogleSignInButton({ onCredential, text = "signin_with" }) {
  const { lang, t } = useTranslation();
  const containerRef = useRef(null);
  const callbackRef = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    loadGsi()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (res) => callbackRef.current(res.credential),
          ux_mode: "popup",
          use_fedcm_for_prompt: true,
        });
        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text,
          logo_alignment: "center",
          locale: LOCALES[lang] || "uz",
          width: Math.min(containerRef.current.offsetWidth || 400, 400),
        });
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
    };
  }, [lang, text]);

  // Client ID sozlanmagan yoki Google script yuklanmagan bo'lsa — o'xshash zaxira tugma.
  // Bosilganda tushuntirish chiqadi; Client ID qo'yilgach haqiqiy Google tugmasi chiqadi.
  if (!CLIENT_ID || failed) {
    return (
      <button
        type="button"
        onClick={() => toast.info(t(CLIENT_ID ? "auth.googleUnavailable" : "auth.googleNotConfigured"))}
        className="w-full max-w-100 mx-auto h-10 flex items-center justify-center gap-3 bg-white border border-[#dadce0] rounded-sm text-sm font-medium text-[#3c4043] hover:bg-[#f8faff] hover:border-[#d2e3fc] transition-colors cursor-pointer"
      >
        <GoogleLogo />
        {t(text === "signup_with" ? "auth.googleSignUp" : "auth.googleSignIn")}
      </button>
    );
  }

  return <div ref={containerRef} className="w-full flex justify-center min-h-10" />;
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

GoogleSignInButton.propTypes = {
  onCredential: PropTypes.func.isRequired,
  text: PropTypes.oneOf(["signin_with", "signup_with", "continue_with", "signin"]),
};

export default GoogleSignInButton;
