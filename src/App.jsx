import { lazy, useContext } from "react";
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { getReturnPath } from "./utils/returnPath";
import MainLayout from "./layouts/MainLayout";
import HududLayout from "./layouts/HududLayout";
import { AuthContext } from "./context/AuthContext";

const Home = lazy(() => import("./pages/home-page/Home"));
const Region = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/Region"));
const Collages = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/Collages"));
const Districts = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/Districts"));
const CollageLayout = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/CollageLayout"));
const AllDataCollage = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/AllDataCollage"));
const Professions = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/Professions"));
const TeachersCollage = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/TeachersCollage"));
const Strategy = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/Strategy"));
const ShortTermCourse = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/ShortTermCourse"));
const DualEducation = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/DualEducation"));
const ProfessionsDetail = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/ProfessionsDetail"));
const ShortTermCourseDetail = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/ShortTermCourseDetail"));
const DualEducationDetail = lazy(() => import("./pages/kasbiy-talim-tashkilotlari/collage-detail/DualEducationDetail"));
const Rating = lazy(() => import("./pages/rating/Rating"));
const TeacherProfil = lazy(() => import("./pages/profil/teacher/TeacherProfil"));
const Login = lazy(() => import("./pages/auth/login/Login"));
const Register = lazy(() => import("./pages/auth/register/Register"));
const ConfirmEmail = lazy(() => import("./pages/auth/reset-parol/ConfirmEmail"));
const NewPassword = lazy(() => import("./pages/auth/reset-parol/NewPassword"));
const Settings = lazy(() => import("./pages/settings/Settings"));
const VerifyEmail = lazy(() => import("./pages/auth/verify-email/VerifyEmail"));
const ExpertProfil = lazy(() => import("./pages/profil/expert/ExpertProfil"));
const MaterialCheckingDetail = lazy(() => import("./pages/profil/expert/MaterialCheckingDetail"));
const TeachersMaterial = lazy(() => import("./pages/materials/TeachersMaterial"));
const AllMaterials = lazy(() => import("./pages/materials/AllMaterials"));
const MaterialDetail = lazy(() => import("./pages/materials/MaterialDetail"));
const RTR = lazy(() => import("./pages/rtr/RTR"));
const RTRDetail = lazy(() => import("./pages/rtr/RTRDetail"));
const RTRAuthors = lazy(() => import("./pages/rtr/RTRAuthors"));
const InstitutInfo = lazy(() => import("./pages/institut-info/InstitutInfo"));
const About = lazy(() => import("./pages/institut-info/About"));
const Management = lazy(() => import("./pages/institut-info/Management"));
const Structure = lazy(() => import("./pages/institut-info/struktura/Structure"));
const BolimDetail = lazy(() => import("./pages/institut-info/struktura/BolimDetail"));
const XodimDetail = lazy(() => import("./pages/institut-info/struktura/XodimDetail"));
const Vacancy = lazy(() => import("./pages/institut-info/Vacancy"));
const VacancyDetail = lazy(() => import("./pages/institut-info/VacancyDetail"));
const VacancyApply = lazy(() => import("./pages/institut-info/VacancyApply"));
const Contact = lazy(() => import("./pages/contact/Contact"));
const NewsList = lazy(() => import("./pages/news/NewsList"));
const PhotoGallery = lazy(() => import("./pages/media/PhotoGallery"));
const VideoGallery = lazy(() => import("./pages/media/VideoGallery"));
const NewsDetail = lazy(() => import("./pages/news/NewsDetail"));
const MetodikTaminot = lazy(() => import("./pages/metodik-taminot/MetodikTaminot"));
const MetodikTaminotDetail = lazy(() => import("./pages/metodik-taminot/MetodikTaminotDetail"));
const Faq = lazy(() => import("./pages/faq/Faq"));
const NormativDocuments = lazy(() => import("./pages/institut-info/NormativDocuments"));
const Adabiyotlar = lazy(() => import("./pages/adabiyotlar/Adabiyotlar"));
const NotFound = lazy(() => import("./pages/not-found/NotFound"));
const Science = lazy(() => import("./pages/science/Science"));
const AntiCorruption = lazy(() => import("./pages/institut-info/AntiCorruption"));
const KorikTanlov = lazy(() => import("./pages/institut-info/KorikTanlov"));
const SahifaPage = lazy(() => import("./pages/institut-info/SahifaPage"));
const MaterialListPage = lazy(() => import("./pages/institut-info/MaterialListPage"));
const InternationalCooperation = lazy(() => import("./pages/institut-info/InternationalCooperation"));
const EduMethodicalUnions = lazy(() => import("./pages/institut-info/EduMethodicalUnions"));

