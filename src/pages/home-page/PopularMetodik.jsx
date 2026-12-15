import { useRef } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import "swiper/css";
import { FaArrowRight, FaChevronLeft, FaChevronRight, FaEye } from "react-icons/fa";
import useGetFetch from "../../hooks/useGetFetch";
import { pauseOffscreen } from "../../utils/pauseOffscreen";
import { useTranslation } from "../../i18n/LanguageContext";

const TOP_COUNT = 10;

// Ta'lim turi — kasb kodining birinchi raqamiga qarab (MetodikTaminot.jsx bilan bir xil)
const getEducationLevel = (code, t) => {
  switch (String(code ?? "").charAt(0)) {
    case "3":
      return { text: t("level.primary"), color: "from-emerald-400 to-teal-500" };
    case "4":
      return { text: t("level.secondary"), color: "from-purple-600 to-fuchsia-700" };
    case "5":
      return { text: t("level.secondarySpecial"), color: "from-blue-400 to-indigo-500" };
    default:
      return { text: t("level.vocational"), color: "from-gray-400 to-gray-500" };
  }
};

function PopularMetodik() {
  const { t } = useTranslation();
  const prevRef = useRef(null);
  const nextRef = useRef(null);

  // Metodik ta'minotdagi ko'rishlar soni bor bo'limlar ichida eng ko'p ko'rilganlari
  // "O'quv me'yoriy hujjatlar" (kasb) da. Backend ro'yxatni ko'rishlar soni bo'yicha
  // kamayish tartibida qaytaradi; ishonch uchun bu yerda ham saralanadi.
  const { data, isPending, error } = useGetFetch(
    `${import.meta.env.VITE_BASE_URL_EDU}/kasb/?page=1`,
  );

  const items = [...(data?.results || [])]
    .sort((a, b) => (b.view || 0) - (a.view || 0))
    .slice(0, TOP_COUNT);

  if (error || (!isPending && items.length === 0)) return null;

  return (
    <section className="relative w-full bg-linear-to-b from-base-100 via-base-200 to-base-100 py-12 sm:py-16">
      <div className="px-3.5 sm:px-5 mx-auto w-full 2xl:w-11/12">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-6 md:mb-8">
          <div>
            <h2 className="text-xl sm:text-3xl lg:text-4xl font-black text-[#0d4ea3] font-serif">
              {t("home.popular.title")}
            </h2>
            <p className="text-sm sm:text-base text-base-content/60 mt-1 sm:mt-2">
              {t("home.popular.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              ref={prevRef}
              aria-label="Previous"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-base-300 bg-base-100 shadow-sm flex items-center justify-center text-[#194882] hover:bg-[#194882] hover:text-white transition-colors cursor-pointer"
            >
              <FaChevronLeft size={14} />
            </button>
            <button
              ref={nextRef}
              aria-label="Next"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border border-base-300 bg-base-100 shadow-sm flex items-center justify-center text-[#194882] hover:bg-[#194882] hover:text-white transition-colors cursor-pointer"
            >
              <FaChevronRight size={14} />
            </button>
            <Link
              to="/methodological-support"
              className="hidden sm:flex hover:scale-105 text-sm md:text-[16px] items-center gap-2 px-6 py-3 rounded-full text-white font-semibold group/btn transition-all duration-300 bg-linear-to-br from-[#194882] to-info"
            >
              <span>{t("home.popular.all")}</span>
              <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-2" size={14} />
            </Link>
          </div>
        </div>

        {isPending && items.length === 0 ? (
          <div className="h-80 flex items-center justify-center">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : (
          <Swiper
            modules={[Autoplay, Navigation]}
            loop={items.length > 4}
            speed={700}
            spaceBetween={16}
            slidesPerView={1}
            slidesPerGroup={1}
            autoplay={{ delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true }}
            breakpoints={{
              640: { slidesPerView: 2, spaceBetween: 16 },
              1024: { slidesPerView: 3, spaceBetween: 20 },
              1280: { slidesPerView: 4, spaceBetween: 20 },
            }}
            onBeforeInit={(swiper) => {
              swiper.params.navigation.prevEl = prevRef.current;
              swiper.params.navigation.nextEl = nextRef.current;
            }}
            navigation={{ prevEl: prevRef.current, nextEl: nextRef.current }}
            onSwiper={pauseOffscreen}
            className="!py-3 !px-1"
          >
            {items.map((item) => {
              const level = getEducationLevel(item._id, t);
              return (
                <SwiperSlide key={item.id} className="!h-auto">
                  <Link
                    to={`/methodological-support/${item.id}`}
                    className="group h-full bg-base-100 rounded-2xl overflow-hidden shadow-md hover:shadow-xl border border-base-300 flex flex-col transition-all duration-300 hover:-translate-y-1"
                  >
                    <div className="relative w-full aspect-[16/10] overflow-hidden bg-slate-100">
                      <img
                        src={item.img}
                        alt={item.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-2 right-2 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-xs font-semibold">
                        <FaEye />
                        {Number(item.view || 0).toLocaleString("ru-RU")}
                      </span>
                    </div>

                    <div className="p-3 flex-1 flex flex-col">
                      {item._id && (
                        <div className="text-xs font-semibold text-blue-700 mb-0.5">
                          {item._id}
                        </div>
                      )}
                      <h3 className="text-sm sm:text-base font-bold leading-snug line-clamp-2 min-h-[2.75em] group-hover:text-primary transition-colors">
                        {item.name}
                      </h3>
                      <div className="flex items-center justify-between gap-2 mt-auto pt-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full bg-linear-to-r ${level.color} text-white text-[11px] font-semibold truncate`}
                        >
                          {level.text}
                        </span>
                        <span className="flex items-center gap-1 text-primary font-semibold text-xs shrink-0">
                          {t("common.more")}
                          <FaArrowRight className="transition-transform duration-300 group-hover:translate-x-1" size={12} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </SwiperSlide>
              );
            })}
          </Swiper>
        )}
      </div>
    </section>
  );
}

export default PopularMetodik;
