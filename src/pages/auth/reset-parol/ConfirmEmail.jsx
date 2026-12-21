import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useTranslation } from "../../../i18n/LanguageContext";
import { errorMessages, forgotPassword } from "../../../components/authentication/auth";
import { AuthShell } from "../../../components/authentication/AuthShell";
import { inputClass, submitClass } from "../../../components/authentication/authUi";

// Parolni tiklash, 1-qadam: email'ga kod yuborish
function ConfirmEmail() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnState = { from: state?.from };
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const value = email.trim();
    if (!value || loading) return;
    setLoading(true);
    try {
      const res = await forgotPassword(value);
      if (res.ok) {
        // backend email bazada bor-yo'qligini oshkor qilmaydi — har doim keyingi qadamga o'tamiz
        navigate("/create-new-parol", { state: { ...returnState, email: value, resendAfter: res.data.resend_after || 60 } });
      } else {
        errorMessages(res.data, t).forEach((m) => toast.error(m));
      }
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t("auth.resetTitle")} hint={t("auth.resetHint")}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
            {t("auth.emailLabel")}
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="example@mail.com"
          />
        </div>

        <button type="submit" disabled={loading} className={submitClass}>
          {loading ? <span className="loading loading-spinner loading-sm" /> : null}
          {t("auth.sendCode")}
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

export default ConfirmEmail;
