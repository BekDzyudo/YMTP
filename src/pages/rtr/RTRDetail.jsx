import React, { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import useGetFetch from "../../hooks/useGetFetch";
import DOMPurify from "dompurify";
import { Viewer, Worker } from "@react-pdf-viewer/core";
import "@react-pdf-viewer/core/lib/styles/index.css";
import "@react-pdf-viewer/default-layout/lib/styles/index.css";
import { GrFormNextLink } from "react-icons/gr";
import { FaArrowRight, FaBook, FaExpand, FaTimes } from "react-icons/fa";
import { FaVideo } from "react-icons/fa";
import { FaImage } from "react-icons/fa6";
import { FaSlidersH } from "react-icons/fa";
import { LuFileSliders } from "react-icons/lu";
import { RiNewsLine } from "react-icons/ri";
import { GlobalWorkerOptions } from "pdfjs-dist";
import { defaultLayoutPlugin } from "@react-pdf-viewer/default-layout";
import { RiShareForwardFill } from "react-icons/ri";
import { useHero } from "../../context/HeroContext";
import { useGlobalContext } from "../../hooks/useGlobalContext";
import SEO from "../../components/SEO";
import { useTranslation } from "../../i18n/LanguageContext";

function RTRDetail() {
  const { t, tx } = useTranslation();
  const [themeNumber, setThemeNumber] = React.useState(0);
  const [isImageFullscreen, setIsImageFullscreen] = React.useState(false);
  const [isPdfFullscreen, setIsPdfFullscreen] = React.useState(false);
  
  // Handle ESC key to close fullscreen
  React.useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsImageFullscreen(false);
        setIsPdfFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);
  
  // Clear localStorage and reset activeCard on unmount
  React.useEffect(() => {
    return () => {
      localStorage.removeItem("rtr_active_card");
      // Optionally reset state if component is remounted
      // setActiveCard(1);
    };
  }, []);
  const [activeCard, setActiveCard] = React.useState(() => {
    const saved = localStorage.getItem("rtr_active_card");
    return saved ? Number(saved) : 1;
  });

  React.useEffect(() => {
    localStorage.setItem("rtr_active_card", activeCard);
  }, [activeCard]);
  const { rtrId } = useParams("rtrId");

  const { data } = useGetFetch(
    `${import.meta.env.VITE_BASE_URL_RTR}/v1/rtr_base_app/subject-list/${rtrId}/`,
  );

  // Mundarija ro'yxati faqat id/title beradi - har bir mavzuning
  // haqiqiy kontenti (content, media, show_material va h.k.) alohida
  // theme-detail so'rovidan keladi
  const currentThemeId = data?.themes?.[themeNumber]?.id;
  const { data: themeDetail, isPending: themeDetailPending } = useGetFetch(
    currentThemeId
      ? `${import.meta.env.VITE_BASE_URL_RTR}/v1/rtr_base_app/theme-detail/${currentThemeId}/`
      : null,
  );

  // Joriy mavzuda haqiqatda mavjud bo'lgan bo'limlar (kartochkalar) ro'yxati
  const getAvailableCards = (theme) => {
    if (!theme) return [];
    const cards = [];
    if (theme.content) cards.push(1);
    if (theme.media) cards.push(2);
    if (theme.show_material?.length > 0) cards.push(3);
    if (theme.presentation) cards.push(4);
    if (theme.practical_assignment) cards.push(5);
    if (theme.educational_technologies) cards.push(6);
    return cards;
  };

  // Mavzu almashganda activeCard shu mavzuda mavjud bo'limga moslashadi
  React.useEffect(() => {
    if (!themeDetail) return;
    const available = getAvailableCards(themeDetail);
    if (available.length > 0 && !available.includes(activeCard)) {
      setActiveCard(available[0]);
    }
  }, [themeDetail]);

  const processContent = (htmlContent) => {
    if (!htmlContent) return "";
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, "text/html");
    doc.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src");
      if (src && !src.startsWith("http")) {
        img.setAttribute("src", "https://rtr.profedu.uz" + src);
      }
    });
    return doc.body.innerHTML;
  };

  const newPlugin = defaultLayoutPlugin();
  GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.js',
  import.meta.url
).toString();

 const heroRef = useRef(null);
    
      useEffect(() => {
      const onScroll = () => {
        if (!heroRef.current) return;
    
        const heroHeight = heroRef.current.offsetHeight;
        const headerHeight = 80; // Header balandligi
        setOnHero(window.scrollY < (heroHeight - headerHeight));
      };
    
      onScroll();
      window.addEventListener("scroll", onScroll);
      return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const { theme } = useGlobalContext();
    const { setOnHero } = useHero();

  return (
    <>
      {data && (
        <SEO 
          title={data.title || "RTR Material"}
          description={t("rtr.detailSeoDesc", { title: data.title })}
          keywords={`rtr, ${data.title}, video darslik, o'quv materiali, kasbiy ta'lim`}
        />
      )}
      
      {/* IT-themed header with overlayed fan nomi */}
      <div  ref={heroRef} className="relative w-full h-[50vh] flex items-center px-25 mb-5 rounded-2xl overflow-hidden shadow-lg">
        <img
          loading="lazy" decoding="async"
          src="/opt/rtr_bg5.webp"
          alt="IT fan header"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 w-full h-full"
          style={{ background: "rgba(0,0,0,0.7)" }}
        />
        <h1 className="relative z-10 text-white/90 mt-15 text-4xl md:text-5xl font-bold text-start w-1/2 leading-16 drop-shadow-lg px-4 font-serif">
          {(data?.themes?.length > 0 && data?.title) ||
            t("rtr.nothingFoundExcl")}
        </h1>
      </div>
      {data?.themes?.length > 0 && (
        <section className="relative min-h-[50vh] px-3.5 sm:px-5 mx-auto w-full xl:w-full 2xl:w-10/12 mb-25 sm:mb-35">
          <div className="flex items-center justify-between mb-8">
            <div className="breadcrumbs text-sm md:text-[16px] hidden md:block">
              <ul>
                <li>
                  <Link to="/">{t("common.home")}</Link>
                </li>
                <li>
                  <Link to="/digital-educational-resources">
                    {t("nav.digitalResources")}{" "}
                  </Link>
                </li>
              </ul>
            </div>
            {data?.author?.file && (
              <Link
                to={data?.author?.file}
                target="_blank"
                className="link text-blue-600 font-semibold flex items-center gap-1 group"
              >
                Muallif guvohnomasi{" "}
                <GrFormNextLink className="text-xl transform transition-transform duration-300 group-hover:translate-x-1" />{" "}
              </Link>
            )}
          </div>
          {/* Filter */}
          <div className="w-full grid sm:grid-cols-2 lg:grid-cols-6 gap-1 sm:gap-2 xl:gap-4 px-2 sm:px-4 shadow-xl rounded-2xl bg-blue-900 py-1 sm:py-3 lg:py-5">
            {/* Card 1 */}
            {
               themeDetail?.content &&
                <div
              className={
                `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-3 transition-all duration-200 group ` +
                (activeCard === 1
                  ? "bg-info text-white shadow-lg border-info"
                  : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
              }
              style={{ top: 0 }}
              onClick={() => setActiveCard(1)}
            >
              <span
                className={
                  `md:w-12 md:h-10 rounded-full md:p-2 p-1 border flex items-center justify-center transition-all duration-500 ` +
                  (activeCard === 1
                    ? "text-white border-white"
                    : "text-info border-info bg-white") +
                  " group-hover:bg-info group-hover:text-white"
                }
              >
                {/* Card 1 icon */}
                <FaBook className="transition-transform duration-500 group-hover:scale-110" />
              </span>
              <div className="w-full text-sm sm:text-xs md:text-sm font-bold text-center">
                {t("rtr.lecture")}
              </div>
            </div> 
            }
            {/* Card 2 */}
            {
              themeDetail?.media && <div
              className={
                `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-4 transition-all duration-200 group ` +
                (activeCard === 2
                  ? "bg-info text-white shadow-lg border-info"
                  : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
              }
              style={{ top: 0 }}
              onClick={() => setActiveCard(2)}
            >
              <span
                className={
                  `md:w-12 md:h-10 rounded-full md:p-2 p-1 border flex items-center justify-center transition-all duration-500 ` +
                  (activeCard === 2
                    ? "text-white border-white"
                    : "text-info border-info bg-white") +
                  " group-hover:bg-info group-hover:text-white"
                }
              >
                {/* Card 2 icon */}
                <FaVideo className="transition-transform duration-500 group-hover:scale-110" />
              </span>
              <div className="w-full text-sm sm:text-xs md:text-sm font-bold text-center">
                {t("res.media")}
              </div>
            </div>
            }
            
            {/* Card 3 */}
            {
              themeDetail?.show_material?.length>0 && 
              <div
              className={
                `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-4 transition-all duration-200 group ` +
                (activeCard === 3
                  ? "bg-info text-white shadow-lg border-info"
                  : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
              }
              style={{ top: 0 }}
              onClick={() => setActiveCard(3)}
            >
              <span
                className={
                  `md:w-12 md:h-10 rounded-full md:p-2 p-1 border flex items-center justify-center transition-all duration-500 ` +
                  (activeCard === 3
                    ? "text-white border-white"
                    : "text-info border-info bg-white") +
                  " group-hover:bg-info group-hover:text-white"
                }
              >
                {/* Card 3 icon */}
                <FaImage className="transition-transform duration-500 group-hover:scale-110" />
              </span>
              <div className="w-full text-sm sm:text-xs md:text-sm font-bold text-center">
                {t("rtr.visual")}
              </div>
            </div>
            }
            
            {/* Card 4 */}
            {
              themeDetail?.presentation && <div
              className={
                `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-4 transition-all duration-200 group ` +
                (activeCard === 4
                  ? "bg-info text-white shadow-lg border-info"
                  : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
              }
              style={{ top: 0 }}
              onClick={() => setActiveCard(4)}
            >
              <span
                className={
                  `md:w-12 md:h-10 rounded-full md:p-2 p-1 border flex items-center justify-center transition-all duration-500 ` +
                  (activeCard === 4
                    ? "text-white border-white"
                    : "text-info border-info bg-white") +
                  " group-hover:bg-info group-hover:text-white"
                }
              >
                {/* Card 4 icon */}
                <RiNewsLine className="transition-transform duration-500 group-hover:scale-110" />
              </span>
              <div className="w-full text-sm sm:text-xs md:text-sm font-bold text-center flex items-center justify-center gap-1">
                {t("rtr.presentations")}
              </div>
            </div>
            }
            
            {/* Card 5 */}
            {
              themeDetail?.practical_assignment && 
               <div
              className={
                `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-4 transition-all duration-200 group ` +
                (activeCard === 5
                  ? "bg-info text-white shadow-lg border-info"
                  : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
              }
              style={{ top: 0 }}
              onClick={() => setActiveCard(5)}
            >
              <span
                className={
                  `md:w-12 md:h-10 rounded-full md:p-2 p-1 border flex items-center justify-center transition-all duration-500 ` +
                  (activeCard === 5
                    ? "text-white border-white"
                    : "text-info border-info bg-white") +
                  " group-hover:bg-info group-hover:text-white"
                }
              >
                {/* Card 5 icon */}
                <LuFileSliders className="transition-transform duration-500 group-hover:scale-110" />
              </span>
              <div className="w-full text-sm sm:text-xs md:text-sm font-bold text-center">
                {t("rtr.assignments")}
              </div>
            </div>
            }
           
            {/* Card 6 */}
            {
              themeDetail?.educational_technologies && 
              <div
              className={
                `cursor-pointer rounded-full flex gap-2 items-center py-1 sm:py-2 px-2 sm:px-4 transition-all duration-200 group ` +
                (activeCard === 6
                  ? "bg-info text-white shadow-lg border-info"
                  : "bg-slate-100 text-gray-800 shadow-sm border border-slate-50 hover:border-gray-200")
              }
              style={{ top: 0 }}
              onClick={() => setActiveCard(6)}
            >
              <span
                className={
                  `md:w-12 md:h-10 rounded-full md:p-2 p-1 border flex items-center justify-center transition-all duration-500 ` +
                  (activeCard === 6
                    ? "text-white border-white"
                    : "text-info border-info bg-white") +
                  " group-hover:bg-info group-hover:text-white"
                }
              >
                {/* Card 6 icon */}
                <FaSlidersH className="transition-transform duration-500 group-hover:scale-110" />
              </span>
              <div className="w-full text-sm sm:text-xs md:text-sm font-bold text-center flex items-center gap-1">
                {t("rtr.technologies")}
              </div>
            </div>
            }
            
          </div>
          <div className="flex flex-col md:flex-row gap-8 mt-10">
            {/* Sidebar: Mundarija */}
            <aside className="w-full h-min md:w-1/4 lg:w-1/5 flex flex-col gap-4 bg-white rounded-xl shadow-lg p-4 border border-blue-100">
              <div className="text-lg font-bold mb-3 text-blue-700 uppercase text-center">
                {t("rtr.contents")}
              </div>
              {data?.themes?.map((topic, idx) => (
                <button
                  onClick={() => setThemeNumber(idx)}
                  key={topic.id || idx}
                  className={`cursor-pointer flex items-center justify-between px-4 py-2 rounded-lg border  ${
                    themeNumber == idx
                      ? "bg-blue-600 border-blue-600 text-white shadow-sm font-semibold text-sm group"
                      : "bg-blue-50 border-blue-300 text-blue-700 shadow-sm hover:bg-blue-100 transition-all duration-200 font-semibold text-sm group"
                  }`}
                >
                  <span>{idx + 1}-mavzu</span>
                  <span className={`text-xl transition-transform duration-300 ${themeNumber == idx ? '' : 'group-hover:translate-x-2'}`}>&#8594;</span>
                </button>
              ))}
            </aside>
            {/* contents */}
            <div className="flex-1">
              <div className="bg-white rounded-xl shadow-lg pb-6">
                <div className="text-xl font-bold text-gray-800 font-serif text-center mb-5 rounded-t-xl py-6 px-6 bg-blue-100">
                  {data?.themes[themeNumber]?.title || t("rtr.noTopic")}
                </div>
                {/* Main text content */}
                <div className="px-6">
                  {themeDetailPending && (
                    <div className="text-center text-gray-500 py-16 font-medium">
                      {t("common.loading")}
                    </div>
                  )}
                  {!themeDetailPending &&
                    getAvailableCards(themeDetail).length === 0 && (
                      <div className="text-center text-gray-500 py-16 font-medium">
                        {t("rtr.noMaterial")}
                      </div>
                    )}
                  {/* maruza */}
                  {activeCard === 1 && themeDetail?.content && (
                    <>
                      <style>{`
                        .maruza-content img {
                          display: block;
                          margin-left: auto;
                          margin-right: auto;
                          max-width: 100%;
                          height: auto;
                        }
                      `}</style>
                      <div
                        className="prose max-w-none text-gray-800 text-base leading-relaxed maruza-content"
                        dangerouslySetInnerHTML={{
                          __html: DOMPurify.sanitize(
                            processContent(themeDetail?.content),
                          ),
                        }}
                      ></div>
                    </>
                  )}
                  {/* media */}
                  {activeCard === 2 && (
                    <iframe
                      src={(() => {
                        if (themeDetail?.media) {
                          let videoId = null;
                          if (
                            themeDetail?.media.includes(
                              "youtube.com/watch",
                            )
                          ) {
                            const match =
                              themeDetail?.media.match(
                                /[?&]v=([^&]+)/,
                              );
                            videoId = match ? match[1] : null;
                          } else if (
                            themeDetail?.media.includes(
                              "youtu.be/",
                            )
                          ) {
                            const match =
                              themeDetail?.media.match(
                                /youtu\.be\/([^?&]+)/,
                              );
                            videoId = match ? match[1] : null;
                          }
                          return videoId
                            ? `https://www.youtube.com/embed/${videoId}`
                            : themeDetail?.media;
                        }
                        return "";
                      })()}
                      title={
                        data?.themes[themeNumber]?.title || t("rtr.mediaMaterial")
                      }
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="w-full h-full object-cover rounded-t-2xl"
                      style={{
                        borderTopLeftRadius: "1rem",
                        borderTopRightRadius: "1rem",
                        aspectRatio: "16/9",
                        minHeight: "400px",
                        background: "#000",
                      }}
                    />
                  )}
                  {/* ko'rgazma material */}
                  {activeCard === 3 && (
                    <div className="w-full space-y-4">
                      <div className="relative w-full bg-gray-100 rounded-lg overflow-hidden shadow-xl">
                        <img
                          loading="lazy" decoding="async"
                          src={themeDetail?.show_material[0]?.content}
                          title={
                            data?.themes[themeNumber]?.title ||
                            t("rtr.visualMaterial")
                          }
                          className="w-full min-h-[400px] object-cover rounded-lg"
                        />
                      </div>
                      
                      {/* Fullscreen button - below content */}
                      <div className="flex justify-center">
                        <button
                          onClick={() => setIsImageFullscreen(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center gap-2 group"
                          title={t("res.enlarge")}
                        >
                          <FaExpand className="text-lg group-hover:rotate-90 transition-transform duration-300" />
                          <span className="font-semibold">{t("res.fullscreen")}</span>
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* Image Fullscreen Modal */}
                  {isImageFullscreen && (
                    <div 
                      className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex flex-col"
                      onClick={() => setIsImageFullscreen(false)}
                    >
                      <div className="flex justify-between items-center p-4 flex-shrink-0">
                        <h3 className="text-white text-xl font-bold">
                          {data?.themes[themeNumber]?.title}
                        </h3>
                        <button
                          onClick={() => setIsImageFullscreen(false)}
                          className="btn btn-error btn-sm flex items-center gap-2"
                        >
                          <FaTimes className="text-xl" />
                          {t("res.closeEsc")}
                        </button>
                      </div>
                      <div className="flex-1 overflow-auto p-4 flex items-start justify-center" onClick={(e) => e.stopPropagation()}>
                        <img
                          loading="lazy" decoding="async"
                          src={themeDetail?.show_material[0]?.content}
                          alt={data?.themes[themeNumber]?.title || t("rtr.visualMaterial")}
                          className="max-w-full h-auto object-contain rounded-lg"
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* taqdimot */}
                  {activeCard === 4 && (
                    <div className="w-full space-y-4">
                      <div className="relative w-full bg-gray-100 rounded-lg overflow-hidden shadow-xl">
                        {/* PDF iframe with native controls */}
                        <iframe
                          src={`${themeDetail?.presentation}#view=FitH&toolbar=1`}
                          title={t("rtr.pdfPresentation")}
                          className="w-full h-[800px] border-0"
                          type="application/pdf"
                          style={{ minHeight: '700px' }}
                        />
                      </div>
                      
                      {/* Fullscreen button - below content */}
                      <div className="flex justify-center">
                        <button
                          onClick={() => setIsPdfFullscreen(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center gap-2 group"
                          title={t("res.enlarge")}
                        >
                          <FaExpand className="text-lg group-hover:rotate-90 transition-transform duration-300" />
                          <span className="font-semibold">{t("res.fullscreen")}</span>
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* PDF Fullscreen Modal */}
                  {isPdfFullscreen && (activeCard === 4 || activeCard === 6) && (
                    <div 
                      className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex flex-col p-4"
                      onClick={() => setIsPdfFullscreen(false)}
                    >
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-white text-xl font-bold">
                          {data?.themes[themeNumber]?.title}
                        </h3>
                        <button
                          onClick={() => setIsPdfFullscreen(false)}
                          className="btn btn-error btn-sm flex items-center gap-2"
                        >
                          <FaTimes className="text-xl" />
                          {t("res.closeEsc")}
                        </button>
                      </div>
                      <div className="flex-1 bg-white rounded-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        <iframe
                          src={`${activeCard === 4 ? themeDetail?.presentation : themeDetail?.educational_technologies}#view=FitH&toolbar=1`}
                          title={tx(activeCard === 4 ? "PDF Taqdimot - To'liq ekran" : "Ta'lim texnologiyalari - To'liq ekran")}
                          className="w-full h-full border-0"
                          type="application/pdf"
                          style={{ minHeight: '100%' }}
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* nazariy-amaliy topshiriq */}
                  {activeCard === 5 && themeDetail?.practical_assignment && (
                    <div
                      className="prose max-w-none text-gray-800 text-base leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(
                          processContent(
                            themeDetail?.practical_assignment,
                          ),
                        ),
                      }}
                    ></div>
                  )}
                  
                  {/* ta'lim texnologiyalari */}
                  {activeCard === 6 && (
                    <div className="w-full space-y-4">
                      <div className="relative w-full bg-gray-100 rounded-lg overflow-hidden shadow-xl">
                        {/* PDF iframe with native controls */}
                        <iframe
                          src={`${themeDetail?.educational_technologies}#view=FitH&toolbar=1`}
                          title={t("rtr.techPdf")}
                          className="w-full h-[800px] border-0"
                          type="application/pdf"
                          style={{ minHeight: '700px' }}
                        />
                      </div>
                      
                      {/* Fullscreen button - below content */}
                      <div className="flex justify-center">
                        <button
                          onClick={() => setIsPdfFullscreen(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center gap-2 group"
                          title={t("res.enlarge")}
                        >
                          <FaExpand className="text-lg group-hover:rotate-90 transition-transform duration-300" />
                          <span className="font-semibold">{t("res.fullscreen")}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default RTRDetail;
