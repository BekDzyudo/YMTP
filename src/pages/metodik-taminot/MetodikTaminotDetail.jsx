import { useEffect, useState, useContext } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import {
  FaArrowLeft,
  FaCalendar,
  FaDownload,
  FaEye,
  FaFileAlt,
  FaUser,
  FaCertificate,
} from "react-icons/fa";
import { MdDateRange } from "react-icons/md";
import useGetFetch from "../../hooks/useGetFetch";
import { useHero } from "../../context/HeroContext";
import { AuthContext } from "../../context/AuthContext";
import { toast } from "react-toastify";
import { useTranslation } from "../../i18n/LanguageContext";
import { getVideoEmbed } from "./videoUtils";

const BASE = import.meta.env.VITE_BASE_URL_EDU;
// Izohlar shu loyihaning o'z backendiga (ktri.uz) yoziladi va u yerdan
// Telegram guruhiga yuboriladi — hujjat ma'lumotlari esa edu.profedu.uz'da qoladi.
const COMMENTS_BASE = `${import.meta.env.VITE_BASE_URL}/shared_app`;

// Metodik ta'minot bo'limidagi har bir tur uchun API sozlamalari.
// "docs" — eski /methodological-support/:eduId yo'li (kasb).
export const METODIK_TYPES = {
  docs: {
    titleKey: "met.cat.docs",
    detailUrl: (id) => `${BASE}/kasb/${id}`,
    filesUrl: (id) => `${BASE}/kasb-files/?kasb=${id}`,
    comments: true,
    landscape: true,
  },
  literature: {
    titleKey: "met.cat.literature",
    detailUrl: (id) => `${BASE}/uquv-qullanma/${id}/`,
    categoryUrl: `${BASE}/uquv-mat-type/`,
    categoryKey: "u_type",
    comments: true,
    files: (item) =>
      item.prof_stand
        ? [{ id: item.id, title: item.name, date: item.date, file: item.prof_stand }]
        : [],
  },
  materials: {
    titleKey: "met.cat.materials",
    detailUrl: (id) => `${BASE}/uquv-material/${id}/`,
    comments: true,
    files: (item) =>
      item.prof_stand
        ? [{ id: item.id, title: item.name, date: item.date, file: item.prof_stand }]
        : [],
  },
  products: {
    titleKey: "met.cat.products",
    detailUrl: (id) => `${BASE}/qisqa-kurs/${id}/`,
    categoryUrl: `${BASE}/qisqa-kurs-tur/`,
    categoryKey: "kurs_tur_id",
    comments: true,
    files: (item) =>
      item.pdf ? [{ id: item.id, title: item.name, date: item.date, file: item.pdf }] : [],
  },
  courses: {
    titleKey: "met.cat.courses",
    detailUrl: (id) => `${BASE}/new-item/${id}/`,
    categoryUrl: `${BASE}/new-category/`,
    categoryKey: "category",
    // Sertifikat rasmlari albom (landscape) formatda
    landscape: true,
    comments: true,
    files: (item) =>
      (item.files || [])
        .filter((f) => f.file)
        .map((f) => ({
          id: f.id,
          title: f.name || item.name,
          date: item.date || f.created_at,
          file: f.file,
        })),
  },
};

// Ro'yxat sahifasidagi filter id -> detail turi
export const METODIK_FILTER_TYPES = {
  1: "docs",
  2: "literature",
  3: "materials",
  4: "products",
  5: "courses",
};


