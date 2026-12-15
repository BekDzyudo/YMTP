import React, { useState, useEffect } from 'react'
import { FaCalendar, FaArrowRight, FaNewspaper, FaTrophy, FaUsers, FaGraduationCap, FaHandshake, FaChalkboardTeacher, FaLightbulb, FaBalanceScale } from 'react-icons/fa'
import useGetFetch from '../../hooks/useGetFetch';
import useMediaQuery from '../../hooks/useMediaQuery';
import { Link } from 'react-router-dom';
import { useTranslation } from "../../i18n/LanguageContext";

function News() {
  const { t } = useTranslation();

  const {data, isPending, error} = useGetFetch(`${import.meta.env.VITE_BASE_URL}/shared_app/yangiliklar/latest/`)
  
  // Faqat joriy ekranga mos maket chiziladi
  const is2xl = useMediaQuery('(min-width: 96rem)');
  const isMd = useMediaQuery('(min-width: 48rem)');
  const isSm = useMediaQuery('(min-width: 40rem)');
  const layout = is2xl ? '2xl' : isMd ? 'md' : isSm ? 'sm' : 'xs';

  // Slider state - faqat birinchi yangilik uchun
  const [currentSlide, setCurrentSlide] = useState(0);
  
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
        icon: <FaHandshake size={20} />,
        gradient: "from-blue-500 to-cyan-500"
      },
      "Ta'lim": {
        icon: <FaGraduationCap size={20} />,
        gradient: "from-emerald-500 to-teal-500"
      },
      "Yutuqlar": {
        icon: <FaTrophy size={20} />,
        gradient: "from-amber-500 to-orange-500"
      },
      "Tadbir": {
        icon: <FaUsers size={20} />,
        gradient: "from-violet-500 to-purple-500"
      },
      "Texnologiya": {
        icon: <FaLightbulb size={20} />,
        gradient: "from-emerald-500 to-teal-500"
      },
      "Hamkorlik": {
        icon: <FaHandshake size={20} />,
        gradient: "from-pink-500 to-rose-500"
      },
      "Elon": {
        icon: <FaNewspaper size={20} />,
        gradient: "from-indigo-500 to-blue-500"
      },
      "Korrupsiya": {
        icon: <FaBalanceScale size={20} />,
        gradient: "from-red-500 to-pink-500"
      },
      "Seminar": {
        icon: <FaChalkboardTeacher size={20} />,
        gradient: "from-sky-500 to-indigo-500"
      }
    };
    
    return styles[slugToKey[kategoriya] || kategoriya] || {
      icon: <FaNewspaper size={20} />,
      gradient: "from-blue-500 to-cyan-500"
    };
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

  // Title ni kesish (70 belgi, so'z chegarasida)
  const truncateTitle = (text, maxLength = 70) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substr(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    return truncated.substr(0, lastSpace) + '...';
  };

  // Excerpt ni kesish (90 belgi, so'z chegarasida)
  const truncateExcerpt = (text, maxLength = 90) => {
    if (text.length <= maxLength) return text;
    const truncated = text.substr(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    return truncated.substr(0, lastSpace) + '...';
  };

  const newsData = data?.map(item => ({
    id: item.id,
    title: item.title,
    excerpt: stripHtml(item.text || ""), // HTML taglarni olib tashlangan text
    date: formatDate(item.sana),
    image: item.image,
    rasmlar: item.rasmlar || [], // Slider uchun rasmlar array
    category: item.kategoriya,
    icon: getCategoryStyle(item.kategoriya_slug || item.kategoriya).icon,
    gradient: getCategoryStyle(item.kategoriya_slug || item.kategoriya).gradient
  })) || [];

  // Birinchi yangilik uchun rasmlar - slider uchun
  const featuredImages = newsData.length > 0
    ? [...new Set([newsData[0].image, ...newsData[0].rasmlar.map(item => item.rasm)].filter(Boolean))]
    : [];

  // Faqat joriy, oldingi va keyingi slayd DOM'da turadi — qolgan rasmlar yuklanmaydi
  const isSlideNear = (index) => {
    const n = featuredImages.length;
    const diff = (index - currentSlide + n) % n;
    return diff <= 1 || diff === n - 1;
  };

  // Auto-play slider
  useEffect(() => {
    if (!data || featuredImages.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % featuredImages.length);
    }, 5000); // Har 5 sekundda o'zgaradi

    return () => clearInterval(interval);
  }, [data, featuredImages.length]);

  if (isPending) {
    return (
      <section className='relative min-h-[320px] w-full bg-gradient-to-b from-base-100 via-base-200 to-base-100 py-12 overflow-hidden flex items-center justify-center'>
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-base-content/70">{t("home.news.loading")}</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className='relative min-h-[320px] w-full bg-gradient-to-b from-base-100 via-base-200 to-base-100 py-12 overflow-hidden flex items-center justify-center'>
        <div className="text-center">
          <p className="text-error">{t("home.news.error")} {error.message || error}</p>
        </div>
      </section>
    );
  }

  return (
    <section className='relative w-full bg-gradient-to-b from-base-100 via-base-200 to-base-100 py-12'>
      <div className='px-3.5 sm:px-5 mx-auto w-full xl:w-full 2xl:w-11/12 flex flex-col'>
        
        {/* Section Header */}
        <div className="mb-5 md:mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex flex-col items-center sm:items-start gap-1 sm:gap-2 md:gap-4">
              <h2 className="text-xl sm:text-3xl lg:text-4xl font-black text-[#0d4ea3] font-serif">
                {t("home.news.title")}
              </h2>
            </div>
            <Link to="/news" className="hidden hover:scale-105 text-sm md:text-[16px] sm:flex items-center gap-2 px-6 py-3 cursor-pointer rounded-full text-white font-semibold group/btn transition-all duration-300 bg-gradient-to-br from-[#194882] to-info">
              <span>{t("home.news.all")}</span>
              <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-2" size={14} />
            </Link>
          </div>
          
        </div>

        {/* News Layout - Different for each breakpoint */}
        <div className="pb-6">
          
          {newsData && newsData.length > 0 ? (
            <>
          {/* 2XL+ Layout: 1 Featured + 4 Side Cards */}
          {layout === '2xl' && (
          <div className="grid grid-cols-5 gap-6 h-[600px]">
            {/* Featured News - Large Card with Slider */}
            <Link to={`/news/${newsData[0].id}`} className="2xl:col-span-3 group relative min-h-0 block">
              <div className="relative h-full bg-base-100 rounded-3xl overflow-hidden shadow-lg border border-base-300">
                <div className="relative h-full overflow-hidden">
                  {/* Slider rasmlar */}
                  <div className="relative h-full">
                    {featuredImages.map((image, index) => isSlideNear(index) && (
                      <div
                        key={index}
                        className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
                          index === currentSlide ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        {/* Bo'sh joylarni to'ldirish uchun blur fon */}
                        <img
                          loading="lazy" decoding="async"
                          src={image}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-75"
                        />
                        {/* Asl o'lchamdagi rasm */}
                        <img
                          loading="lazy" decoding="async"
                          src={image}
                          alt={newsData[0].title}
                          className="relative w-full h-full object-contain"
                        />
                      </div>
                    ))}
                  </div>
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  
                  <div className={`absolute top-6 left-6 px-4 py-2 rounded-full bg-gradient-to-r ${newsData[0].gradient} flex items-center gap-2 shadow-xl`}>
                    <span className="text-white">{newsData[0].icon}</span>
                    <span className="text-white font-semibold">{newsData[0].category}</span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-8">
                    <div className="flex items-center gap-2 text-white/90 mb-3">
                      <FaCalendar size={14} />
                      <span className="text-sm font-medium">{newsData[0].date}</span>
                    </div>
                    
                    <h3 className="text-3xl lg:text-4xl font-black text-white mb-4 leading-tight">
                      {newsData[0].title}
                    </h3>
                    
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-full font-semibold group/btn transition-all duration-300 border border-white/20 hover:border-white/40">
                        <span>{t("common.more")}</span>
                        <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-2" size={14} />
                      </span>
                      
                      {/* Dots indicator - faqat bir nechta rasm bo'lsa */}
                      {featuredImages.length > 1 && (
                        <div className="flex gap-2">
                          {featuredImages.map((_, index) => (
                            <button
                              key={index}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setCurrentSlide(index);
                              }}
                              className={`h-2 rounded-full transition-all duration-300 ${
                                index === currentSlide 
                                  ? 'w-6 bg-blue-600' 
                                  : 'w-2 bg-white/50 hover:bg-white/70'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Link>

            {/* Side Cards - 4 items in 2x2 grid */}
            <div className="2xl:col-span-2 h-full grid grid-cols-2 gap-4 content-center">
              {newsData.slice(1, 5).map((news, idx) => (
                <Link key={news.id} to={`/news/${news.id}`} className="group relative block">
                  
                  <div className="relative h-full bg-base-100 rounded-2xl overflow-hidden shadow-lg hover:shadow-xl border border-base-300 flex flex-col transition-all duration-300 hover:-translate-y-1">
                    
                    <div className="relative w-full aspect-[5/3] overflow-hidden flex-shrink-0">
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
                      
                      <div className={`absolute top-2 left-2 px-2 py-1 rounded-full bg-gradient-to-r ${news.gradient} flex items-center gap-1 shadow-lg`}>
                        <span className="text-white text-xs">{news.icon}</span>
                        <span className="text-white text-xs font-semibold">{news.category}</span>
                      </div>
                    </div>

                    <div className="p-3 flex-1 flex flex-col">
                      <div className="flex items-center gap-1 text-base-content/60 mb-2">
                        <FaCalendar size={10} />
                        <span className="text-xs">{news.date}</span>
                      </div>
                      
                      <h3 className="text-sm font-bold line-clamp-2 group-hover:text-primary transition-colors duration-300 mb-2">
                        {truncateTitle(news.title)}
                      </h3>
                      
                      <p className="text-xs text-base-content/60 line-clamp-2 mb-2 flex-1">
                        {truncateExcerpt(news.excerpt)}
                      </p>
                      
                      <div className="flex justify-end">
                        <span className="flex items-center gap-1 text-primary font-semibold text-xs group/btn flex-shrink-0">
                          <span>{t("common.more")}</span>
                          <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-1" size={10} />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
          )}

          {/* LG to XL Layout: 2 columns equal cards */}
          {layout === 'md' && (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 h-min">
            {newsData.slice(0, 4).map((news, idx) => (
              <Link key={news.id} to={`/news/${news.id}`} className="group relative block">
                
                <div className="relative h-full bg-base-100 rounded-3xl overflow-hidden shadow-lg border border-base-300 flex flex-col">
                  
                  <div className="relative h-48 overflow-hidden flex-shrink-0">
                    {idx === 0 && featuredImages.length > 1 ? (
                      // Slider faqat birinchi card uchun
                      <>
                        {featuredImages.map((image, imgIdx) => isSlideNear(imgIdx) && (
                          <div
                            key={imgIdx}
                            className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
                              imgIdx === currentSlide ? 'opacity-100' : 'opacity-0'
                            }`}
                          >
                            {/* Bo'sh joylarni to'ldirish uchun blur fon */}
                            <img
                              loading="lazy" decoding="async"
                              src={image}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-75"
                            />
                            {/* Asl o'lchamdagi rasm */}
                            <img
                              loading="lazy" decoding="async"
                              src={image}
                              alt={news.title}
                              className="relative w-full h-full object-contain"
                            />
                          </div>
                        ))}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                        
                        {/* Dots indicator */}
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1">
                          {featuredImages.map((_, imgIdx) => (
                            <div
                              key={imgIdx}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                imgIdx === currentSlide 
                                  ? 'w-6 bg-blue-600' 
                                  : 'w-1.5 bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      // Oddiy rasm qolgan cardlar uchun
                      <>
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
                      </>
                    )}
                    
                    <div className={`absolute top-3 left-3 px-3 py-1.5 rounded-full bg-gradient-to-r ${news.gradient} flex items-center gap-2 shadow-lg`}>
                      <span className="text-white">{news.icon}</span>
                      <span className="text-white text-sm font-semibold">{news.category}</span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-base-content/60 mb-2">
                      <FaCalendar size={12} />
                      <span className="text-xs font-medium">{news.date}</span>
                    </div>
                    
                    <h3 className="text-lg font-bold line-clamp-2 group-hover:text-primary transition-colors duration-300 mb-2">
                      {truncateTitle(news.title)}
                    </h3>
                    
                    <p className="text-sm text-base-content/60 line-clamp-2 mb-3 flex-1">
                      {truncateExcerpt(news.excerpt)}
                    </p>
                    
                    <div className="flex justify-end">
                      <span className="flex items-center gap-2 text-primary font-semibold text-sm group/btn transition-all duration-300 flex-shrink-0">
                        <span>{t("common.more")}</span>
                        <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-2" size={14} />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          )}

          {/* SM to MD Layout: 2 columns */}
          {layout === 'sm' && (
          <div className="grid grid-cols-2 gap-4">
            {newsData.slice(0, 4).map((news, idx) => (
              <Link key={news.id} to={`/news/${news.id}`} className="group relative block">
                
                <div className="relative bg-base-100 rounded-2xl overflow-hidden shadow-lg border border-base-300 flex flex-col">
                  
                  <div className="relative h-40 overflow-hidden">
                    {idx === 0 && featuredImages.length > 1 ? (
                      // Slider faqat birinchi card uchun
                      <>
                        {featuredImages.map((image, imgIdx) => isSlideNear(imgIdx) && (
                          <div
                            key={imgIdx}
                            className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
                              imgIdx === currentSlide ? 'opacity-100' : 'opacity-0'
                            }`}
                          >
                            {/* Bo'sh joylarni to'ldirish uchun blur fon */}
                            <img
                              loading="lazy" decoding="async"
                              src={image}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-75"
                            />
                            {/* Asl o'lchamdagi rasm */}
                            <img
                              loading="lazy" decoding="async"
                              src={image}
                              alt={news.title}
                              className="relative w-full h-full object-contain"
                            />
                          </div>
                        ))}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                        
                        {/* Dots indicator */}
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1">
                          {featuredImages.map((_, imgIdx) => (
                            <div
                              key={imgIdx}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                imgIdx === currentSlide 
                                  ? 'w-6 bg-blue-600' 
                                  : 'w-1.5 bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      // Oddiy rasm qolgan cardlar uchun
                      <>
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
                      </>
                    )}
                    
                    <div className={`absolute top-2 left-2 px-2 py-1 rounded-full bg-gradient-to-r ${news.gradient} flex items-center gap-1.5 shadow-lg`}>
                      <span className="text-white text-xs">{news.icon}</span>
                      <span className="text-white text-xs font-semibold">{news.category}</span>
                    </div>
                  </div>

                  <div className="p-3 flex-1 flex flex-col">
                    <div className="flex items-center gap-1 text-base-content/60 mb-2">
                      <FaCalendar size={10} />
                      <span className="text-xs">{news.date}</span>
                    </div>
                    
                    <h3 className="text-sm font-bold line-clamp-2 group-hover:text-primary transition-colors duration-300 mb-2">
                      {truncateTitle(news.title)}
                    </h3>
                    
                    <p className="text-xs text-base-content/60 line-clamp-2 mb-2 flex-1">
                      {truncateExcerpt(news.excerpt)}
                    </p>
                    
                    <div className="flex justify-end">
                      <span className="flex items-center gap-1 text-primary font-semibold text-xs group/btn flex-shrink-0">
                        <span>{t("common.more")}</span>
                        <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-1" size={12} />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          )}

          {/* Mobile Layout: 1 column */}
          {layout === 'xs' && (
          <div className="grid grid-cols-1 gap-4">
            {newsData.slice(0, 4).map((news, idx) => (
              <Link key={news.id} to={`/news/${news.id}`} className="group relative block">
                
                <div className="relative bg-base-100 rounded-2xl overflow-hidden shadow-lg border border-base-300 flex flex-col">
                  
                  <div className="relative h-40 overflow-hidden">
                    {idx === 0 && featuredImages.length > 1 ? (
                      // Slider faqat birinchi card uchun
                      <>
                        {featuredImages.map((image, imgIdx) => isSlideNear(imgIdx) && (
                          <div
                            key={imgIdx}
                            className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
                              imgIdx === currentSlide ? 'opacity-100' : 'opacity-0'
                            }`}
                          >
                            {/* Bo'sh joylarni to'ldirish uchun blur fon */}
                            <img
                              loading="lazy" decoding="async"
                              src={image}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl brightness-75"
                            />
                            {/* Asl o'lchamdagi rasm */}
                            <img
                              loading="lazy" decoding="async"
                              src={image}
                              alt={news.title}
                              className="relative w-full h-full object-contain"
                            />
                          </div>
                        ))}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                        
                        {/* Dots indicator */}
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-1">
                          {featuredImages.map((_, imgIdx) => (
                            <div
                              key={imgIdx}
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                imgIdx === currentSlide 
                                  ? 'w-6 bg-blue-600' 
                                  : 'w-1.5 bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    ) : (
                      // Oddiy rasm qolgan cardlar uchun
                      <>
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
                      </>
                    )}
                    
                    <div className={`absolute top-2 left-2 px-2 py-1 rounded-full bg-gradient-to-r ${news.gradient} flex items-center gap-1.5 shadow-lg`}>
                      <span className="text-white text-xs">{news.icon}</span>
                      <span className="text-white text-xs font-semibold">{news.category}</span>
                    </div>
                  </div>

                  <div className="p-3 flex-1 flex flex-col">
                    <div className="flex items-center gap-1 text-base-content/60 mb-2">
                      <FaCalendar size={10} />
                      <span className="text-xs">{news.date}</span>
                    </div>
                    
                    <h3 className="text-sm font-bold line-clamp-2 group-hover:text-primary transition-colors duration-300 mb-2">
                      {truncateTitle(news.title)}
                    </h3>
                    
                    <p className="text-xs text-base-content/60 line-clamp-2 mb-2 flex-1">
                      {truncateExcerpt(news.excerpt)}
                    </p>
                    
                    <div className="flex justify-end">
                      <span className="flex items-center gap-1 text-primary font-semibold text-xs group/btn flex-shrink-0">
                        <span>{t("common.more")}</span>
                        <FaArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-1" size={12} />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-base-content/70 text-lg">{t("home.news.empty")}</p>
            </div>
          )}
        </div>

      </div>
    </section>
  )
}

export default News