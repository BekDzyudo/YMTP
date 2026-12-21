import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FaSearch, FaTimes } from "react-icons/fa";
import Pagination from "../../components/Pagination";
import SEO from "../../components/SEO";
import useGetFetch from "../../hooks/useGetFetch";
import { useTranslation } from "../../i18n/LanguageContext";

const PAGE_SIZE = 30;
const SEARCH_FIELDS = ["kasb_kodi", "fan_nomi", "talim_muassasa", "fish", "guvohnoma_raqami"];

// Eski (o', g', sh, ch) va yangi (ö, ğ, ş, ç) alifboda, apostrof bilan yoki apostrofsiz yozilgan
// so'zlar bir xil topilishi uchun ikkala tomon ham bitta ko'rinishga keltiriladi.
const normalize = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/ö/g, "o")
    .replace(/ğ/g, "g")
    .replace(/ş/g, "sh")
    .replace(/ç/g, "ch")
    .replace(/['‘’ʻʼ`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const detailPath = (item) => `/digital-educational-resources/rtr-detail/${item.subject}`;

function RTRAuthors() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const listRef = useRef(null);
  // Qidiruv va sahifa URL'da turadi: materialdan "orqaga" qaytganda ro'yxat o'sha joyida ochiladi
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(() => params.get("q") || "");

  const { data, error } = useGetFetch(
    `${import.meta.env.VITE_BASE_URL_RTR}/v1/rtr_base_app/natijalar/`
  );

  const rows = useMemo(
    () =>
      (Array.isArray(data) ? data : []).map((item) => ({
        item,
        haystack: normalize(SEARCH_FIELDS.map((key) => item[key]).join(" ")),
      })),
    [data]
  );

  const filtered = useMemo(() => {
    const words = normalize(search).split(" ").filter(Boolean);
    return rows
      .filter(({ haystack }) => words.every((word) => haystack.includes(word)))
      .map(({ item }) => item);
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, parseInt(params.get("page"), 10) || 1), totalPages);
  const offset = (page - 1) * PAGE_SIZE;
  const visible = filtered.slice(offset, offset + PAGE_SIZE);

  const updateParam = (changes) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) =>
          value ? next.set(key, value) : next.delete(key)
        );
        return next;
      },
      { replace: true }
    );

  const handleSearch = (value) => {
    setSearch(value);
    updateParam({ q: value.trim(), page: null });
  };

  const handlePage = (next) => {
    updateParam({ page: next > 1 ? String(next) : null });
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openRow = (e, item) => {
    // Havolaning o'zi bosilsa Link ishlaydi; matn belgilanayotgan bo'lsa sahifa almashmaydi
    if (e.target.closest("a") || window.getSelection()?.toString()) return;
    navigate(detailPath(item));
  };

  const columns = [
    t("rtr.col.profession"),
    t("rtr.col.subject"),
    t("rtr.col.institution"),
    t("rtr.col.fullName"),
    t("rtr.col.certificate"),
  ];

  return (
    <>
      <SEO title={t("rtr.authors")} description={t("rtr.authorsTitle")} />

      <section className="w-full px-3.5 sm:px-5 xl:max-w-7xl 2xl:max-w-10/12 mx-auto pt-4 sm:pt-8 mb-25 sm:mb-40">
        <div className="breadcrumbs text-xs sm:text-sm">
          <ul>
            <li>
              <Link to="/">{t("common.home")}</Link>
            </li>
            <li>
              <Link to="/digital-educational-resources">{t("nav.digitalResources")}</Link>
            </li>
            <li>{t("rtr.authors")}</li>
          </ul>
        </div>

        <h1 className="text-base sm:text-xl lg:text-2xl font-bold text-center text-[#194882] leading-snug max-w-5xl mx-auto mt-4 sm:mt-6">
          {t("rtr.authorsTitle")}
        </h1>

        <div ref={listRef} className="scroll-mt-24 flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 sm:mt-10 mb-4 sm:mb-6">
          <span className="order-2 sm:order-1 text-sm font-semibold text-gray-700 bg-blue-100 px-4 py-2 rounded-full whitespace-nowrap" aria-live="polite">
            {t("rtr.authorsFound", { count: filtered.length })}
          </span>
          <div className="order-1 sm:order-2 relative w-full sm:max-w-xl h-11 sm:h-12">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={t("rtr.authorsSearch")}
              aria-label={t("rtr.authorsSearch")}
              className="w-full h-full rounded-full border border-gray-200 pl-11 pr-11 focus:outline-none focus:border-blue-400 transition text-sm sm:text-base bg-white text-gray-800 shadow-sm text-ellipsis"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearch("")}
                aria-label={t("rtr.clearSearch")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <FaTimes />
              </button>
            )}
          </div>
        </div>

        {error ? (
          <p className="text-center py-16 text-gray-500">{t("common.error")}</p>
        ) : !data ? (
          <div className="flex justify-center py-16">
            <span className="loading loading-spinner loading-lg text-info" aria-label={t("common.loading")} />
          </div>
        ) : visible.length === 0 ? (
          <p className="text-center py-16 text-gray-500">{t("res.nothingFound")}</p>
        ) : (
          <>
            {/* Kompyuter va planshet: jadval */}
            <div className="hidden md:block overflow-x-auto rounded-2xl shadow-lg border border-gray-100">
              <table className="w-full text-sm xl:text-base text-gray-800 bg-white">
                <thead className="bg-linear-to-r from-[#194882] to-info text-white">
                  <tr>
                    <th className="px-3 py-3.5">№</th>
                    {columns.map((column) => (
                      <th key={column} className="px-3 py-3.5 text-left font-semibold">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item, index) => (
                    <tr
                      key={item.id}
                      onClick={(e) => openRow(e, item)}
                      className="group cursor-pointer border-t border-gray-100 even:bg-slate-50 hover:bg-blue-50 transition-colors"
                    >
                      <td className="px-3 py-4 text-center text-gray-500">{offset + index + 1}</td>
                      <td className="px-3 py-4 min-w-44">{item.kasb_kodi || "—"}</td>
                      <td className="px-3 py-4 min-w-48">
                        <Link to={detailPath(item)} className="font-semibold group-hover:text-blue-600 hover:underline">
                          {item.fan_nomi}
                        </Link>
                      </td>
                      <td className="px-3 py-4 min-w-56">{item.talim_muassasa || "—"}</td>
                      <td className="px-3 py-4 min-w-44">{item.fish || "—"}</td>
                      <td className="px-3 py-4 whitespace-nowrap">{item.guvohnoma_raqami || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Telefon: har bir qator alohida kartochka */}
            <ul className="md:hidden grid gap-3">
              {visible.map((item, index) => (
                <li key={item.id}>
                  <Link
                    to={detailPath(item)}
                    className="block rounded-2xl bg-white border border-gray-200 shadow-sm p-4 text-sm text-gray-800 active:bg-blue-50"
                  >
                    <p className="font-bold text-[#194882]">
                      {offset + index + 1}. {item.fan_nomi}
                    </p>
                    <p className="text-gray-500 mt-1">{item.kasb_kodi}</p>
                    {item.fish && <p className="font-semibold mt-3">{item.fish}</p>}
                    {item.talim_muassasa && <p className="text-gray-600 mt-1">{item.talim_muassasa}</p>}
                    {item.guvohnoma_raqami && (
                      <p className="mt-3 text-xs">
                        {t("rtr.col.certificate")}: <b>{item.guvohnoma_raqami}</b>
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <Pagination current_page={page} total_pages={totalPages} onPageChange={handlePage} />
            )}
          </>
        )}
      </section>
    </>
  );
}

export default RTRAuthors;
