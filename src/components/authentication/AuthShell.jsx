import { useState } from "react";
import PropTypes from "prop-types";
import { FiEye, FiEyeOff } from "react-icons/fi";
import LanguageSwitcher from "../LanguageSwitcher";
import { useTranslation } from "../../i18n/LanguageContext";
import { inputClass } from "./authUi";

// Auth sahifalarining umumiy ko'rinishi: chapda brend paneli, o'ngda forma.
export function AuthShell({ title, hint, children }) {
  const { t } = useTranslation();
  return (
    <section className="min-h-screen flex relative">
      <LanguageSwitcher className="absolute top-4 right-4 z-20" />
      <div className="hidden lg:flex lg:w-1/2 bg-[#0B2B4E] relative overflow-hidden items-center justify-center p-12">
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="network" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                <circle cx="10" cy="10" r="2" fill="#FDB913" opacity="0.3" />
                <circle cx="90" cy="30" r="2" fill="#FDB913" opacity="0.3" />
                <circle cx="50" cy="70" r="2" fill="#FDB913" opacity="0.3" />
                <line x1="10" y1="10" x2="90" y2="30" stroke="#FDB913" strokeWidth="1" opacity="0.2" />
                <line x1="90" y1="30" x2="50" y2="70" stroke="#FDB913" strokeWidth="1" opacity="0.2" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#network)" />
          </svg>
        </div>
        <div className="relative z-10 text-center">
          <div className="w-40 h-40 mx-auto mb-8">
            <img src="/new_logo_white_2026.png" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-white text-3xl font-bold mb-2">{t("auth.brand1")}</h1>
          <h2 className="text-[#D4A017] text-3xl font-bold">{t("auth.brand2")}</h2>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">{title}</h2>
            {hint ? <p className="text-sm sm:text-base text-gray-500">{hint}</p> : null}
          </div>
          {children}
          <div className="mt-6 sm:mt-8 text-center text-xs text-gray-400">
            © {new Date().getFullYear()} {t("site.name")}.<br />
            {t("auth.techSupport")} <span className="text-gray-600">+998 94 616-33-66</span>
          </div>
        </div>
      </div>
    </section>
  );
}

AuthShell.propTypes = {
  title: PropTypes.node.isRequired,
  hint: PropTypes.node,
  children: PropTypes.node,
};



// 6 xonali kod maydoni: faqat raqam, telefonda SMS/email kodini avtomatik taklif qiladi
export function CodeInput({ value, onChange, id = "code", autoFocus }) {
  return (
    <input
      id={id}
      name="code"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      autoFocus={autoFocus}
      placeholder="••••••"
      className={`${inputClass} text-center text-2xl tracking-[0.5em] font-mono`}
    />
  );
}

// Parol maydoni: ko'z ikonkasi bilan ko'rsatish/yashirish.
// `visible`/`onToggle` berilsa — bir nechta maydon birga boshqariladi (parol + takrori).
export function PasswordInput({ id, value, onChange, visible, onToggle, autoComplete = "current-password", className = inputClass, inputRef, placeholder = "••••••••" }) {
  const { t } = useTranslation();
  const [ownVisible, setOwnVisible] = useState(false);
  const shown = visible ?? ownVisible;
  const toggle = onToggle ?? (() => setOwnVisible((v) => !v));
  const controlled = value !== undefined ? { value, onChange: (e) => onChange?.(e.target.value) } : {};

  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        ref={inputRef}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${className} pr-11`}
        {...controlled}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={shown ? t("auth.hide") : t("auth.show")}
        title={shown ? t("auth.hide") : t("auth.show")}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
      >
        {shown ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
      </button>
    </div>
  );
}

PasswordInput.propTypes = {
  id: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func,
  visible: PropTypes.bool,
  onToggle: PropTypes.func,
  autoComplete: PropTypes.string,
  className: PropTypes.string,
  inputRef: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
  placeholder: PropTypes.string,
};

CodeInput.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  id: PropTypes.string,
  autoFocus: PropTypes.bool,
};

