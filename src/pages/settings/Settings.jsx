import { useContext, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaCamera, FaCheckCircle, FaChevronRight, FaCloudUploadAlt, FaEnvelope, FaHome, FaShieldAlt, FaUser,
} from "react-icons/fa";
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
  "w-full px-4 py-2.5 sm:py-3 bg-base-100 border border-base-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm sm:text-base";
const primaryBtn =
  "btn bg-gradient-to-br from-[#194882] to-info text-white border-0 rounded-lg shadow-md hover:shadow-lg disabled:opacity-60";

const TABS = [
  { key: "profile", icon: FaUser, label: "settings.tabProfile" },
  { key: "security", icon: FaShieldAlt, label: "settings.tabSecurity" },
];

const fallbackAvatar = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = "/person.png";
};

function Settings() {
  const { t } = useTranslation();
  const { refresh, login, userVersion, bumpUser } = useContext(AuthContext);
  const { data: user, isPending } = useGetFetchProfile(`${import.meta.env.VITE_BASE_URL}/user-data/`, userVersion);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((x) => x.key === params.get("tab")) ? params.get("tab") : "profile";

  // Rasm tanlash holati banner va "Profil" bo'limi o'rtasida umumiy
  const fileInputRef = useRef(null);
  const photo = usePhotoUpload({ inputRef: fileInputRef, refresh, onSaved: bumpUser });

  return (
    <>
      <SEO title={t("settings.title")} description={t("settings.title")} />
      <section className="mx-auto w-full 2xl:w-10/12 px-3.5 sm:px-5 pt-6 sm:pt-10 mb-25 sm:mb-35">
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

        {isPending && !user ? (
          <div className="flex justify-center py-24">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        ) : (
          <>
            <ProfileBanner user={user} preview={photo.preview} onPick={photo.open} />

            <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] items-start">
              <nav className="flex lg:flex-col gap-2 overflow-x-auto rounded-2xl border border-base-300 bg-base-100 p-2 shadow-sm lg:sticky lg:top-24">
                {TABS.map(({ key, icon, label }) => {
                  const Icon = icon;
                  const active = key === tab;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setParams({ tab: key }, { replace: true })}
                      className={`flex-1 lg:flex-none flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "bg-gradient-to-br from-[#194882] to-info text-white shadow-md"
                          : "text-base-content/70 hover:bg-base-200 hover:text-base-content"
                      }`}
                    >
                      <Icon className="shrink-0" />
                      <span className="flex-1 text-left">{t(label)}</span>
                      <FaChevronRight className={`hidden lg:block text-xs ${active ? "opacity-80" : "opacity-30"}`} />
                    </button>
                  );
                })}
              </nav>

              <div className="min-w-0">
                {tab === "profile" ? (
                  <ProfilePanel user={user} photo={photo} />
                ) : (
                  <SecurityPanel user={user} refresh={refresh} onChanged={login} />
                )}
              </div>
            </div>
          </>
        )}
        {/* yashirin fayl tanlagich — banner va panel ikkalasi ham shuni ochadi */}
        <input ref={fileInputRef} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" onChange={photo.onInput} />
      </section>
    </>
  );
}

