import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useTranslation } from "../../../i18n/LanguageContext";
import { errorMessages, forgotPassword, resetPassword } from "../../../components/authentication/auth";
import { AuthShell, CodeInput } from "../../../components/authentication/AuthShell";
import { inputClass, submitClass, useCountdown } from "../../../components/authentication/authUi";

// Parolni tiklash, 2-qadam: email'dagi kod + yangi parol.
// state: { email, resendAfter } — 1-qadamdan (ConfirmEmail) keladi
function NewPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const email = state?.email;

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useCountdown(state?.resendAfter || 0);

  // To'g'ridan-to'g'ri ochilsa (email yo'q) — 1-qadamga qaytaramiz
  if (!email) return <Navigate to="/confirm-email" replace />;

  const resend = async () => {
    if (resending) return;
    setResending(true);
    try {
      const res = await forgotPassword(email);
      if (res.ok) {
        setCountdown(res.data.resend_after || 60);
        toast.success(t("auth.codeSent"));
      } else {
        errorMessages(res.data, t).forEach((m) => toast.error(m));
      }
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setResending(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== 6 || !password || loading) return;
    if (password !== password2) {
      toast.error(t("auth.checkPassword"));
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword({ email, code, password, password2 });
      if (res.ok) {
        toast.success(t("auth.passwordChanged"));
        navigate("/login");
        return;
      }
      if (res.data?.code === "invalid_code") setCode("");
      errorMessages(res.data, t).forEach((m) => toast.error(m));
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t("auth.newPasswordTitle")} hint={t("auth.newPasswordHintTo", { email })}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.code")}
          </label>
          <CodeInput value={code} onChange={setCode} autoFocus />
          <div className="mt-2 text-right text-sm text-gray-500">
            {countdown > 0 ? (
              <span>{t("auth.resendIn", { seconds: countdown })}</span>
            ) : (
              <button
                type="button"
                onClick={resend}
                disabled={resending}
                className="text-blue-600 hover:underline disabled:opacity-50 cursor-pointer"
              >
                {t("auth.resendCode")}
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.newPassword")}
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} pr-16`}
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-700 cursor-pointer"
            >
              {showPassword ? t("auth.hide") : t("auth.show")}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="password2" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.confirmPassword")}
          </label>
          <input
            id="password2"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            className={inputClass}
            placeholder="••••••••"
          />
        </div>

        <button type="submit" disabled={loading || code.length !== 6} className={submitClass}>
          {loading ? <span className="loading loading-spinner loading-sm" /> : null}
          {t("common.save")}
        </button>

        <div className="text-center text-sm text-gray-500 mt-4">
          <Link to="/login" className="text-blue-600 hover:underline font-semibold">
            {t("auth.toLogin")}
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

export default NewPassword;
