import { Swiper, SwiperSlide } from "swiper/react";
import Divider from "../../components/Dvider";
import { Navigation, Autoplay } from "swiper/modules";
import { FaExternalLinkAlt } from "react-icons/fa";
import { pauseOffscreen } from "../../utils/pauseOffscreen";
import { useTranslation } from "../../i18n/LanguageContext";

function Partners() {
  const { t } = useTranslation();
  const partners = [
    { name: "UNICEF", image: "/opt/unicef.webp", description: t("home.partners.unicef"), url: "https://www.unicef.org" },
    { name: "Askaniya", image: "/opt/askaniya.webp", description: t("home.partners.askaniya") },
    { name: "Avestos", image: "/opt/avestos.webp", description: t("home.partners.avestos") },
    { name: "BIBB", image: "/opt/bibb.webp", description: t("home.partners.bibb"), url: "https://www.bibb.de" },
    { name: "Darya", image: "/opt/darya.webp", description: t("home.partners.darya") },
    { name: "IRPO", image: "/opt/irpo.webp", description: t("home.partners.irpo") },
    { name: "Krivet", image: "/opt/krivet.webp", description: t("home.partners.krivet"), url: "https://krivet.re.kr" },
    { name: "RIPO", image: "/opt/ripo.webp", description: t("home.partners.ripo"), url: "http://ripo.unibel.by" },
    { name: "RUDN", image: "/opt/rudn.webp", description: t("home.partners.rudn"), url: "https://www.rudn.ru" },
    { name: t("home.partners.swedenName"), image: "/opt/shvesiya.webp", description: t("home.partners.sweden") },
    { name: "UNESCO", image: "/opt/unesco.webp", description: t("home.partners.unesco"), url: "https://www.unesco.org" },
    { name: "VET4UZ", image: "/opt/vetuz.webp", description: t("home.partners.vet4uz") },
  ];

  return (
    <section className="relative py-12 sm:py-20 overflow-hidden">
      {/* World Map Background Image */}
      <img
        src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=1000&q=50&auto=format&sat=-100"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/70"></div>

      {/* Blue Transparent Overlay */}
      <div className="absolute inset-0 bg-linear-to-br from-[#002d6d]/80 via-[#003d7d]/75 to-[#002d6d]/80"></div>

      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 right-20 w-72 h-72 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 left-20 w-80 h-80 bg-cyan-300/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-blue-300/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16">        
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-3 text-white font-serif">
            {t("home.partners.title")}
          </h2>
          <p className="text-white/90 text-base sm:text-lg max-w-2xl mx-auto">
            {t("home.partners.subtitle")}
          </p>
        </div>

        <Swiper
          modules={[Navigation, Autoplay]}
          spaceBetween={24}
          slidesPerView={1}
          loop={true}
          speed={700}
          autoplay={{
            delay: 2000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          breakpoints={{
            640: { slidesPerView: 2, spaceBetween: 20 },
            1024: { slidesPerView: 4, spaceBetween: 24 },
            1440: { slidesPerView: 5, spaceBetween: 24 },
          }}
          onSwiper={pauseOffscreen}
          className="w-full partners-swiper"
        >
          {partners.map((partner, index) => {
            const CardTag = partner.url ? "a" : "div";
            const cardProps = partner.url
              ? { href: partner.url, target: "_blank", rel: "noopener noreferrer" }
              : {};
            return (
            <SwiperSlide key={index}>
              <CardTag
                {...cardProps}
                className={`group relative bg-white/95 backdrop-blur-sm rounded-2xl p-6 shadow-xl border-2 border-gray-200 hover:border-cyan-400 transition-all duration-300 hover:shadow-2xl h-full overflow-hidden block ${partner.url ? "cursor-pointer" : ""}`}
              >
                {partner.url && (
                  <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <FaExternalLinkAlt size={10} />
                  </span>
                )}
                <div className="relative flex flex-col items-center justify-center h-full gap-4">
                  {/* Logo Container */}
                  <div className="w-full h-32 flex items-center justify-center p-4 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl transition-all duration-300 group-hover:from-blue-50 group-hover:to-cyan-50 overflow-hidden">
                    <img
                      loading="lazy" decoding="async"
                      src={partner.image}
                      alt={partner.name}
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  {/* Content */}
                  <div className="text-center">
                    <h3 className="text-gray-900 font-bold text-lg mb-2 group-hover:text-blue-600 transition-colors duration-300">
                      {partner.name}
                    </h3>
                    <p className="text-gray-600 text-sm line-clamp-2">
                      {partner.description}
                    </p>
                  </div>
                </div>
              </CardTag>
            </SwiperSlide>
            );
          })}
      </Swiper>
      </div>
    </section>
  );
}

export default Partners;
