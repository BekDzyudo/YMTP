import PropTypes from "prop-types";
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

CodeInput.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  id: PropTypes.string,
  autoFocus: PropTypes.bool,
};