// ---------- rasm yuklash mantiqi ----------
function usePhotoUpload({ inputRef, refresh, onSaved }) {
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const accept = (f) => {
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

  return {
    file,
    preview,
    saving,
    accept,
    save,
    cancel: () => setFile(null),
    open: () => inputRef.current?.click(),
    onInput: (e) => {
      accept(e.target.files?.[0]);
      e.target.value = "";
    },
  };
}

// ---------- yuqoridagi banner ----------
function ProfileBanner({ user, preview, onPick }) {
  const { t } = useTranslation();
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
  const roleKey = `settings.role.${user?.user_roles || "ordinary_user"}`;
  const role = t(roleKey) !== roleKey ? t(roleKey) : null;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
      <div className="relative h-28 sm:h-36 bg-gradient-to-br from-[#0B2B4E] via-[#194882] to-info">
        <svg className="absolute inset-0 w-full h-full opacity-25" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <pattern id="settings-net" width="90" height="90" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="2" fill="#FDB913" />
              <circle cx="80" cy="35" r="2" fill="#FDB913" />
              <circle cx="40" cy="75" r="2" fill="#FDB913" />
              <line x1="10" y1="10" x2="80" y2="35" stroke="#FDB913" strokeWidth="0.8" opacity="0.6" />
              <line x1="80" y1="35" x2="40" y2="75" stroke="#FDB913" strokeWidth="0.8" opacity="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#settings-net)" />
        </svg>
      </div>

      <div className="px-4 sm:px-8 pb-5 sm:pb-6 flex flex-col sm:flex-row sm:items-end gap-4 -mt-14 sm:-mt-16">
        <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 mx-auto sm:mx-0">
          <img
            src={preview || user?.image || "/person.png"}
            onError={fallbackAvatar}
            alt=""
            className="w-full h-full rounded-full object-cover border-4 border-base-100 shadow-lg bg-base-200"
          />
          <button
            type="button"
            onClick={onPick}
            aria-label={t("settings.choosePhoto")}
            title={t("settings.choosePhoto")}
            className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-gradient-to-br from-[#194882] to-info text-white flex items-center justify-center shadow-md border-2 border-base-100 hover:scale-105 transition-transform cursor-pointer"
          >
            <FaCamera className="text-sm" />
          </button>
        </div>

        <div className="flex-1 min-w-0 text-center sm:text-left sm:pb-1">
          <h1 className="text-xl sm:text-2xl font-bold font-serif truncate">{fullName || t("settings.title")}</h1>
          {user?.email ? (
            <p className="mt-1 text-sm text-base-content/60 flex items-center justify-center sm:justify-start gap-2 min-w-0">
              <FaEnvelope className="shrink-0 text-xs" />
              <span className="truncate">{user.email}</span>
            </p>
          ) : null}
        </div>

        {role ? (
          <span className="self-center sm:self-end sm:mb-1 inline-flex items-center gap-1.5 rounded-full bg-[#D4A017]/15 text-[#a77d0d] px-3 py-1 text-xs font-semibold">
            <FaCheckCircle />
            {role}
          </span>
        ) : null}
      </div>
    </div>
  );
}

ProfileBanner.propTypes = {
  user: PropTypes.object,
  preview: PropTypes.string,
  onPick: PropTypes.func.isRequired,
};

// ---------- panel karkasi ----------
function Panel({ title, hint, children }) {
  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 shadow-sm">
      <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-base-300">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint ? <p className="text-sm text-base-content/60 mt-1">{hint}</p> : null}
      </div>
      <div className="p-5 sm:p-7">{children}</div>
    </div>
  );
}

Panel.propTypes = {
  title: PropTypes.node.isRequired,
  hint: PropTypes.node,
  children: PropTypes.node,
};

