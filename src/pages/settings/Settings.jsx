import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FaCamera, FaHome, FaLock, FaUserCircle } from "react-icons/fa";
import SEO from "../../components/SEO";
import { AuthContext } from "../../context/AuthContext";
import { useTranslation } from "../../i18n/LanguageContext";
import useGetFetchProfile from "../../hooks/useGetFetchProfile";
import { changePassword, errorMessages, updateProfile } from "../../components/authentication/auth";
import { PasswordInput } from "../../components/authentication/AuthShell";

// Backend shartnomasi: docs/auth-email-backend.md, 9-bo'lim (PATCH /auth/me/, POST /auth/password/change/)
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const fieldClass =
  "input w-full bg-base-100 border-base-300 focus:outline-none focus:border-blue-500 text-sm sm:text-base";
const primaryBtn =
  "btn bg-gradient-to-br from-[#194882] to-info text-white border-0 rounded-lg disabled:opacity-60";

function Settings() {
  const { t } = useTranslation();
  const { refresh, login, userVersion, bumpUser } = useContext(AuthContext);
  const { data: user, isPending } = useGetFetchProfile(`${import.meta.env.VITE_BASE_URL}/user-data/`, userVersion);

  return (
    <>
      <SEO title={t("settings.title")} description={t("settings.title")} />
      <section className="mx-auto w-full max-w-3xl px-3.5 sm:px-5 py-6 sm:py-10 mb-16">
        <div className="breadcrumbs hidden md:block text-sm mb-4">
          <ul>
            <li>
              <Link to="/" className="text-base-content/70 hover:text-blue-700 transition-colors">
                <FaHome className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                {t("common.home")}
              </Link>
            </li>
            <li className="text-blue-700 font-semibold">{t("settings.title")}</li>
          </ul>
        </div>

        <h1 className="text-2xl md:text-3xl font-bold font-serif mb-6">{t("settings.title")}</h1>

        {isPending && !user ? (
          <div className="flex justify-center py-16">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            <AvatarCard user={user} refresh={refresh} onSaved={bumpUser} />
            <PasswordCard user={user} refresh={refresh} onChanged={login} />
          </div>
        )}
      </section>
    </>
  );
}