// Himoyalangan sahifaga kirmoqchi bölib, tizimga kirmagan foydalanuvchini
// login sahifasiga yöllaydi, keyin o'sha sahifaga qaytişi uçun joriy manzilni saqlab qöyadi.
function RedirectToLogin() {
  const location = useLocation();
  return <Navigate to="/login" state={{ from: location }} replace />;
}

function RequireAuth({ children }) {
  const { auth } = useContext(AuthContext);
  return auth.refreshToken ? children : <RedirectToLogin />;
}

// Faqat tizimga kirmaganlar uçun sahifalar (login, royxatdan otiş va h.k.) —
// auth.refreshToken'ni Context'dan ozi oqiydi, şuning uçun router faqat bir marta quriladi.
// Login bo'lgan zahoti shu yerdagi Navigate ham ishga tushadi, shuning uchun u ham
// bosh sahifaga emas, foydalanuvchi kelgan sahifaga (state.from) yo'naltirishi shart.
function PublicOnly({ children }) {
  const { auth } = useContext(AuthContext);
  const { state } = useLocation();
  return auth.refreshToken ? <Navigate to={getReturnPath(state)} replace /> : children;
}

// createBrowserRouter faqat bir marta, komponent birinçi render bolganda quriladi —
// aks holda har bir auth ozgarişida yangi router yaratilib, navigate() orqali
// otilgan sahifa yoqolib, foydalanuvchi bosh sahifaga qaytarilib qolar edi.
const routes = createBrowserRouter([
    {
      path: "/",
      element: <MainLayout />,
      children: [
        {
          index: true,
          element: <Home />,
        },
        {
          path: "region",
          element: <HududLayout />,
          children: [
            {
              index: true,
              element: <Region />,
            },
            {
              path: "districts/:districtId",
              element: <Districts />,
            },
            {
              path: "districts/:districtId/collages/:collageId",
              element: <Collages />,
            },
            {
              path: "districts/:districtId/collages/:collageId/collage/:Id",
              element: <CollageLayout />,
              children: [
                {
                  index: true,
                  element: <AllDataCollage />,
                },
                {
                  path: "professions",
                  element: <Professions />,
                },
                {
                  path: "professions/:kasbId",
                  element: <ProfessionsDetail />,
                },
                {
                  path: "teachers",
                  element: <TeachersCollage />,
                },
                {
                  path: "strategy",
                  element: <Strategy />,
                },
                {
                  path: "short-term-courses",
                  element: <ShortTermCourse />,
                },
                {
                  path: "short-term-courses/:shortTermCourseId",
                  element: <ShortTermCourseDetail />,
                },
                {
                  path: "dual-education",
                  element: <DualEducation />,
                },
                {
                  path: "dual-education/:DualsId",
                  element: <DualEducationDetail />,
                },
              ],
            },
          ],
        },
        {
          path: "digital-educational-resources",
          element: <RTR />,
        },
        {
          path: "digital-educational-resources/authors",
          element: <RTRAuthors />,
        },
        {
          path: "digital-educational-resources/rtr-detail/:rtrId",
          element: <RTRDetail/>,
        },
        {
          path: "methodological-support",
          element: <MetodikTaminot/>
        },
        {
          path: "methodological-support/:eduId",
          element: <MetodikTaminotDetail/>
        },
        {
          path: "methodological-support/:type/:eduId",
          element: <MetodikTaminotDetail/>
        },
        {
          path: "literature",
          element: <Adabiyotlar/>
        },
        {
          path: "news",
          element: <NewsList key="news" />
        },
        {
          // E'lonlar — yangiliklarning "elon" kategoriyasi
          path: "announcements",
          element: <NewsList key="announcements" categorySlug="elon" />
        },
        {
          path: "photo-gallery",
          element: <PhotoGallery />
        },
        {
          path: "video-gallery",
          element: <VideoGallery />
        },
        {
          path: "science",
          element: <Science/>
        },
        {
          path: "news/:id",
          element: <NewsDetail/>
        },
        {
          element: <InstitutInfo />,
          children: [
            {
              path: "about",
              element: <About />,
            },
            {
              path: "leadership",
              element: <Management />,
            },
            {
              path: "structure",
              element: <Structure />,
            },
            {
              path: "structure/department/:id",
              element: <BolimDetail />,
            },
            {
              path: "structure/employee/:id",
              element: <XodimDetail />,
            },
            {
              path: "vacancy",
              element: <Vacancy />,
            },
            {
              path: "vacancy/:id",
              element: <VacancyDetail />,
            },
            {
              path: "vacancy/:id/apply",
              element: <VacancyApply />,
            },
            {
              path: "normativ-documents",
              element: <NormativDocuments />,
            },
            {
              path: "anti-corruption",
              element: <AntiCorruption />,
            },
            {
              path: "korik-tanlov",
              element: <KorikTanlov />,
            },
            {
              path: "hududiy-filiallar",
              element: (
                <SahifaPage
                  slug="hududiy-fakultetlar"
                  titleKey="institutLinks.hududiy"
                  seoDescKey="inst.hududiy.seoDesc"
                />
              ),
            },
            {
              path: "raqamlashtirish-laboratoriyasi",
              element: (
                <SahifaPage
                  slug="raqamlashtirish-laboratoriyasi"
                  titleKey="institutLinks.laboratoriya"
                  seoDescKey="inst.laboratoriya.seoDesc"
                />
              ),
            },
            {
              path: "xalqaro-hamkorlik",
              element: <InternationalCooperation />,
            },
            {
              path: "oquv-metodik-birlashmalar",
              element: <EduMethodicalUnions />,
            },
            {
              path: "karyera-rivojlantirish",
              element: (
                <MaterialListPage
                  bolim="karyera"
                  titleKey="institutLinks.karyera"
                  seoDescKey="inst.karyera.seoDesc"
                />
              ),
            },
            {
              path: "ijtimoiy-emotsional-konikma",
              element: (
                <MaterialListPage
                  bolim="ijtimoiy-emotsional"
                  titleKey="institutLinks.ijtimoiyEmotsional"
                  seoDescKey="inst.ijtimoiyEmotsional.seoDesc"
                />
              ),
            },
            {
              path: "doktorantlar",
              element: (
                <MaterialListPage
                  bolim="doktorantlar"
                  titleKey="institutLinks.doktorantlar"
                  seoDescKey="inst.doktorantlar.seoDesc"
                />
              ),
            },
            {
              path: "ilmiy-qarorlar",
              element: (
                <MaterialListPage
                  bolim="ilmiy-qarorlar"
                  titleKey="institutLinks.ilmiyQarorlar"
                  seoDescKey="inst.ilmiyQarorlar.seoDesc"
                />
              ),
            },
            {
              path: "dars-jadvali",
              element: (
                <MaterialListPage
                  bolim="dars-jadvali"
                  titleKey="institutLinks.darsJadvali"
                  seoDescKey="inst.darsJadvali.seoDesc"
                  showImage
                />
              ),
            },
          ],
        },
        {
          path: "faq",
          element: <Faq />
        },
        {
          path: "contact",
          element: <Contact/>
        },
        {
          path: "rating",
          element: <Rating />,
        },
        {
          path: "teachers",
          element: <TeachersMaterial/>
        },
        {
          path: "teachers/:teacherMaterialId",
          element: <AllMaterials/>
        },
        {
          path: "materials-detail/:materialDetailId",
          element: <MaterialDetail/>
        },
        {
          path: "expert-profile",
          element: <ExpertProfil/>,
        },
        {
          path: "expert-profile/material-detail/:materialId",
          element: <MaterialCheckingDetail/>
        },
        {
          path: "/profile",
          element: <TeacherProfil />,
        },
        {
          path: "settings",
          element: <RequireAuth><Settings /></RequireAuth>,
        }
      ],
    },
    {
      path: "login",
      element: <PublicOnly><Login /></PublicOnly>,
    },
    {
      path: "register",
      element: <PublicOnly><Register/></PublicOnly>
    },
    {
      path:"confirm-email",
      element: <PublicOnly><ConfirmEmail/></PublicOnly>
    },
    {
      path:"create-new-parol",
      element: <PublicOnly><NewPassword/></PublicOnly>},
    {
      path: "verify-email",
      element: <PublicOnly><VerifyEmail/></PublicOnly>
    },
    {
      path: "*",
      element: <NotFound />    }
  ]);

function App() {
  return (
    <>
      <RouterProvider router={routes} />
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </>
  );
}

export default App;