// ---------- "Profil" bo'limi ----------
function ProfilePanel({ user, photo }) {
  const { t } = useTranslation();
  const [dragging, setDragging] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    photo.accept(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-6">
      <Panel title={t("settings.photoTitle")} hint={t("settings.photoHint")}>
        <div className="flex flex-col sm:flex-row gap-5 items-center">
          <img
            src={photo.preview || user?.image || "/person.png"}
            onError={fallbackAvatar}
            alt=""
            className="w-24 h-24 rounded-2xl object-cover border border-base-300 bg-base-200 shrink-0"
          />

          <button
            type="button"
            onClick={photo.open}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex-1 w-full rounded-xl border-2 border-dashed px-4 py-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer ${
              dragging ? "border-info bg-info/10" : "border-base-300 hover:border-info hover:bg-base-200/60"
            }`}
          >
            <FaCloudUploadAlt className="text-3xl text-info" />
            <span className="text-sm font-medium">
              {photo.file ? photo.file.name : t("settings.dropHint")}
            </span>
            <span className="text-xs text-base-content/50">{t("settings.photoHint")}</span>
          </button>
        </div>

        {photo.file ? (
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={photo.cancel} disabled={photo.saving} className="btn btn-ghost rounded-lg">
              {t("settings.cancel")}
            </button>
            <button type="button" onClick={photo.save} disabled={photo.saving} className={primaryBtn}>
              {photo.saving ? <span className="loading loading-spinner loading-sm" /> : null}
              {t("common.save")}
            </button>
          </div>
        ) : null}
      </Panel>

      <Panel title={t("settings.infoTitle")} hint={t("settings.infoHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnlyField label={t("auth.firstName")} value={user?.first_name} />
          <ReadOnlyField label={t("auth.lastName")} value={user?.last_name} />
          <div className="sm:col-span-2">
            <ReadOnlyField label={t("auth.emailLabel")} value={user?.email} />
          </div>
        </div>
      </Panel>
    </div>
  );
}

ProfilePanel.propTypes = {
  user: PropTypes.object,
  photo: PropTypes.object.isRequired,
};

function ReadOnlyField({ label, value }) {
  return (
    <div>
      <span className="block text-sm font-medium mb-1.5 text-base-content/70">{label}</span>
      <div className="px-4 py-2.5 sm:py-3 rounded-lg bg-base-200 border border-base-300 text-sm sm:text-base truncate">
        {value || "—"}
      </div>
    </div>
  );
}

ReadOnlyField.propTypes = {
  label: PropTypes.node.isRequired,
  value: PropTypes.string,
};

// ---------- "Xavfsizlik" bo'limi ----------
const passwordScore = (p) => {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s += 1;
  if (p.length >= 12) s += 1;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s += 1;
  if (/\d/.test(p)) s += 1;
  if (/[^A-Za-z0-9]/.test(p)) s += 1;
  return Math.min(4, Math.max(1, s - (p.length < 8 ? 1 : 0)));
};
const STRENGTH = [
  null,
  { key: "settings.strength1", color: "bg-red-500", text: "text-red-500" },
  { key: "settings.strength2", color: "bg-orange-500", text: "text-orange-500" },
  { key: "settings.strength3", color: "bg-yellow-500", text: "text-yellow-600" },
  { key: "settings.strength4", color: "bg-green-500", text: "text-green-600" },
];

function SecurityPanel({ user, refresh, onChanged }) {
  const { t } = useTranslation();
  // Google orqali ochilgan hisobda parol yo'q — joriy parol so'ralmaydi
  const hasPassword = user?.has_password !== false;
  const [oldPassword, setOldPassword] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const toggle = () => setShow((v) => !v);

  const score = passwordScore(password);
  const strength = STRENGTH[score];
  const mismatch = password2.length > 0 && password !== password2;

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
    <Panel
      title={hasPassword ? t("settings.passwordTitle") : t("settings.setPasswordTitle")}
      hint={hasPassword ? t("settings.passwordHint") : t("settings.setPasswordHint")}
    >
      <form onSubmit={submit} className="space-y-5 max-w-lg">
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
            <Link to="/confirm-email" className="inline-block mt-1.5 text-xs text-blue-600 hover:underline">
              {t("auth.forgot")}
            </Link>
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
          {password ? (
            <div className="mt-2">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-colors ${i <= score ? strength.color : "bg-base-300"}`}
                  />
                ))}
              </div>
              <p className={`mt-1 text-xs font-medium ${strength.text}`}>{t(strength.key)}</p>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-base-content/50">{t("settings.passwordRules")}</p>
          )}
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
            className={`${fieldClass} ${mismatch ? "border-red-500" : ""}`}
          />
          {mismatch ? <p className="mt-1.5 text-xs text-red-500">{t("auth.checkPassword")}</p> : null}
        </div>

        <div className="pt-1">
          <button type="submit" disabled={saving} className={`${primaryBtn} w-full sm:w-auto`}>
            {saving ? <span className="loading loading-spinner loading-sm" /> : <FaShieldAlt />}
            {hasPassword ? t("settings.updatePassword") : t("settings.setPasswordTitle")}
          </button>
        </div>
      </form>
    </Panel>
  );
}

SecurityPanel.propTypes = {
  user: PropTypes.object,
  refresh: PropTypes.func.isRequired,
  onChanged: PropTypes.func.isRequired,
};

export default Settings;
