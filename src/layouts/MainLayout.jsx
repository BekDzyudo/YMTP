import React, { Suspense, useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header";
import { HeroContext } from "../context/HeroContext";
import Footer from "../components/Footer";
import { CalendarProvider } from "../context/CalendarContext";
import FloatingActionButton from "../components/FloatingActionButton";
import AiAssistant from "../components/AiAssistant";
import CalendarModal from "../components/CalendarModal";
import SEO from "../components/SEO";
import PageFallback from "../components/PageFallback";

function MainLayout() {
  const location = useLocation();
  
  // Hero bor sahifalar ro'yxati (aniq path'lar)
  const heroPages = ['/', '/digital-educational-resources', '/methodological-support', '/region'];
  
  // onHero hero bor sahifalarda default true
  const [onHero, setOnHero] = useState(heroPages.includes(location.pathname));

  // pathname o'zgarganda onHero ni yangilash
  useEffect(() => {
    const hasHero = heroPages.includes(location.pathname);
    if (!hasHero) {
      setOnHero(false);
    } else {
      setOnHero(true); // Hero bor sahifaga o'tganda darhol true
    }
  }, [location.pathname]);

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
          <main className={onHero ? "" : "pt-20"}>
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </main>
          <footer>
            <Footer/>
          </footer>
          
          {/* Floating Action Button */}
          <FloatingActionButton />

          {/* AI yordamchi (robotcha) — pastki o'ng burchak */}
          <AiAssistant />
          
          {/* Calendar Modal */}
          <CalendarModal />
        </div>
      </HeroContext.Provider>
    </CalendarProvider>
  );
}

export default MainLayout;