function MetodikTaminotDetail() {
  const { t } = useTranslation();
  const { type = "docs", eduId } = useParams();
  const location = useLocation();
  const config = METODIK_TYPES[type];
  const { setOnHero } = useHero();
  const { auth } = useContext(AuthContext);
  const [comment, setComment] = useState("");

  const { data: item, error: itemError } = useGetFetch(
    config ? config.detailUrl(eduId) : null,
  );
  const { data: kasbFiles, error: filesError } = useGetFetch(
    config?.filesUrl ? config.filesUrl(eduId) : null,
  );
  const { data: categories } = useGetFetch(config?.categoryUrl || null);

  useEffect(() => {
    setOnHero(false);
  }, [setOnHero]);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    // TODO: boshqa bo'limlar uchun izoh API'si keyinroq ulanadi
    if (!config.comments) {
      setComment("");
      toast.info(t("met.commentSoon"));
      return;
    }
    if (!auth?.accessToken) {
      toast.warning(t("met.commentLoginRequired"));
      return;
    }
    try {
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.accessToken}`,
      };
      const response = await fetch(`${COMMENTS_BASE}/metodik-izoh/create/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          kasb: eduId,
          text: comment,
          nomi: item?.name || "",
          turi: t(config.titleKey),
        }),
      });
      if (response.ok) {
        setComment("");
        toast.success(t("met.commentSent"));
      } else {
        toast.error(t("met.commentError"));
      }
    } catch (error) {
      console.error("Izoh yuborishda xatolik:", error);
      toast.error(t("met.commentError"));
    }
  };

  const loading =
    config &&
    ((!item && !itemError) || (config.filesUrl && !kasbFiles && !filesError));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500"></div>
      </div>
    );
  }

  if (!config || !item) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700 mb-4">
            {t("met.notFound")}
          </h2>
          <Link
            to="/methodological-support"
            className="text-blue-600 hover:text-blue-700 font-semibold"
          >
            {t("met.goBack")}
          </Link>
        </div>
      </div>
    );
  }

  const files = config.filesUrl
    ? (Array.isArray(kasbFiles) ? kasbFiles : []).map((f) => ({
        id: f.id,
        title: f.title,
        date: f.date,
        file: f.file,
      }))
    : config.files(item);

  const categoryName =
    config.categoryKey &&
    categories?.find?.((c) => c.id === item[config.categoryKey])?.name;
  const sectionTitle = categoryName || t(config.titleKey);

  const description = item.definition || item.difinition;
  const videoEmbed = getVideoEmbed(item.video);
  const formatDateNumeric = (date) => {
    if (!date) return "";
    const d = new Date(date);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  };
  const formatDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    const months = t("common.months");
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const showInfo =
    type !== "docs" &&
    ((description && description !== item.name) ||
      item.guv_muall ||
      item.guv_nomer ||
      item.guv_date ||
      item.guv_img);

  const SectionTitle = ({ children }) => (
    <h2 className="text-lg sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-5 flex items-center gap-2">
      <span className="w-1 h-6 bg-gradient-to-b from-blue-300 to-blue-700 rounded-full"></span>
      {children}
    </h2>
  );

  return (
    <div className="min-h-screen bg-white sm:pt-12 pt-6 pb-8 sm:pb-12 mb-25 sm:mb-35 px-3 sm:px-5">
      <div className="w-full max-w-7xl 2xl:max-w-10/12 mx-auto">
        {/* Header */}
        <Link
          to="/methodological-support"
          className="inline-flex items-center gap-2 mb-4 sm:mb-6 transition-colors link text-sm md:text-base"
        >
          <FaArrowLeft />
          <span className="font-medium">{t("met.goBack")}</span>
        </Link>

        <div className="mb-6 sm:mb-10 pb-6 sm:pb-8 border-b border-gray-200">
          <div className="text-sm sm:text-base font-semibold text-blue-700 mb-1">
            {t(config.titleKey)}
          </div>
          <h1 className="text-xl sm:text-3xl md:text-4xl font-bold text-gray-900">
            {type === "docs" && item._id && `${item._id} - `}
            {item.name}
          </h1>
          <div className="flex flex-wrap gap-3 mt-3 text-xs sm:text-sm text-gray-600">
            {item.date && (
              <span className="flex items-center gap-2 bg-slate-100 rounded-full px-3 py-1.5">
                <FaCalendar className="text-blue-600" />
                {formatDateNumeric(item.date)}
              </span>
            )}
            {typeof item.view === "number" && (
              <span className="flex items-center gap-2 bg-slate-100 rounded-full px-3 py-1.5">
                <FaEye className="text-blue-600" />
                {item.view} {t("common.views")}
              </span>
            )}
          </div>
        </div>

        <div
          className={`grid grid-cols-1 gap-6 lg:gap-10 ${
            !item.img
              ? ""
              : config.landscape
                ? "md:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
                : "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
          }`}
        >
          {/* Left — A4 cover image */}
          {item.img && (
            <div className={`w-full ${config.landscape ? "max-w-xl" : "max-w-sm"} mx-auto md:max-w-none`}>
              <a
                href={item.img}
                target="_blank"
                rel="noopener noreferrer"
                className="block md:sticky md:top-28 rounded-xl overflow-hidden border border-gray-200 shadow-md hover:shadow-xl transition-shadow bg-slate-50"
              >
                <div className={`${config.landscape ? "aspect-[1.414/1]" : "aspect-[1/1.414]"} w-full`}>
                  <img
                    loading="lazy" decoding="async"
                    src={item.img}
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                </div>
              </a>
            </div>
          )}

          {/* Right — content */}
          <div className="min-w-0 divide-y divide-gray-200 [&>section]:py-6 [&>section:first-child]:pt-0 [&>section:last-child]:pb-0">
            {videoEmbed && (
              <section>
                <SectionTitle>{t("met.video")}</SectionTitle>
                <div className="aspect-video w-full rounded-xl overflow-hidden">
                  <iframe
                    src={videoEmbed}
                    title={item.name}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </section>
            )}

            {(files.length > 0 || !videoEmbed) && (
              <section>
                <SectionTitle>{type === "docs" ? t("met.documents") : sectionTitle}</SectionTitle>
                {files.length > 0 ? (
                  <div className="grid gap-3 sm:gap-4">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all p-3 sm:p-4 flex sm:flex-row flex-col items-start sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 hidden sm:flex items-center justify-center flex-shrink-0">
                            <FaFileAlt className="text-white text-lg" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-gray-800 text-sm sm:text-base line-clamp-2">
                              {file.title}
                            </h3>
                            {file.date && (
                              <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 mt-1">
                                <MdDateRange className="flex-shrink-0" />
                                <span>
                                  {t("met.lastModified")}{" "}
                                  {formatDate(file.date)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <Link
                          to={file.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 sm:px-5 py-1.5 sm:py-2.5 rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-xs sm:text-sm flex-shrink-0"
                        >
                          <FaDownload />
                          {t("common.download")}
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-6">{t("met.noFiles")}</p>
                )}
              </section>
            )}

            {showInfo && (
              <section>
                <SectionTitle>{t("met.info")}</SectionTitle>
                <div className="space-y-4 text-sm sm:text-base text-gray-700">
                  {description && description !== item.name && (
                    <p className="leading-relaxed">{description}</p>
                  )}
                  {item.guv_muall && (
                    <div className="flex items-start gap-3">
                      <FaUser className="text-blue-600 mt-1 flex-shrink-0" />
                      <div>
                        <div className="font-semibold">{t("met.author")}</div>
                        <div className="italic">{item.guv_muall}</div>
                      </div>
                    </div>
                  )}
                  {(item.guv_nomer || item.guv_date) && (
                    <div className="flex items-start gap-3">
                      <FaCertificate className="text-blue-600 mt-1 flex-shrink-0" />
                      <div>
                        <div className="font-semibold">{t("met.certificate")}</div>
                        <div>
                          {item.guv_nomer && <span>№ {item.guv_nomer}</span>}
                          {item.guv_nomer && item.guv_date && <span> · </span>}
                          {item.guv_date && (
                            <span>
                              {formatDateNumeric(item.guv_date)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  {item.guv_img && (
                    <a
                      href={item.guv_img}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full max-w-xs sm:max-w-sm rounded-xl shadow-md overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow"
                    >
                      <img loading="lazy" decoding="async" src={item.guv_img} alt={t("met.certificate")} className="w-full h-auto" />
                    </a>
                  )}
                </div>
              </section>
            )}

            {(
              <section>
                <SectionTitle>{t("met.comments")}</SectionTitle>
                {config.comments && !auth?.accessToken ? (
                  <div className="bg-slate-100 rounded-xl p-4 sm:p-5 max-w-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <p className="text-sm sm:text-base text-gray-700">
                      {t("met.commentLoginRequired")}
                    </p>
                    <Link
                      to="/login"
                      state={{ from: location }}
                      className="flex-shrink-0 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 sm:px-5 py-2 rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm text-center"
                    >
                      {t("met.loginToComment")}
                    </Link>
                  </div>
                ) : (
                  <form
                    onSubmit={handleCommentSubmit}
                    className="bg-slate-100 rounded-xl p-3 sm:p-4 max-w-3xl"
                  >
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={t("met.commentPh")}
                      rows="4"
                      className="w-full bg-transparent p-1 focus:outline-none resize-none text-sm sm:text-base"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer mt-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-4 sm:px-5 py-2 rounded-lg transition-all shadow-md hover:shadow-lg font-semibold text-sm"
                    >
                      {t("met.sendComment")}
                    </button>
                  </form>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default MetodikTaminotDetail;