function Card({ icon, title, hint, children }) {
  return (
    <div className="rounded-xl sm:rounded-2xl border border-base-300 bg-base-100 p-4 sm:p-6 shadow-sm">
      <div className="flex items-start gap-3 mb-5">
        <span className="mt-0.5 text-blue-600 text-xl">{icon}</span>
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {hint ? <p className="text-sm text-base-content/60 mt-1">{hint}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}

function AvatarCard({ user, refresh, onSaved }) {
  const { t } = useTranslation();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  // tanlangan rasm uchun vaqtinchalik URL — almashganda/yopilganda tozalanadi
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!IMAGE_TYPES.includes(f.type)) {
      toast.error(t("settings.imageType"));
      return;
    }
    if (f.size > MAX_IMAGE_SIZE) {
      toast.error(t("settings.imageSize"));
      return;
    }
    setFile(f);
  };

  const save = async () => {
    if (!file || saving) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("image", file, file.name);
      const res = await updateProfile(fd, refresh);
      if (res.ok) {
        toast.success(t("settings.imageSaved"));
        setFile(null);
        onSaved();
      } else {
        errorMessages(res.data, t).forEach((m) => toast.error(m));
      }
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setSaving(false);
    }
  };

  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
  const src = preview || user?.image || "/person.png";

  return (
    <Card icon={<FaUserCircle />} title={t("settings.photoTitle")} hint={t("settings.photoHint")}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="relative group w-24 h-24 shrink-0 rounded-full overflow-hidden border-2 border-base-300 mx-auto sm:mx-0 cursor-pointer"
          aria-label={t("settings.choosePhoto")}
        >
          <img
            src={src}
            alt=""
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/person.png";
            }}
          />
          <span className="absolute inset-0 bg-black/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <FaCamera className="text-xl" />
          </span>
        </button>

        <div className="flex-1 min-w-0 text-center sm:text-left">
          {fullName ? <p className="font-semibold truncate">{fullName}</p> : null}
          {user?.email ? <p className="text-sm text-base-content/60 truncate">{user.email}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2 justify-center sm:justify-start">
            <input ref={fileRef} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" onChange={pick} />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline btn-sm rounded-lg">
              {t("settings.choosePhoto")}
            </button>
            {file ? (
              <>
                <button type="button" onClick={save} disabled={saving} className={`${primaryBtn} btn-sm`}>
                  {saving ? <span className="loading loading-spinner loading-xs" /> : null}
                  {t("common.save")}
                </button>
                <button type="button" onClick={() => setFile(null)} disabled={saving} className="btn btn-ghost btn-sm rounded-lg">
                  {t("settings.cancel")}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}

function PasswordCard({ user, refresh, onChanged }) {
  const { t } = useTranslation();
  // Google orqali ochilgan hisobda parol yo'q — eski parol so'ralmaydi
  const hasPassword = user?.has_password !== false;
  const [oldPassword, setOldPassword] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const toggle = () => setShow((v) => !v);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if ((hasPassword && !oldPassword) || !password || !password2) {
      toast.error(t("settings.fillAll"));
      return;
    }
    if (password !== password2) {
      toast.error(t("auth.checkPassword"));
      return;
    }
    setSaving(true);
    try {
      const payload = { password, password2 };
      if (hasPassword) payload.old_password = oldPassword;
      const res = await changePassword(payload, refresh);
      if (res.ok) {
        // boshqa qurilmalardagi sessiyalar bekor bo'ladi, bu qurilma yangi tokenlar bilan davom etadi
        if (res.data?.access && res.data?.refresh) onChanged(res.data);
        toast.success(t("auth.passwordChanged"));
        setOldPassword("");
        setPassword("");
        setPassword2("");
      } else {
        errorMessages(res.data, t).forEach((m) => toast.error(m));
      }
    } catch {
      toast.error(t("auth.networkError"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card
      icon={<FaLock />}
      title={hasPassword ? t("settings.passwordTitle") : t("settings.setPasswordTitle")}
      hint={hasPassword ? t("settings.passwordHint") : t("settings.setPasswordHint")}
    >
      <form onSubmit={submit} className="space-y-4 max-w-md">
        {/* parol menejerlari uchun yashirin login maydoni */}
        <input type="email" name="username" autoComplete="username" value={user?.email || ""} readOnly hidden />
        {hasPassword ? (
          <div>
            <label htmlFor="old_password" className="block text-sm font-medium mb-1.5">
              {t("settings.oldPassword")}
            </label>
            <PasswordInput
              id="old_password"
              value={oldPassword}
              onChange={setOldPassword}
              visible={show}
              onToggle={toggle}
              autoComplete="current-password"
              className={fieldClass}
            />
          </div>
        ) : null}
        <div>
          <label htmlFor="new_password" className="block text-sm font-medium mb-1.5">
            {t("auth.newPassword")}
          </label>
          <PasswordInput
            id="new_password"
            value={password}
            onChange={setPassword}
            visible={show}
            onToggle={toggle}
            autoComplete="new-password"
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="new_password2" className="block text-sm font-medium mb-1.5">
            {t("auth.confirmPassword")}
          </label>
          <PasswordInput
            id="new_password2"
            value={password2}
            onChange={setPassword2}
            visible={show}
            onToggle={toggle}
            autoComplete="new-password"
            className={fieldClass}
          />
        </div>
        <button type="submit" disabled={saving} className={primaryBtn}>
          {saving ? <span className="loading loading-spinner loading-sm" /> : null}
          {t("common.save")}
        </button>
      </form>
    </Card>
  );
}

export default Settings;
