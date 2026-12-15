// Slayder ekranda ko'rinmayotganda autoplay to'xtab turadi (Swiper'ning onSwiper'iga beriladi)
export const pauseOffscreen = (swiper) => {
  if (!swiper?.el || typeof IntersectionObserver === "undefined") return;
  const observer = new IntersectionObserver(([entry]) => {
    if (swiper.destroyed) return;
    if (entry.isIntersecting) swiper.autoplay?.start();
    else swiper.autoplay?.stop();
  });
  observer.observe(swiper.el);
  swiper.on("destroy", () => observer.disconnect());
};
