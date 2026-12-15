import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./utils/perfMode.js";
import App from "./App.jsx";
import { GlobalContextProvider } from "./context/GlobalContext.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { HelmetProvider } from "react-helmet-async";
import { LanguageProvider } from "./i18n/LanguageContext.jsx";
import { installApiLanguageHeader } from "./i18n/i18n";

// Barcha API so'rovlariga tanlangan til (Accept-Language) qo'shiladi
installApiLanguageHeader();

// Yangi deploy tufayli eski JS chunk fayllari o'chirilgan bo'lsa,
// sahifani bir marta avtomatik qayta yuklaymiz (cheksiz tsiklni oldini olish uchun flag bilan)
window.addEventListener("vite:preloadError", () => {
  const key = "reloaded-after-chunk-error";
  if (!sessionStorage.getItem(key)) {
    sessionStorage.setItem(key, "1");
    window.location.reload();
  }
});
// Sahifa muvaffaqiyatli yuklangach, flagni tozalaymiz — keyingi deploy paytida ham ishlashi uchun
window.addEventListener("load", () => sessionStorage.removeItem("reloaded-after-chunk-error"));

createRoot(document.getElementById("root")).render(
  <HelmetProvider>
    <LanguageProvider>
    <AuthProvider>
      <GlobalContextProvider>
        <App />
      </GlobalContextProvider>
    </AuthProvider>
    </LanguageProvider>
  </HelmetProvider>,
);
