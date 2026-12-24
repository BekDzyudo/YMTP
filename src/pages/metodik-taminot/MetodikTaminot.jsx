import { useContext, useEffect, useRef, useState } from "react";
import {
  FaBook,
  FaBookOpen,
  FaCalendar,
  FaCertificate,
  FaDownload,
  FaFileAlt,
  FaFolderOpen,
  FaTools,
  FaSearchPlus,
  FaTimes,
  FaPlay,
} from "react-icons/fa";
import { GrCertificate, GrFormNextLink } from "react-icons/gr";
import { FcOk } from "react-icons/fc";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { METODIK_FILTER_TYPES } from "./MetodikTaminotDetail";
import { MdReportGmailerrorred } from "react-icons/md";
import Pagination from "../../components/Pagination";
import useGetFetch from "../../hooks/useGetFetch";
import MetodikTaminotHero from "./MetodikTaminotHero";
import { VideoThumb, getVideoThumb } from "./videoUtils";
import SEO from "../../components/SEO";
import { BiCertification } from "react-icons/bi";
import { PiCertificate, PiCertificateBold, PiCertificateDuotone } from "react-icons/pi";
import { TbCertificate } from "react-icons/tb";
import { MdFullscreenExit } from "react-icons/md";
import { useTranslation } from "../../i18n/LanguageContext";

const EDU_BASE = import.meta.env.VITE_BASE_URL_EDU;

// "O'quv me'yoriy hujjatlar" bo'limidagi dastur turi filtrlari (eski edu.profedu.uz/meyorlar'dagi kabi).
// /kasb/ da bunday parametr yo'q, shuning uchun kasb-files'dan fayl nomi (title) bo'yicha
// kasb id'lari olinadi va /kasb/ ro'yxati bilan kesishtiriladi. title aniq moslik bilan filtrlanadi,
// apostroflar API'dagi bilan bir xil bo'lishi shart (‘ va ’).
const PROGRAM_TYPES = [
  {
    id: "dual",
    labelKey: "met.program.dual",
    titles: [
      "Dual ta‘lim dasturlari",
      "Dual ta‘lim o‘quv rejasi",
      "Dual ta‘lim dasturlari (Yashil texnikumlar uchun)",
    ],
  },
  { id: "xalqaro", labelKey: "met.program.international", titles: ["Xalqaro ta’lim dasturlari"] },
  { id: "umumtalim", labelKey: "met.program.general", titles: ["Umumta’lim fan dasturlari"] },
];

const programKasbIdsCache = {};
const getProgramKasbIds = (typeId) => {
  if (!programKasbIdsCache[typeId]) {
    const type = PROGRAM_TYPES.find((p) => p.id === typeId);
    programKasbIdsCache[typeId] = Promise.all(
      type.titles.map((title) =>
        fetch(`${EDU_BASE}/kasb-files/?title=${encodeURIComponent(title)}`).then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.json();
        })
      )
    )
      .then((lists) => new Set(lists.flat().map((f) => f.kasb)))
      .catch((err) => {
        delete programKasbIdsCache[typeId];
        throw err;
      });
  }
  return programKasbIdsCache[typeId];
};

// Yil va bilim sohasi bo'yicha barcha kasblar (100 tadan sahifalab, parallel)
const kasbListCache = {};
const getAllKasb = (year, bilim) => {
  const key = `${year}|${bilim}`;
  if (!kasbListCache[key]) {
    const url = (page) =>
      `${EDU_BASE}/kasb/?page=${page}&page_size=100&year=${year}&bilim_soxasi=${bilim}`;
    const load = (page) =>
      fetch(url(page)).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
    kasbListCache[key] = load(1)
      .then(async (first) => {
        const rest = await Promise.all(
          Array.from({ length: Math.max(0, (first.total_pages || 1) - 1) }, (_, i) => load(i + 2))
        );
        return [first, ...rest].flatMap((p) => p.results || []);
      })
      .catch((err) => {
        delete kasbListCache[key];
        throw err;
      });
  }
  return kasbListCache[key];
};

const PROGRAM_PAGE_SIZE = 18;

