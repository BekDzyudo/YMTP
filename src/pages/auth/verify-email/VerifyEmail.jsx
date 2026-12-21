import { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { AuthContext } from "../../../context/AuthContext";
import { useTranslation } from "../../../i18n/LanguageContext";
import { getReturnPath } from "../../../utils/returnPath";
import { errorMessages, resendVerification, verifyEmail } from "../../../components/authentication/auth";
import { AuthShell, CodeInput } from "../../../components/authentication/AuthShell";
import { inputClass, submitClass, useCountdown } from "../../../components/authentication/authUi";

// Ro'yxatdan o'tgandan keyin (yoki tasdiqlanmagan email bilan login qilinganda) shu sahifaga kelinadi.
// state: { email, resendAfter, emailSent, autoResend }
function VerifyEmail() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnState = { from: state?.from };
  const [params] = useSearchParams();
  const { login: handleLogin } = useContext(AuthContext);

  const [email, setEmail] = useState(state?.email || params.get("email") || "");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useCountdown(state?.emailSent === false ? 0 : state?.resendAfter || 0);
  const autoResent = useRef(false);

  const resend = async () => {
    if (!email || resending) return;
    setResending(true);
    try {
      const res = await resendVerification(email);
      if (res.ok) {
        setCountdown(res.data.resend_after || 60);
        toast.success(t("auth.codeSent"));
      } else {
        if (res.data?.retry_after) setCountdown(res.data.retry_after);
        errorMessages(res.data, t).forEach((m) => toast.error(m));
      }
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setResending(false);
    }
  };

  // Login sahifasidan "email tasdiqlanmagan" bilan kelinsa — eski kod muddati o'tgan bo'lishi mumkin, yangisini so'raymiz
  useEffect(() => {
    if (state?.autoResend && email && !autoResent.current) {
      autoResent.current = true;
      resend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || code.length !== 6 || loading) return;
    setLoading(true);
    try {
      const res = await verifyEmail(email.trim(), code);
      if (res.ok && res.data.access) {
        handleLogin(res.data);
        toast.success(t("auth.emailVerified"));
        navigate(getReturnPath(state), { replace: true });
        return;
      }
      if (res.data?.code === "already_verified") {
        toast.info(t("auth.err.already_verified"));
        navigate("/login", { state: returnState });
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
    <AuthShell
      title={t("auth.verifyTitle")}
      hint={state?.email ? t("auth.verifyHintTo", { email: state.email }) : t("auth.verifyHint")}
    >
      {state?.emailSent === false ? (
        <div className="alert alert-warning mb-4 text-sm">{t("auth.emailNotSent")}</div>
      ) : null}

      <form onSubmit={submit} className="space-y-4">
        {!state?.email ? (
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
              {t("auth.emailLabel")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="example@mail.com"
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.code")}
          </label>
          <CodeInput value={code} onChange={setCode} autoFocus={Boolean(state?.email)} />
        </div>

        <button type="submit" disabled={loading || code.length !== 6 || !email} className={submitClass}>
          {loading ? <span className="loading loading-spinner loading-sm" /> : null}
          {t("auth.confirm")}
        </button>

        <div className="text-center text-sm text-gray-500">
          {countdown > 0 ? (
            <span>{t("auth.resendIn", { seconds: countdown })}</span>
          ) : (
            <button
              type="button"
              onClick={resend}
              disabled={!email || resending}
              className="text-blue-600 hover:underline disabled:opacity-50 cursor-pointer"
            >
              {t("auth.resendCode")}
            </button>
          )}
        </div>

        <div className="text-center text-sm text-gray-500">
          <Link to="/login" state={returnState} className="text-blue-600 hover:underline font-semibold">
            {t("auth.toLogin")}
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}

export default VerifyEmail;
