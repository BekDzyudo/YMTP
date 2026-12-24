import React, { Suspense, useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import { HeroContext } from "../context/HeroContext";
import Footer from "../components/Footer";
import { CalendarProvider } from "../context/CalendarContext";
import FloatingActionButton from "../components/FloatingActionButton";
import Snowfall from "../components/Snowfall";
// AI yordamchi (robotcha) hozircha o'chirilgan — qaytarish uchun import va pastdagi <AiAssistant />'ni oching
// import AiAssistant from "../components/AiAssistant";
import CalendarModal from "../components/CalendarModal";
import SEO from "../components/SEO";
import PageFallback from "../components/PageFallback";

// Hero bor sahifalar (aniq path'lar)
const HERO_PAGES = ['/', '/digital-educational-resources', '/methodological-support', '/region'];
// Hero bor dinamik sahifalar (path boshlanishi)
const HERO_PREFIXES = ['/digital-educational-resources/rtr-detail/'];

const pageHasHero = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || '/';
  return HERO_PAGES.includes(path) || HERO_PREFIXES.some((prefix) => path.startsWith(prefix));
};

function MainLayout() {
  const location = useLocation();
  
  // Sahifada hero bormi — faqat yo'lga bog'liq, scroll paytida o'zgarmaydi
  const hasHero = pageHasHero(location.pathname);

  // Header hozir hero ustida turibdimi — scroll paytida o'zgaradi, faqat header ko'rinishi uchun
  const [onHero, setOnHero] = useState(hasHero);

  // Sahifa o'zgarganda onHero ni yangilash
  useEffect(() => {
    setOnHero(hasHero);
  }, [location.pathname, hasHero]);

  // Har safar sahifa o'zgarganda tepaga scroll qilish
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <CalendarProvider>
      <HeroContext.Provider value={{ onHero, setOnHero }}>
        {/* Default SEO - agar sahifa o'zi ko'rsatmasa */}
        <SEO />
        
        <div className="flex flex-col min-h-screen">
          <header>
            <Header />
          </header>
          {/* Padding onHero'ga bog'lanmasin: scroll paytida o'zgarsa, kontent 80px sakraydi */}
          <main className={hasHero ? "" : "pt-20"}>
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </main>
          <footer>
            <Footer/>
          </footer>
          
          {/* Floating Action Button */}
          <FloatingActionButton>
            {/* Qor va uning tugmasi faqat bosh sahifada */}
            {location.pathname === "/" && <Snowfall />}
          </FloatingActionButton>

          {/* AI yordamchi (robotcha) — pastki o'ng burchak. Hozircha o'chirilgan */}
          {/* <AiAssistant /> */}
          
          {/* Calendar Modal */}
          <CalendarModal />
        </div>
      </HeroContext.Provider>
    </CalendarProvider>
  );
}

export default MainLayout;