function MetodikTaminot() {
  const { t, lang } = useTranslation();
  const navigate = useNavigate();

  // Kartani bosganda detail sahifaga o'tish (ichki havolalar o'z ishini qiladi)
  const cardProps = (id) => {
    const go = () =>
      navigate(`/methodological-support/${METODIK_FILTER_TYPES[activeFilter]}/${id}`);
    return {
      role: "link",
      tabIndex: 0,
      onClick: go,
      onKeyDown: (e) => {
        if (e.key === "Enter") go();
      },
    };
  };
  const stop = (e) => e.stopPropagation();
  const [searchParams] = useSearchParams();

  // Har bir bo'lim (activeFilter) uchun soha/yil/qidiruv filtrlarini sessionStorage'da
  // saqlaymiz. Shu holda sertifikat detaliga kirib "orqaga" qaytilganda tanlangan
  // filtrlar yo'qolmaydi (komponent qayta mount bo'lsa ham).
  const loadFilterState = (filterId) => {
    try {
      const all = JSON.parse(sessionStorage.getItem("metodik_filter_state") || "{}");
      return all[filterId] || { search: "", yearId: "", bilimSoxasiId: "" };
    } catch {
      return { search: "", yearId: "", bilimSoxasiId: "" };
    }
  };
  const saveFilterState = (filterId, state) => {
    try {
      const all = JSON.parse(sessionStorage.getItem("metodik_filter_state") || "{}");
      all[filterId] = state;
      sessionStorage.setItem("metodik_filter_state", JSON.stringify(all));
    } catch {}
  };

  const [activeFilter, setActiveFilter] = useState(() => {
    // Tashqi havoladan (masalan eski edu.profedu.uz redirect) kelgan ?type= ustun turadi
    const fromUrl = parseInt(searchParams.get("type"), 10);
    if (fromUrl >= 1 && fromUrl <= 5) return fromUrl;
    const saved = sessionStorage.getItem("metodik_filter");
    return saved ? parseInt(saved) : 1;
  });
  const [data, setData] = useState(null);
  const [search, setSearch] = useState(() => loadFilterState(activeFilter).search);
  const [yearId, setYearId] = useState(() => loadFilterState(activeFilter).yearId);
  const [bilimSoxasiId, setBilimSoxasiId] = useState(() => loadFilterState(activeFilter).bilimSoxasiId);
  // Faqat 1-bo'lim (O'quv me'yoriy hujjatlar) uchun: "" | "dual" | "xalqaro" | "umumtalim"
  const [programType, setProgramType] = useState("");
  const requestIdRef = useRef(0);
  const [selectedImage, setSelectedImage] = useState(null);
  // Yil filtri bor bo'limlarda (1, 3, 5) standart yil qo'yilganmi.
  // Agar saqlangan yil qiymati bo'lsa, uni avtomatik yil bilan almashtirmaymiz.
  const [yearReady, setYearReady] = useState(() => !!loadFilterState(activeFilter).yearId);
  // console.log(data);
  
  // Format date from YYYY-MM-DD to DD.MM.YYYY
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };


  const filterCards = [
    {
      id: 1,
      icon: FaFileAlt,
      title: t("met.cat.docs"),
    },
    {
      id: 2,
      icon: FaBook,
      title: t("met.cat.literature"),
    },
    {
      id: 3,
      icon: FaFolderOpen,
      title: t("met.cat.materials"),
    },
    {
      id: 4,
      icon: FaTools,
      title: t("met.cat.products"),
    },
      {
      id: 5,
      icon: TbCertificate,
      title: t("met.cat.courses"),
    },
  ];

  // Dinamik URL yaratish
  const bilimSoxasiUrl =
    activeFilter === 1
      ? `${import.meta.env.VITE_BASE_URL_EDU}/bilim-soxasi/?year=${yearId}`
      : activeFilter === 2
        ? `${import.meta.env.VITE_BASE_URL_EDU}/uquv-mat-type/`
        : activeFilter === 3
          ? `${import.meta.env.VITE_BASE_URL_EDU}/talim-soxasi/?year=${yearId}`
          : activeFilter === 4
            ? `${import.meta.env.VITE_BASE_URL_EDU}/qisqa-kurs-tur/`
            : activeFilter === 5
              ? `${import.meta.env.VITE_BASE_URL_EDU}/new-category/?year=${yearId}`
              : ``;

  const { data: bilimSoxasi } = useGetFetch(bilimSoxasiUrl);
  const { data: years, error: yearsError } = useGetFetch(
    `${import.meta.env.VITE_BASE_URL_EDU}/education-years/`,
  );
  // omt
    const { data: yearsOMT, error: yearsOMTError } = useGetFetch(
    `${import.meta.env.VITE_BASE_URL_EDU}/talim-soxa-years/`,
  );
    // certificate
    const { data: yearCertificate, error: yearCertificateError } = useGetFetch(
    `${import.meta.env.VITE_BASE_URL_EDU}/new-year/`,
  );

  // Yil selectida standart holatda joriy yil (2026) tanlangan bo'ladi.
  // Yillar ro'yxati har bir bo'lim uchun alohida, id'lar har xil — yil qiymati bo'yicha topiladi.
  const hasYearFilter = [1, 3, 5].includes(activeFilter);
  const yearList =
    activeFilter === 1 ? years : activeFilter === 3 ? yearsOMT : activeFilter === 5 ? yearCertificate : null;
  const yearListError =
    activeFilter === 1 ? yearsError : activeFilter === 3 ? yearsOMTError : activeFilter === 5 ? yearCertificateError : null;

  useEffect(() => {
    if (yearReady || !hasYearFilter) return;
    if (yearListError) {
      setYearReady(true);
      return;
    }
    if (!Array.isArray(yearList)) return;
    const currentYear = new Date().getFullYear();
    const match =
      yearList.find((y) => Number(y.year) === currentYear) ||
      [...yearList].sort((a, b) => Number(b.year) - Number(a.year))[0];
    if (match) setYearId(String(match.id));
    setYearReady(true);
  }, [yearList, yearListError, hasYearFilter, yearReady]);
  

  // Dastur turi tanlanganda: kasb-files'dagi kasb id'lari ∩ /kasb/ ro'yxati, qidiruv va sahifalash shu yerda
  const fetchProgramData = async (page, requestId) => {
    try {
      const [ids, list] = await Promise.all([
        getProgramKasbIds(programType),
        getAllKasb(yearId, bilimSoxasiId),
      ]);
      const q = search.trim().toLowerCase();
      const items = list.filter(
        (k) =>
          ids.has(k.id) &&
          (!q ||
            `${k._id} ${k.name} ${k.definition || ""}`.toLowerCase().includes(q))
      );
      const total_pages = Math.max(1, Math.ceil(items.length / PROGRAM_PAGE_SIZE));
      const current_page = Math.min(Math.max(1, page), total_pages);
      if (requestId !== requestIdRef.current) return;
      setData({
        page_size: PROGRAM_PAGE_SIZE,
        current_page,
        total_pages,
        total: items.length,
        results: items.slice(
          (current_page - 1) * PROGRAM_PAGE_SIZE,
          current_page * PROGRAM_PAGE_SIZE
        ),
      });
    } catch (err) {
      console.error(err);
      if (requestId === requestIdRef.current) setData({ total: 0, results: [] });
    }
  };

  const fetchData = async (page = 1) => {
    const requestId = ++requestIdRef.current;
    if (activeFilter === 1 && programType) {
      return fetchProgramData(page, requestId);
    }
    let url = "";
    if (activeFilter === 1) {
      url = `${import.meta.env.VITE_BASE_URL_EDU}/kasb/?page=${page}&search=${search}&year=${yearId}&bilim_soxasi=${bilimSoxasiId}`;
    } else if (activeFilter === 2) {
      url = `${import.meta.env.VITE_BASE_URL_EDU}/uquv-qullanma/?page=${page}&search=${search}&u_type=${bilimSoxasiId}`;
    } else if (activeFilter === 3) {
      url = `${import.meta.env.VITE_BASE_URL_EDU}/uquv-material/?page=${page}&search=${search}&year=${yearId}&soxa=${bilimSoxasiId}`;
    } else if (activeFilter === 4) {
      url = `${import.meta.env.VITE_BASE_URL_EDU}/qisqa-kurs/?page=${page}&search=${search}&kurs_tur_id=${bilimSoxasiId}`;
    } else if (activeFilter === 5) {
      url = `${import.meta.env.VITE_BASE_URL_EDU}/new-item/?page=${page}&search=${search}&year=${yearId}&category=${bilimSoxasiId}`;
    }
    console.log(`/new-item/?page=${page}&search=${search}&year=${yearId}&category=${bilimSoxasiId}`);
    
    const res = await fetch(url);
    const json = await res.json();
    if (requestId !== requestIdRef.current) return;
    setData(json);
  };


  useEffect(() => {
    // Standart yil qo'yilmaguncha so'rov yubormaymiz (ortiqcha so'rov va "sakrash" bo'lmasligi uchun)
    if (hasYearFilter && !yearReady) return;
    fetchData(1);
  }, [search, activeFilter, yearId, bilimSoxasiId, lang, yearReady, programType]);

  useEffect(() => {
    sessionStorage.setItem("metodik_filter", activeFilter.toString());
  }, [activeFilter]);

  // Joriy bo'lim uchun tanlangan filtrlarni saqlab boramiz
  useEffect(() => {
    saveFilterState(activeFilter, { search, yearId, bilimSoxasiId });
  }, [activeFilter, search, yearId, bilimSoxasiId]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (selectedImage) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedImage]);

  const handleFilterChange = (filterId) => {
    setActiveFilter(filterId);
    setProgramType("");
    const restored = loadFilterState(filterId);
    setSearch(restored.search);
    setYearId(restored.yearId);
    setBilimSoxasiId(restored.bilimSoxasiId);
    setYearReady(!!restored.yearId);
  };

  // Item ID ning birinchi belgisiga qarab ta'lim turini aniqlash
  const getEducationLevel = (itemId) => {
    const firstChar = String(itemId).charAt(0);
    switch (firstChar) {
      case "3":
        return {
          text: t("level.primary"),
          color: "from-emerald-400 to-teal-500",
        };
      case "4":
        return {
          text: t("level.secondary"),
          color: "from-purple-600 to-fuchsia-700",
        };
      case "5":
        return {
          text: t("level.secondarySpecial"),
          color: "from-blue-400 to-indigo-500",
        };
      default:
        return { text: t("level.vocational"), color: "from-gray-400 to-gray-500" };
    }
  };

  return (
    <>
      <SEO 
        title={t("nav.methodicalSupport")}
        description={t("met.seoDesc")}
        keywords="metodik ta'minot, o'quv rejalar, o'quv dasturlari, ishchi dastur, kalendar reja, metodik ko'rsatma, darslik"
      />
      
      {/* Image Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 animate-fadeIn backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <style>{`
            @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes scaleIn {
              from { transform: scale(0.9); opacity: 0; }
              to { transform: scale(1); opacity: 1; }
            }
            .animate-fadeIn {
              animation: fadeIn 0.3s ease-out;
            }
            .animate-scaleIn {
              animation: scaleIn 0.3s ease-out;
            }
          `}</style>
          <div className="relative max-w-5xl w-full max-h-[90vh] animate-scaleIn">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors cursor-pointer"
            >
              <FaTimes className="text-3xl" />
            </button>
            <img
              loading="lazy" decoding="async"
              src={selectedImage}
              alt={t("met.bigImage")}
              className="w-full h-full object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
      
      <MetodikTaminotHero />
      <section className="relative flex flex-col items-center -mt-10 z-20 mb-25 sm:mb-40">
        <div className="w-full mx-5 xl:max-w-7xl 2xl:max-w-10/12 grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-5 xl:gap-7 px-2 sm:px-4 shadow-xl rounded-2xl bg-base-100 py-2 sm:py-4 lg:py-10">
          {filterCards.map((card) => {
            const isActive = card.id === activeFilter;
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className={
                  `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-4 transition-all duration-200 ` +
                  (isActive
                    ? "bg-info text-white shadow-lg border-info"
                    : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
                }
                style={{ top: 0 }}
                onClick={() => handleFilterChange(card.id)}
              >
                <Icon
                  className={
                    `md:w-14 md:h-12 sm:w-12 sm:h-10 w-10 h-8 rounded-full md:p-3 p-2 border flex items-center justify-center ` +
                    (isActive
                      ? "bg-info text-white border-white"
                      : "text-info border-info bg-white")
                  }
                />
                <div className="w-full text-sm sm:text-sm md:text-[16px] font-bold text-center">
                  {card.title}
                </div>
              </div>
            );
          })}
        </div>
        <div className="w-full flex lg:flex-row flex-col items-start justify-between gap-10 mt-7 px-2 xl:max-w-7xl 2xl:max-w-10/12">
          {/* Left Sidebar - Desktop only (XL+) for Sohalar */}
          <aside className="hidden xl:block xl:w-80 shrink-0">
            <div className="bg-base-100 rounded-2xl border border-base-300 p-4 sticky top-24">
              <h3 className="text-lg font-bold mb-4 text-[#194882]">
                {activeFilter === 1 ? t("met.filter.knowledge") : 
                 activeFilter === 2 ? t("met.filter.modules") : 
                 activeFilter === 3 ? t("met.filter.education") : 
                 activeFilter === 4 ? t("met.filter.areas") : ""}
              </h3>
              <div className="space-y-2 max-h-[700px] overflow-y-auto">
                <button
                  onClick={() => setBilimSoxasiId("")}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all cursor-pointer ${
                    bilimSoxasiId === "" 
                      ? "bg-gradient-to-br from-[#194882] to-info text-white font-semibold" 
                      : "hover:bg-base-200"
                  }`}
                >
                  {t("common.all")}
                </button>
                {bilimSoxasi?.map((bilim) => (
                  <button
                    key={bilim.id}
                    onClick={() => setBilimSoxasiId(bilim.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-base transition-all cursor-pointer ${
                      bilimSoxasiId === bilim.id 
                        ? "bg-gradient-to-br from-[#194882] to-info text-white font-semibold" 
                        : "hover:bg-base-200"
                    }`}
                  >
                    {bilim.name}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="flex-1 w-full space-y-4">
            {/* Top Section - Count and Filters */}
            <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
              {/* Count Badge */}
              <div className="flex items-center gap-5">
                <style>{`
                  .ok-glow {
                    position: relative;
                    z-index: 1;
                    animation: ok-glow-anim 1.8s infinite cubic-bezier(.68,-0.55,.27,1.55);
                  }
                  .ok-glow::before {
                    content: '';
                    position: absolute;
                    left: 50%;
                    top: 50%;
                    width: 200%;
                    height: 200%;
                    transform: translate(-50%, -50%) scale(0.7);
                    border-radius: 50%;
                    background: radial-gradient(rgba(34,197,94,0.18), transparent 70%);
                    opacity: 0;
                    pointer-events: none;
                    z-index: 0;
                    animation: ok-glow-wave 1.8s infinite cubic-bezier(.68,-0.55,.27,1.55);
                  }
                  @keyframes ok-glow-anim {
                    0%, 100% {
                      transform: scale(1);
                    }
                    50% {
                      transform: scale(1.13);
                    }
                  }
                  @keyframes ok-glow-wave {
                    0% {
                      opacity: 0.5;
                      transform: translate(-50%, -50%) scale(0.7);
                    }
                    70% {
                      opacity: 0.15;
                      transform: translate(-50%, -50%) scale(1.25);
                    }
                    100% {
                      opacity: 0;
                      transform: translate(-50%, -50%) scale(1.4);
                    }
                  }
                `}</style>
                <span className="font-semibold text-gray-700 bg-blue-100 sm:px-6 px-4 py-2 rounded-full sm:uppercase flex items-center gap-2 text-xs sm:text-[16px]">
                  <FcOk className="sm:text-xl text-lg ok-glow" />{" "}
                  {data?.total > 0
                    ? `${data?.total} ta hujjat topildi`
                    : "fanlar topilmadi"}
                </span>
              </div>

              {/* Filters Section */}
              <div className="flex gap-5 sm:flex-row flex-col items-center w-full xl:w-auto">
                <div className="flex flex-row items-stretch gap-2 sm:gap-4 w-full min-w-0 xl:w-auto">
                  {/* Year Filter - Horizontal Buttons (XL+) */}
                  {(activeFilter === 1 || activeFilter === 3 || activeFilter === 5) && (
                    <div className="relative h-8 md:h-12 w-27 sm:w-28 xl:min-w-36 xl:w-36 shrink-0 min-w-0">
                      <select
                        className="select select-bordered w-full h-full min-h-0 rounded-full border-base-300 bg-base-100 text-sm md:text-[16px] px-3 py-0 leading-normal shadow-sm focus:outline-none focus:border-blue-400"
                        value={yearId === "" ? "" : String(yearId)}
                        onChange={(e) => setYearId(e.target.value)}
                      >
                        <option value="">{t("common.all")}</option>
                        {(activeFilter === 1 ? years : activeFilter === 3 ? yearsOMT : yearCertificate)?.map((year) => (
                          <option key={year.id} value={String(year.id)}>
                            {year.year}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Soha Filter - Mobile Select (< XL) */}
                  <div className="xl:hidden relative h-8 md:h-12 flex-1 min-w-0 sm:min-w-44">
                    <select
                      className="select select-bordered w-full h-full min-h-0 rounded-full border-base-300 bg-base-100 text-sm md:text-[16px] px-3 py-0 leading-normal shadow-sm focus:outline-none focus:border-blue-400"
                      value={bilimSoxasiId}
                      onChange={(e) => setBilimSoxasiId(e.target.value)}
                    >
                      <option value="">
                        {activeFilter === 1 ? t("met.filter.allKnowledge") : 
                         activeFilter === 2 ? t("met.filter.allModules") : 
                         activeFilter === 3 ? t("met.filter.allEducation") : 
                         activeFilter === 4 ? t("met.filter.allAreas") : ""}
                      </option>
                      {bilimSoxasi?.map((bilim) => (
                        <option key={bilim.id} value={bilim.id}>
                          {bilim.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Search Input */}
                <div className="relative w-full min-w-0 flex-1 sm:max-w-4/5 lg:w-96 lg:flex-none h-8 md:h-12 self-stretch">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    type="text"
                    placeholder={t("res.search")}
                    className="w-full h-full min-h-0 rounded-full border border-gray-200 py-0 pl-4 pr-10 focus:outline-none focus:border-blue-400 transition text-sm sm:text-[16px] bg-white shadow-sm"
                  />
                  <svg
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-2-2" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Dastur turi filtri - faqat O'quv me'yoriy hujjatlar uchun */}
            {activeFilter === 1 && (
              <div className="flex flex-wrap gap-3 sm:gap-4 pt-3 sm:pt-5">
                {[{ id: "", labelKey: "met.program.all" }, ...PROGRAM_TYPES].map((p) => (
                  <button
                    key={p.id || "all"}
                    type="button"
                    onClick={() => setProgramType(p.id)}
                    aria-pressed={programType === p.id}
                    className={`px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm md:text-[15px] font-semibold border transition-all cursor-pointer ${
                      programType === p.id
                        ? "bg-gradient-to-br from-[#194882] to-info text-white border-transparent shadow-md"
                        : "bg-base-100 text-gray-700 border-base-300 hover:border-info hover:text-info"
                    }`}
                  >
                    {t(p.labelKey)}
                  </button>
                ))}
              </div>
            )}

            {/* Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-2 gap-5 sm:gap-8 mt-7">
          {data?.results?.length > 0 ? (
            data.results.map((item) => {
              if (activeFilter === 1) {
                return (
                  <Link
                    to={`${item.id}`}
                    key={item.id}
                    className="bg-slate-100 rounded-2xl shadow-md group border-2 border-gray-100 flex gap-2 h-48 sm:h-56 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                  >
                    <div className="p-3 sm:p-5 flex flex-col justify-between flex-1 w-2/3 gap-3">
                      <div>
                        <div className="text-sm sm:text-lg font-bold mb-2 text-gray-800 group-hover:text-blue-600 line-clamp-2">
                          {item._id + "-" + item.name}
                        </div>
                        <div className="text-gray-600 text-xs sm:text-sm mb-2 line-clamp-2">
                          {item.definition}
                        </div>
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r ${getEducationLevel(item._id).color} shadow-md mb-1 sm:mb-3`}
                        >
                          <svg
                            className="w-4 h-4 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
                          </svg>
                          <span className="text-white text-xs font-semibold">
                            {getEducationLevel(item._id).text}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-auto">
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          {/* Eye icon for views */}
                          <svg
                            width="18"
                            height="18"
                            fill="currentColor"
                            className="inline-block"
                            viewBox="0 0 20 20"
                          >
                            <path d="M10 4.5c-5 0-8 5-8 5s3 5 8 5 8-5 8-5-3-5-8-5Zm0 8.33A3.33 3.33 0 1 1 13.33 9.5 3.33 3.33 0 0 1 10 12.83Zm0-5.33A2 2 0 1 0 12 9.5 2 2 0 0 0 10 7.5Z" />
                          </svg>
                          {item.view} {t("common.views")}
                        </span>
                        <div className="text-blue-600 font-bold text-xs sm:text-sm flex items-center gap-1 uppercase group">
                          {t("common.more")}
                          <span className="inline-block transition-transform duration-300 group-hover:translate-x-2">
                            <GrFormNextLink className="text-lg font-bold" />
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="overflow-hidden w-1/3 h-full rounded-r-2xl">
                      <img
                        loading="lazy" decoding="async"
                        src={item.img}
                        alt={`Card image for ${item.name}`}
                        className="w-full h-full object-cover rounded-r-2xl"
                      />
                    </div>
                  </Link>
                );
              } else if (activeFilter === 2) {
                return (
                  <div
                    key={item.id}
                    {...cardProps(item.id)}
                    className="cursor-pointer bg-slate-100 rounded-2xl shadow-md group border-2 border-gray-100 flex gap-2 h-48 sm:h-56 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                  >
                    <div className="p-3 sm:p-5 flex flex-col justify-between flex-1 w-2/3 gap-3">
                      <div>
                        <div className="text-sm sm:text-lg font-bold mb-2 text-gray-800 group-hover:text-blue-600 line-clamp-3">
                          {item.name}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-auto">
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <FaCalendar className="text-sm" />
                          {formatDate(item.date)}
                        </span>
                        <Link
                          to={item.prof_stand}
                          target="_blank"
                          onClick={stop}
                          className="text-blue-600 font-bold text-xs sm:text-sm flex items-center gap-1 group"
                        >
                          <span className="inline-block">
                            <FaDownload className="text-md font-bold" />
                          </span>
                          {t("common.download")}
                        </Link>
                      </div>
                    </div>
                    <div className="overflow-hidden w-1/3 h-full rounded-r-2xl">
                      <img
                        loading="lazy" decoding="async"
                        src={item.img}
                        alt={`Card image for ${item.name}`}
                        className="w-full h-full object-cover rounded-r-2xl"
                      />
                    </div>
                  </div>
                );
              } else if (activeFilter === 3) {
                return (
                  <div
                    key={item.id}
                    {...cardProps(item.id)}
                    className="cursor-pointer bg-slate-100 rounded-2xl shadow-md group border-2 border-gray-100 flex gap-2 h-48 sm:h-56 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                  >
                    <div className="p-3 sm:p-5 flex flex-col justify-between flex-1 w-2/3 gap-3">
                      <div>
                        <div className="text-sm sm:text-lg font-bold mb-2 text-gray-800 group-hover:text-blue-600 line-clamp-2">
                          {item.name}
                        </div>
                        <div className="mb-2">
                          <div className="text-xs sm:text-sm text-gray-700 font-medium">
                            <span className="font-semibold">{t("met.author")}</span>{" "}
                            <p className="italic line-clamp-1">
                              {item.guv_muall || t("met.unknown")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mb-2">
                          {item.guv_img && (
                            <Link
                              to={item.guv_img}
                              target="_blank"
                          onClick={stop}
                              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-gray-400 to-gray-500 hover:from-blue-400 hover:to-indigo-500 shadow-md`}
                            >
                              <span className="text-white text-xs font-semibold flex items-center gap-1">
                                {t("met.certificate")}
                                <span className="inline-block">
                                  <GrFormNextLink className="text-lg font-bold" />
                                </span>
                              </span>
                            </Link>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-auto">
                         <span className="text-xs text-gray-400 flex items-center gap-1">
                          <FaCalendar className="text-sm" />
                          {formatDate(item.date)}
                        </span>
                        <Link
                          to={item.prof_stand}
                          target="_blank"
                          onClick={stop}
                          className="text-blue-600 font-bold text-xs sm:text-sm flex items-center gap-1 group"
                        >
                          <span className="inline-block">
                            <FaDownload className="text-md font-bold" />
                          </span>
                          {t("common.download")}
                        </Link>
                      </div>
                    </div>
                    <div className="overflow-hidden w-1/3 h-full rounded-r-2xl">
                      <img
                        loading="lazy" decoding="async"
                        src={item.img}
                        alt={`Card image for ${item.name}`}
                        className="w-full h-full object-cover rounded-r-2xl"
                      />
                    </div>
                  </div>
                );
              } else if (activeFilter === 4) {
                const thumb = item.video ? getVideoThumb(item.video) || item.img : item.img;
                return (
                  <div
                    key={item.id}
                    {...cardProps(item.id)}
                    className="cursor-pointer bg-slate-100 rounded-2xl shadow-md group border-2 border-gray-100 flex gap-2 h-48 sm:h-56 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                  >
                    <div className="p-3 sm:p-5 flex flex-col justify-between flex-1 w-2/3 gap-3">
                      <div>
                        <div className="text-sm sm:text-lg font-bold mb-2 text-gray-800 group-hover:text-blue-600 line-clamp-3">
                          {item.name}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-auto">
                         <span className="text-xs text-gray-400 flex items-center gap-1">
                          <FaCalendar className="text-sm" />
                          {formatDate(item.date)}
                        </span>
                        {item.video ? (
                          <Link
                            to={item.video}
                            target="_blank"
                          onClick={stop}
                            rel="noopener noreferrer"
                            className="text-blue-600 font-bold text-xs sm:text-sm flex items-center gap-1 group"
                          >
                            <span className="inline-block">
                              <FaPlay className="text-md font-bold" />
                            </span>
                            {t("met.watchVideo")}
                          </Link>
                        ) : (
                          item.pdf && (
                            <Link
                              to={item.pdf}
                              target="_blank"
                          onClick={stop}
                              className="text-blue-600 font-bold text-xs sm:text-sm flex items-center gap-1 group"
                            >
                              <span className="inline-block">
                                <FaDownload className="text-md font-bold" />
                              </span>
                              {t("common.download")}
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                    <div className="overflow-hidden w-1/3 h-full rounded-r-2xl">
                      {item.video ? (
                        <VideoThumb
                          src={thumb}
                          alt={item.name}
                          label={t("met.video")}
                          className="rounded-r-2xl"
                        />
                      ) : (
                        thumb && (
                          <img
                            loading="lazy" decoding="async"
                            src={thumb}
                            alt={`Card image for ${item.name}`}
                            className="w-full h-full object-cover rounded-r-2xl"
                          />
                        )
                      )}
                    </div>
                  </div>
                );
              }
              else if (activeFilter === 5) {
                return (
                  <div
                    key={item.id}
                    {...cardProps(item.id)}
                    className="cursor-pointer bg-slate-100 group rounded-2xl shadow-md group border-2 border-gray-100 flex gap-2 h-48 sm:h-56 overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-2"
                  >
                    <div className="p-3 sm:p-5 flex flex-col justify-between flex-1 min-w-0 gap-3">
                      <div>
                        <div className="text-sm sm:text-lg font-bold mb-2 text-gray-800 group-hover:text-blue-600 line-clamp-3">
                          {item.name}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mt-auto">
                         <span className="text-xs text-gray-400 flex items-center gap-1">
                          <FaCalendar className="text-sm" />
                          {formatDate(item.date)}
                        </span>
                       <Link
                          to={item.files?.[0]?.file}
                          target="_blank"
                          onClick={stop}
                          className="text-blue-600 font-bold text-xs sm:text-sm flex items-center gap-1 whitespace-nowrap group"
                        >
                          <span className="inline-block">
                            <FaDownload className="text-md font-bold" />
                          </span>
                          {t("common.download")}
                        </Link>
                      </div>
                    </div>
                    <div className="shrink-0 w-1/2 h-full p-1 sm:p-2 flex items-center justify-center cursor-pointer" onClick={(e) => { e.stopPropagation(); setSelectedImage(item.img); }}>
                      <div className="relative rounded-lg shadow-sm">
                        <img
                          loading="lazy" decoding="async"
                          src={item.img}
                          alt={`Card image for ${item.name}`}
                          className="block max-w-full max-h-44 sm:max-h-50 rounded-lg"
                        />
                        <div className="absolute inset-0 group-hover:bg-black group-hover:opacity-20 transition-all duration-300 flex items-center justify-center rounded-lg pointer-events-none">
                          <MdFullscreenExit className="text-white cursor-pointer text-3xl md:text-5xl opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-75 group-hover:scale-100" />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }
            })
          ) : (
            <div className="text-info text-sm sm:text-2xl font-bold text-center w-full opacity-90 flex justify-center items-center col-span-full py-20">
              <div className="flex items-center gap-3">
                <MdReportGmailerrorred className="text-2xl sm:text-5xl" />
                <p>{t("res.nothingFound")}</p>
              </div>
            </div>
          )}
            </div>

            {/* Pagination */}
            {data?.total > 0 && (
              <Pagination
                current_page={data?.current_page}
                total_pages={data?.total_pages}
                onPageChange={fetchData}
              />
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export default MetodikTaminot;
