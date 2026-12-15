import React, { useState, useMemo, useEffect } from "react";
import {
  FaCalendar,
  FaNewspaper,
  FaTrophy,
  FaUsers,
  FaGraduationCap,
  FaHandshake,
  FaLightbulb,
  FaHome,
  FaBalanceScale,
  FaChalkboardTeacher,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import { useHero } from "../../context/HeroContext";
import Pagination from "../../components/Pagination";
import SEO from "../../components/SEO";
import { useTranslation } from "../../i18n/LanguageContext";

// categorySlug berilsa (masalan "elon") — faqat shu kategoriya ko'rsatiladi (E'lonlar sahifasi)
function NewsList({ categorySlug }) {
  const { t, lang } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState("Barchasi");
  const [currentPage, setCurrentPage] = useState(1);
  const { setOnHero } = useHero();
  const [allNews, setAllNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const firstRes = await fetch(
          `${import.meta.env.VITE_BASE_URL}/shared_app/yangiliklar/?page=1`
        );
        const firstJson = await firstRes.json();
        const totalPages = firstJson.total_pages || 1;

        let allResults = [...(firstJson.results || [])];

        if (totalPages > 1) {
          const pagePromises = [];
          for (let p = 2; p <= totalPages; p++) {
            pagePromises.push(
              fetch(`${import.meta.env.VITE_BASE_URL}/shared_app/yangiliklar/?page=${p}`)
                .then((r) => r.json())
                .then((j) => j.results || [])
            );
          }
          const restPages = await Promise.all(pagePromises);
          restPages.forEach((results) => {
            allResults = [...allResults, ...results];
          });
        }

        setAllNews(allResults);
      } catch (error) {
        console.error("Ma'lumot yuklashda xatolik:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [lang]);

  useEffect(() => {
    setOnHero(false);
    return () => setOnHero(false);
  }, [setOnHero]);

  // Kategoriyaga mos icon va gradient
  const getCategoryStyle = (kategoriya) => {
    // Backend tilga bog'liq bo'lmagan kategoriya_slug qaytaradi
    const slugToKey = {
      uchrashuv: "Uchrashuv", talim: "Ta'lim", yutuqlar: "Yutuqlar", tadbir: "Tadbir",
      texnologiya: "Texnologiya", hamkorlik: "Hamkorlik", elon: "Elon", korrupsiya: "Korrupsiya",
      seminar: "Seminar",
    };
    const styles = {
      "Uchrashuv": {
        icon: <FaHandshake size={18} />,
        gradient: "from-blue-500 to-cyan-500",
        bgLight: "bg-blue-50",
        textColor: "text-blue-600",
      },
      "Ta'lim": {
        icon: <FaGraduationCap size={18} />,
        gradient: "from-emerald-500 to-teal-500",
        bgLight: "bg-emerald-50",
        textColor: "text-emerald-600",
      },
      "Yutuqlar": {
        icon: <FaTrophy size={18} />,
        gradient: "from-amber-500 to-orange-500",
        bgLight: "bg-amber-50",
        textColor: "text-amber-600",
      },
      "Tadbir": {
        icon: <FaUsers size={18} />,
        gradient: "from-violet-500 to-purple-500",
        bgLight: "bg-violet-50",
        textColor: "text-violet-600",
      },
      "Texnologiya": {
        icon: <FaLightbulb size={18} />,
        gradient: "from-emerald-500 to-teal-500",
        bgLight: "bg-emerald-50",
        textColor: "text-emerald-600",
      },
      "Hamkorlik": {
        icon: <FaHandshake size={18} />,
        gradient: "from-pink-500 to-rose-500",
        bgLight: "bg-pink-50",
        textColor: "text-pink-600",
      },
      "Elon": {
        icon: <FaNewspaper size={18} />,
        gradient: "from-indigo-500 to-blue-500",
        bgLight: "bg-indigo-50",
        textColor: "text-indigo-600",
      },
      "Korrupsiya": {
        icon: <FaBalanceScale size={18} />,
        gradient: "from-red-500 to-pink-500",
        bgLight: "bg-red-50",
        textColor: "text-red-600",
      },
      "Seminar": {
        icon: <FaChalkboardTeacher size={18} />,
        gradient: "from-sky-500 to-indigo-500",
        bgLight: "bg-sky-50",
        textColor: "text-sky-600",
      },
    };

    return (
      styles[slugToKey[kategoriya] || kategoriya] || {
        icon: <FaNewspaper size={18} />,
        gradient: "from-blue-500 to-cyan-500",
        bgLight: "bg-blue-50",
        textColor: "text-blue-600",
      }
    );
  };

  // Sanani formatlash
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const months = t("common.months");
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // HTML taglarini olib tashlash
  const stripHtml = (html) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  // Title ni kesish
  const truncateTitle = (text, maxLength = 80) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substr(0, maxLength);
    const lastSpace = truncated.lastIndexOf(" ");
    return truncated.substr(0, lastSpace) + "...";
  };

  // Excerpt ni kesish
  const truncateExcerpt = (text, maxLength = 120) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substr(0, maxLength);
    const lastSpace = truncated.lastIndexOf(" ");
    return truncated.substr(0, lastSpace) + "...";
  };

  const newsData = useMemo(
    () =>
      allNews.map((item) => ({
        id: item.id,
        title: item.title,
        excerpt: stripHtml(item.text || ""),
        date: formatDate(item.sana),
        image: item.image,
        category: item.kategoriya,
        slug: item.kategoriya_slug,
        ...getCategoryStyle(item.kategoriya_slug || item.kategoriya),
      })),
    [allNews]
  );

  // Kategoriyalar ro'yxati
  const scopedNews = useMemo(
    () => (categorySlug ? newsData.filter((item) => item.slug === categorySlug) : newsData),
    [newsData, categorySlug]
  );

  const categories = useMemo(
    () => ["Barchasi", ...new Set(scopedNews.map((item) => item.category))],
    [scopedNews]
  );

  // Filter - barcha datadan
  const filteredNews = useMemo(() => {
    if (selectedCategory === "Barchasi") return scopedNews;
    return scopedNews.filter((item) => item.category === selectedCategory);
  }, [scopedNews, selectedCategory]);

  const pageTitle = categorySlug ? t("nav.announcements") : t("nav.news");

  // Kategoriya o'zgarganda sahifani tiklash
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const itemsPerPage = 12;
  const totalPages = Math.ceil(filteredNews.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentNews = filteredNews.slice(startIndex, startIndex + itemsPerPage);

  if (loading) {
    return (
      <section className="relative min-h-screen w-full bg-linear-to-b from-base-100 via-base-200 to-base-100 py-24 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-base-content/70">
            {t("news.loading")}
          </p>
        </div>
      </section>
    );
  }

  if (!allNews.length && !loading) {
    return (
      <section className="relative min-h-screen w-full bg-linear-to-b from-base-100 via-base-200 to-base-100 py-24 flex items-center justify-center">
        <div className="text-center">
          <p className="text-error">{t("news.notFound")}</p>
        </div>
      </section>
    );
  }

  return (
    <>
      <SEO 
        title={pageTitle}
        description={t("news.seoDesc")}
        keywords="yangiliklar, tadbirlar, elon, hamkorlik, yutuqlar, kasbiy ta'lim yangiliklari"
      />
      
      <section className="bg-slate-100 relative min-h-screen w-full bg-linear-to-b from-base-100 via-base-200 to-base-100 py-10 sm:py-24 mb-16 sm:mb-40">
      <div className="px-3.5 sm:px-5 mx-auto w-full xl:w-full 2xl:w-11/12">
        {/* Header with Filter */}
        <div className="mb-4 sm:mb-8">
          {/* Breadcrumb */}
          <div className="hidden md:block breadcrumbs text-base mb-4">
            <ul>
              <li>
                <Link to="/" className="text-base-content/70 hover:text-blue-700 transition-colors">
                  <FaHome className="w-4 h-4 mr-1" />
                  {t("common.home")}
                </Link>
              </li>
              <li className="text-blue-700 font-semibold">{pageTitle}</li>
            </ul>
          </div>

          <div className="flex flex-col items-center lg:flex-row lg:items-end lg:justify-between gap-4 mb-10">
            <div>
              <h1 className="text-2xl sm:text-4xl font-serif lg:text-5xl font-black text-[#0d4ea3]">
                {categorySlug ? pageTitle : t("news.all")}
              </h1>
            </div>

            {/* Category Filter (bitta kategoriya sahifasida kerak emas) */}
            {/* Mobile: Select dropdown (< 640px) */}
            <div className={categorySlug ? "hidden" : "sm:hidden w-full"}>
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="select select-bordered w-full bg-base-100 border-base-300 focus:outline-none focus:border-blue-600 cursor-pointer font-semibold"
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category === "Barchasi" ? t("common.all") : category}
                  </option>
                ))}
              </select>
            </div>

            {/* Tablet & Desktop: Buttons (≥ 640px) */}
            <div className={categorySlug ? "hidden" : "hidden sm:flex flex-wrap gap-2 justify-start lg:justify-end"}>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => handleCategoryChange(category)}
                  className={`md:px-4 md:py-2 px-2 py-1 rounded-full text-xs md:text-sm font-semibold transition-all duration-300 cursor-pointer ${
                    selectedCategory === category
                      ? "bg-gradient-to-br from-[#194882] to-info text-white shadow-lg"
                      : "bg-base-100 text-base-content hover:bg-base-200 border border-base-300"
                  }`}
                >
                  {category === "Barchasi" ? t("common.all") : category}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* News Grid */}
        {currentNews.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {currentNews.map((news) => (
                <Link key={news.id} to={`/news/${news.id}`} className="group">
                  <div className="relative h-full bg-base-100 rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl border border-base-300 flex flex-col transition-all duration-300 hover:-translate-y-2">
                    {/* Image */}
                    <div className="relative h-60.5 overflow-hidden shrink-0">
                      {/* Bo'sh joylarni to'ldirish uchun blur fon */}
                      <img
                        loading="lazy" decoding="async"
                        src={news.image}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-75"
                      />
                      {/* Asl o'lchamdagi rasm */}
                      <img
                        loading="lazy" decoding="async"
                        src={news.image}
                        alt={news.title}
                        className="relative w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Category Badge */}
                      <div
                        className={`absolute top-3 left-3 px-3 py-1.5 rounded-full bg-linear-to-r ${news.gradient} flex items-center gap-2 shadow-lg`}
                      >
                        <span className="text-white">{news.icon}</span>
                        <span className="text-white text-sm font-semibold">
                          {news.category}
                        </span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 flex-1 flex flex-col">
                      {/* Date */}
                      <div className="flex items-center gap-1.5 text-base-content/60 mb-2">
                        <FaCalendar size={12} />
                        <span className="text-xs font-medium">{news.date}</span>
                      </div>

                      {/* Title */}
                      <h3 className="text-lg font-bold line-clamp-2 group-hover:text-primary transition-colors duration-300 mb-2">
                        {truncateTitle(news.title)}
                      </h3>

                      {/* Excerpt */}
                      <p className="text-sm text-base-content/60 line-clamp-3 mb-3 flex-1">
                        {truncateExcerpt(news.excerpt)}
                      </p>

                      {/* Read More Link */}
                      <div className="inline-flex items-center gap-2 text-primary font-semibold text-sm group-hover:gap-3 transition-all duration-300 cursor-pointer">
                        <span>{t("news.readMore")}</span>
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                current_page={currentPage}
                total_pages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16">
            <FaNewspaper className="text-6xl text-base-content/20 mb-4" />
            <p className="text-base-content/70 text-lg">
              {t("news.empty")}
            </p>
          </div>
        )}
      </div>
    </section>
    </>
  );
}

export default NewsList;
