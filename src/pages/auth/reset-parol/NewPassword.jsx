import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useTranslation } from "../../../i18n/LanguageContext";
import {
  errorMessages,
  forgotPassword,
  resetPassword,
  verifyResetCode,
} from "../../../components/authentication/auth";
import { AuthShell, CodeInput, PasswordInput } from "../../../components/authentication/AuthShell";
import { submitClass, useCountdown } from "../../../components/authentication/authUi";

// Parolni tiklash, 2-qadam: avval email'dagi kod tasdiqlanadi, keyin yangi parol so'raladi.
// state: { email, resendAfter } — 1-qadamdan (ConfirmEmail) keladi
function NewPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const email = state?.email;
  const returnState = { from: state?.from };

  const [step, setStep] = useState("code"); // "code" | "password"
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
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

  // 1-qadam: kodni tekshiradi (ishlatmasdan), to'g'ri bo'lsa parol qadamiga o'tadi
  const confirmCode = async (e) => {
    e.preventDefault();
    if (code.length !== 6 || verifying) return;
    setVerifying(true);
    try {
      const res = await verifyResetCode(email, code);
      if (res.ok) {
        setStep("password");
      } else {
        if (res.data?.code === "invalid_code") setCode("");
        errorMessages(res.data, t).forEach((m) => toast.error(m));
      }
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setVerifying(false);
    }
  };

  // 2-qadam: yangi parolni kod bilan birga backendga yuboradi (kod shu yerda haqiqatda ishlatiladi)
  const submit = async (e) => {
    e.preventDefault();
    if (!password || loading) return;
    if (password !== password2) {
      toast.error(t("auth.checkPassword"));
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword({ email, code, password, password2 });
      if (res.ok) {
        toast.success(t("auth.passwordChanged"));
        navigate("/login", { state: returnState });
        return;
      }
      if (res.data?.code === "invalid_code" || res.data?.code === "code_expired") {
        // kod orada muddati o'tgan/ishlatilgan bo'lib qoldi — qaytadan kiritishga qaytaramiz
        setStep("code");
        setCode("");
      }
      errorMessages(res.data, t).forEach((m) => toast.error(m));
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setLoading(false);
    }
  };

  if (step === "code") {
    return (
      <AuthShell title={t("auth.newPasswordTitle")} hint={t("auth.newPasswordHintTo", { email })}>
        <form onSubmit={confirmCode} className="space-y-4">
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

          <button type="submit" disabled={verifying || code.length !== 6} className={submitClass}>
            {verifying ? <span className="loading loading-spinner loading-sm" /> : null}
            {t("auth.confirm")}
          </button>

          <div className="text-center text-sm text-gray-500 mt-4">
            <Link to="/login" state={returnState} className="text-blue-600 hover:underline font-semibold">
              {t("auth.toLogin")}
            </Link>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("auth.newPasswordTitle")} hint={t("auth.newPasswordHintTo", { email })}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.newPassword")}
          </label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            visible={showPassword}
            onToggle={() => setShowPassword((v) => !v)}
          />
        </div>

        <div>
          <label htmlFor="password2" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.confirmPassword")}
          </label>
          <PasswordInput
            id="password2"
            autoComplete="new-password"
            value={password2}
            onChange={setPassword2}
            visible={showPassword}
            onToggle={() => setShowPassword((v) => !v)}
          />
        </div>

        <button type="submit" disabled={loading || !password || !password2} className={submitClass}>
          {loading ? <span className="loading loading-spinner loading-sm" /> : null}
          {t("common.save")}
        </button>

        <div className="text-center text-sm text-gray-500 mt-4">
          <Link to="/login" state={returnState} className="text-blue-600 hover:underline font-semibold">
            {t("auth.toLogin")}
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

export default NewPassword;
