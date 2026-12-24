# KTRI platformasi — to'liq hujjat

Kasbiy ta'limni rivojlantirish instituti (KTRI) rasmiy veb-platformasining frontend qismi.
Sayt manzili: **https://ktri.uz** (2026-yil noyabrgacha `ipitvet.uz` edi).

Bu hujjatda platformada qilingan barcha ishlar yozilgan: texnologiyalar, sozlamalar, har bir sahifa va u qaysi API'dan ma'lumot olishi,
umumiy komponentlar, ko'p tillilik, autentifikatsiya, ishlar tarixi va hal qilinmagan masalalar.

Backend uchun alohida shartnoma hujjatlari:

| Hujjat | Mavzu |
|---|---|
| [backend-i18n.md](backend-i18n.md) | Ko'p tillilik (uz / ru / en) — backend nima qilishi kerak |
| [auth-backend.md](auth-backend.md) | Login, ro'yxatdan o'tish, Google orqali kirish |
| [auth-email-backend.md](auth-email-backend.md) | Email tasdiqlash, parolni tiklash, sozlamalar (profil rasmi, parol) |
| [ai-assistant-backend.md](ai-assistant-backend.md) | AI yordamchi (robotcha) |

---

## Mundarija

1. [Texnologiyalar](#1-texnologiyalar)
2. [Ishga tushirish va deploy](#2-ishga-tushirish-va-deploy)
3. [Muhit o'zgaruvchilari (.env)](#3-muhit-ozgaruvchilari-env)
4. [Papkalar tuzilishi](#4-papkalar-tuzilishi)
5. [Umumiy karkas: layout, header, footer](#5-umumiy-karkas-layout-header-footer)
6. [Sahifalar va ularning API'lari](#6-sahifalar-va-ularning-apilari)
7. [Ko'p tillilik va yangi o'zbek alifbosi](#7-kop-tillilik-va-yangi-ozbek-alifbosi)
8. [Autentifikatsiya va foydalanuvchi hisobi](#8-autentifikatsiya-va-foydalanuvchi-hisobi)
9. [Umumiy komponentlar va yordamchilar](#9-umumiy-komponentlar-va-yordamchilar)
10. [SEO](#10-seo)
11. [Statik fayllar (public/)](#11-statik-fayllar-public)
12. [Ishlar tarixi](#12-ishlar-tarixi)
13. [Ma'lum muammolar va qilinishi kerak bo'lgan ishlar](#13-malum-muammolar-va-qilinishi-kerak-bolgan-ishlar)

---

## 1. Texnologiyalar

| Soha | Kutubxona |
|---|---|
| Framework | React 19, Vite (`rolldown-vite` 7.2.5) |
| Marshrutlash | `react-router-dom` 7 (`createBrowserRouter`, barcha sahifalar `lazy` bilan yuklanadi) |
| Stil | Tailwind CSS 4 (`@tailwindcss/vite`) + daisyUI 5 |
| Ikonkalar | `react-icons` |
| Slayderlar | `swiper` |
| PDF ko'rish | `@react-pdf-viewer/core`, `default-layout`, `pdfjs-dist` 3 |
| Xabarlar | `react-toastify` |
| SEO | `react-helmet-async` |
| Xavfsizlik | `dompurify` (backenddan kelgan HTML'ni tozalash) |
| Token | `jwt-decode` |
| Boshqa | `react-zoom-pan-pinch` (rasmni kattalashtirish), `@react-map/uzbekistan` (o'rnatilgan, hozir ishlatilmaydi) |

Holat boshqaruvi uchun alohida kutubxona yo'q: React Context ishlatiladi (`AuthContext`, `GlobalContext`, `HeroContext`, `CalendarContext`, `LanguageContext`).

## 2. Ishga tushirish va deploy

```bash
npm install
npm run dev       # lokal ishlab chiqish (http://localhost:5173)
npm run build     # production build -> dist/
npm run preview   # build'ni lokal ko'rish
npm run lint      # ESLint
```

- Production build `dist/` papkasiga chiqadi va serverga shu papka joylanadi.
- Har deploydan oldin eski build `dist.bak-<sana>-<izoh>` nomi bilan zaxiralangan (masalan `dist.bak-2026-12-01_1025-pre-google-clientid`). Bu papkalar git'ga ham tushib qolgan, 13-bo'limga qarang.
- SPA bo'lgani uchun server barcha yo'llarni `index.html` ga yo'naltirishi kerak (aks holda `/news/5` kabi sahifa yangilanganda 404 chiqadi).

## 3. Muhit o'zgaruvchilari (.env)

| O'zgaruvchi | Qiymat | Nima uchun |
|---|---|---|
| `VITE_BASE_URL` | `https://ktri.uz/api` | Asosiy backend: institut, yangiliklar, kollejlar, auth, materiallar va boshqalar |
| `VITE_BASE_URL_EDU` | `https://edu.profedu.uz/api` | Metodik ta'minot |
| `VITE_BASE_URL_RTR` | `https://rtr.profedu.uz/api` | Raqamli ta'lim resurslari (RTR) |
| `VITE_BASE_URL_ADABIYOTLAR` | `https://profmetodik.uz/api` | O'quv adabiyotlari |
| `VITE_SITE_URL` | `https://ktri.uz` | SEO uchun to'liq manzillar (canonical, og:image) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Web Client ID | Google orqali kirish. Bo'sh bo'lsa tugma "tez orada" xabarini ko'rsatadi |
| `VITE_AI_CHAT_URL` | (ixtiyoriy) | AI yordamchi manzili. Berilmasa `${VITE_BASE_URL}/ai_app/chat/` |

Lokal backend bilan ishlash uchun `.env` da izohga olingan `http://192.168.100.10/api` va `http://192.168.100.100:8000/api` manzillari bor.

## 4. Papkalar tuzilishi

```
src/
├── App.jsx                 barcha marshrutlar (routes)
├── main.jsx                provider'lar (Auth, Global, Language, Helmet)
├── index.css               Tailwind, daisyUI va umumiy stillar
├── components/             umumiy komponentlar (Header, Footer, AI yordamchi, SEO...)
│   └── authentication/     auth so'rovlari, Google tugmasi, auth sahifalari qobig'i
├── constants/              menyu tuzilishi (navMenu.js, institutLinks.js)
├── context/                Auth, Calendar, Global (tema), Hero kontekstlari
├── data/                   statik ma'lumotlar (Ilmiy faoliyat ro'yxati va tarjimalari)
├── hooks/                  useGetFetch, useGetFetchProfile, useAllNews
├── i18n/                   til tizimi, alifbo o'girish, locales/ (tarjimalar)
├── layouts/                MainLayout, HududLayout
├── pages/                  sahifalar (6-bo'lim)
└── utils/                  getFetchData, aiAssistant
docs/                       backend shartnomalari va shu hujjat
public/                     rasmlar, video, PDF, bayroqlar, robots.txt, sitemap.xml
```

## 5. Umumiy karkas: layout, header, footer

### MainLayout — [src/layouts/MainLayout.jsx](../src/layouts/MainLayout.jsx)

Login/registratsiyadan boshqa barcha sahifalar shu layout ichida:

- `Header`, `Footer`, sahifa kontenti (`Suspense` + `PageFallback` bilan lazy yuklanadi).
- **Hero sahifalar** (`/`, `/digital-educational-resources`, `/methodological-support`, `/region`) uchun header shaffof bo'lib, kontent ustida turadi. Qolgan sahifalarda kontent `pt-20` bilan pastga suriladi. Holat `HeroContext` orqali boshqariladi.
- Sahifa almashganda avtomatik tepaga scroll.
- Doim ko'rinadigan elementlar: `FloatingActionButton` (kalendar, bildirishnomalar, yordam), `AiAssistant` (robotcha), `CalendarModal`.

### Header — [src/components/Header.jsx](../src/components/Header.jsx)

Menyu tuzilishi [src/constants/navMenu.js](../src/constants/navMenu.js) va [src/constants/institutLinks.js](../src/constants/institutLinks.js) da:

| Menyu | Ichidagi havolalar |
|---|---|
| **Institut haqida** | Biz haqimizda, Rahbariyat, Tuzilma, Hududiy filiallar, Raqamlashtirish laboratoriyasi, O'quv-metodik birlashmalar, Xalqaro hamkorlik |
| **Ochiq ma'lumotlar** | Normativ hujjatlar, Vakansiyalar, Korrupsiyaga qarshi kurash, Ko'rik-tanlov |
| **Ilmiy faoliyat** | Ilmiy nashrlar (Science), Karyera rivojlantirish, Ijtimoiy-emotsional ko'nikma, Doktorantlar, Ilmiy qarorlar |
| **Platformalar** | Malaka oshirish (tashqi: my.moqt.uz), Metodik ta'minot, Raqamli ta'lim resurslari, Ilmiy jurnal (tashqi: journal.ktri.uz) |
| **Media resurslar** | Yangiliklar, E'lonlar, Fotogalereya, Videogalereya |
| **Bog'lanish** | `/contact` |

- Har bir bo'lim ustiga sichqoncha borganda o'z bloki ochiladi. Bloklar bir xil ko'rinishda, platforma gradientida. Sichqoncha chiqib ketganda menyu biroz kechikib yopiladi, shunda nomdan blokka o'tishda yopilib qolmaydi.
- Uzun nomlar (ru/en) ikki qatorga bo'linadi.
- Til tanlagich (uz / ru / en, lokal SVG bayroqlar `public/flags/`).
- Kirgan foydalanuvchi uchun avatar va profil menyusi (Profil, Sozlamalar, Chiqish). Avatar `/user-data/` dan olinadi va Sozlamalarda rasm o'zgarganda yangilanadi.
- "Dars jadvali" (`/dars-jadvali`) marshruti bor, lekin menyuda ko'rsatilmaydi.

### Footer — [src/components/Footer.jsx](../src/components/Footer.jsx)

- Foydali havolalar karuseli (Swiper): lex.uz, my.gov.uz, vazirlik va boshqalar.
- Institut haqida qisqa matn, guruhlangan tez havolalar (faqat asosiy bo'limlar), aloqa ma'lumotlari, ijtimoiy tarmoqlar, copyright.
- Vazirlik nomi: "Ta'lim va ilm-fan vazirligi" (2026-11-17 da yangilangan).

### Institut sahifalari yon paneli — [src/pages/institut-info/InstitutInfo.jsx](../src/pages/institut-info/InstitutInfo.jsx)

Institut bo'limidagi barcha sahifalar shu layout ichida ochiladi. Yon panelda faqat joriy sahifa tegishli guruhning havolalari ko'rinadi, ostida institut statistikasi kartasi (xodimlar, o'qituvchilar, bo'limlar).

## 6. Sahifalar va ularning API'lari

Jadvallarda `BASE` = `VITE_BASE_URL`, `EDU` = `VITE_BASE_URL_EDU`, `RTR` = `VITE_BASE_URL_RTR`, `ADB` = `VITE_BASE_URL_ADABIYOTLAR`.

### 6.1. Bosh sahifa — `/`

[src/pages/home-page/Home.jsx](../src/pages/home-page/Home.jsx). Bo'limlar yuqoridan pastga:

| Bo'lim | Fayl | Ma'lumot manbai |
|---|---|---|
| Hero: fon video, sarlavha animatsiyasi, rasm karuseli, statistika kartalari | `HomeHero.jsx` | `BASE/shared_app/statistika/`, `EDU/statistics/`, `RTR/v1/rtr_base_app/subject-list/{level}/level/` (4 daraja yig'iladi), `RTR/v1/video/video-material-list/` |
| So'nggi yangiliklar (katta karta slayder bilan + yon kartalar, butun karta bosiladi) | `NewsHome.jsx` | `BASE/shared_app/yangiliklar/latest/` |
| Prezident nutqidan iqtibos | `PrezidentialSpeech.jsx` | statik |
| EduProf platformasi haqida blok | `EduProfHome.jsx` | statik |
| Metodik ta'minotdagi eng ko'p ko'rilgan 10 ta material (slayder) | `PopularMetodik.jsx` | `EDU/kasb/?page=1` (ko'rishlar soni bo'yicha saralanadi) |
| Hamkorlar (UNICEF, UNESCO, BIBB, KRIVET, RUDN, IRPO, RIPO, VET4UZ, Shvetsiya, Avestos, Askaniya, Darya) | `Partners.jsx` | statik, logotiplar `public/` da |
| Ko'p so'raladigan savollar (qisqa) | `FaqHome.jsx` | statik tarjimalar |
| Interaktiv xizmatlar (hujjatlar, doktorantura, qayta tayyorlash, malaka oshirish) | `InteractiveServices.jsx` | statik, 3 tilda |
| Raqamli ta'lim resurslari bloki | `RtrHome.jsx` | statik havolalar |

Hozir o'chirib qo'yilgan (kodda izohda): `Statistics.jsx`, `lidersExpert.jsx` (liderlar va ekspertlar), `Teachers.jsx` (eng yaxshi o'qituvchilar).

Yangilik kartalarining ikonka va rangi backenddan kelgan `kategoriya_slug` bo'yicha tanlanadi, shuning uchun tilga bog'liq emas.

### 6.2. Kasbiy ta'lim tashkilotlari (hududlar) — `/region/...`

[src/pages/kasbiy-talim-tashkilotlari/](../src/pages/kasbiy-talim-tashkilotlari/)

| Yo'l | Sahifa | API |
|---|---|---|
| `/region` | Hudud bo'yicha texnikumlar ro'yxati: qidiruv, viloyat filtri, hero statistika (`CollegesHero`) | statik ma'lumot (`Region.jsx` ichida) |
| `/region/districts/:districtId` | Viloyat tumanlari | `BASE/district/{id}` |
| `/region/districts/:d/collages/:collageId` | Tumandagi kollejlar | `BASE/district-college/{id}` |
| `.../collage/:Id` | Kollej sahifasi (chap yon panelli layout `CollageLayout`) — umumiy ma'lumot | `BASE/college-detail/{id}` |
| `.../collage/:Id/professions` | Kasb va mutaxassisliklar | `BASE/kasb-mutaxasisslik/{id}` |
| `.../professions/:kasbId` | Kasb tafsiloti | `BASE/kasb/{id}/` |
| `.../collage/:Id/teachers` | Pedagoglar | `BASE/pedagoklar/{id}` |
| `.../collage/:Id/strategy` | Rivojlanish strategiyasi (PDF ko'rish) | `BASE/college-detail/{id}` |
| `.../collage/:Id/short-term-courses` (+ `/:id`) | Qisqa muddatli kurslar | `BASE/qisqa-muddatli-kurslar[/{id}]` |
| `.../collage/:Id/dual-education` (+ `/:id`) | Dual ta'lim | `BASE/world-skills[/{id}]` |

### 6.3. Raqamli ta'lim resurslari (RTR) — `/digital-educational-resources`

[src/pages/rtr/](../src/pages/rtr/)

- **Ro'yxat** (`RTR.jsx`): hero statistika (`RTR/v1/rtr_base_app/statistika/`), daraja filtri (umumta'lim, o'rta maxsus, kasbiy, video), qidiruv, sahifalash.
  API: `RTR/v1/rtr_base_app/subject-list/{daraja}/level/`, `RTR/v1/video/video-material-list/`, mualliflar: `RTR/v1/rtr_base_app/author-list/`.
- **Tafsilot** `/digital-educational-resources/rtr-detail/:rtrId` (`RTRDetail.jsx`): fan mundarijasi `RTR/v1/rtr_base_app/subject-list/{id}/`, har bir mavzu kontenti alohida `RTR/v1/rtr_base_app/theme-detail/{id}/` dan keladi. Mavzuda bor bo'limlargina karta sifatida ko'rsatiladi, to'liq ekran rejimi (Esc bilan chiqish) bor.

### 6.4. Metodik ta'minot — `/methodological-support`

[src/pages/metodik-taminot/](../src/pages/metodik-taminot/)

**Ro'yxat** (`MetodikTaminot.jsx`): hero statistika (`EDU/statistics/`), 5 ta bo'lim, chap panelda sohalar filtri, yil tanlash, qidiruv, sahifalash. Kartalar bir xil balandlikda, rasmni bosganda kattalashtiriladi.

| # | Bo'lim | Ro'yxat API | Filtr API | Yil filtri |
|---|---|---|---|---|
| 1 | O'quv me'yoriy hujjatlar (`docs`) | `EDU/kasb/?year=&bilim_soxasi=` | `EDU/bilim-soxasi/?year=`, yillar `EDU/education-years/` | bor |
| 2 | O'quv adabiyotlari (`literature`) | `EDU/uquv-qullanma/?u_type=` | `EDU/uquv-mat-type/` | yo'q |
| 3 | O'quv materiallari (`materials`) | `EDU/uquv-material/?year=&soxa=` | `EDU/talim-soxasi/?year=`, yillar `EDU/talim-soxa-years/` | bor |
| 4 | Metodik mahsulotlar (`products`) | `EDU/qisqa-kurs/?kurs_tur_id=` | `EDU/qisqa-kurs-tur/` | yo'q |
| 5 | Malaka oshirish kurslari (`courses`) | `EDU/new-item/?year=&category=` | `EDU/new-category/?year=`, yillar `EDU/new-year/` | bor |

- Yil selectida standart holatda **joriy yil** tanlanadi (yil qiymati bo'yicha topiladi, chunki har bo'limda id'lar har xil). Standart yil qo'yilmaguncha so'rov yuborilmaydi.
- Ta'lim turi kasb kodining birinchi raqamiga qarab aniqlanadi.
- Metodik mahsulotlardagi videolar: YouTube va **Google Drive** havolalaridan thumbnail va embed olinadi ([videoUtils.jsx](../src/pages/metodik-taminot/videoUtils.jsx)). Rasm bo'lmasa gradient fon ustida "play" belgisi chiqadi.

**Tafsilot** (`MetodikTaminotDetail.jsx`), yo'llar `/methodological-support/:eduId` (eski, `docs` uchun) va `/methodological-support/:type/:eduId`:

- Chapda A4 muqova rasmi, o'ngda kontent va fayllar ro'yxati. Me'yoriy hujjatlar va malaka oshirish kurslarida rasm albom (landscape) formatida.
- API: `EDU/kasb/{id}` + `EDU/kasb-files/?kasb={id}`, `EDU/uquv-qullanma/{id}/`, `EDU/uquv-material/{id}/`, `EDU/qisqa-kurs/{id}/`, `EDU/new-item/{id}/`.
- Barcha bo'limlarda izoh maydoni bor, lekin backendga hozircha faqat `docs` ulangan (13-bo'lim).
- Sana brauzer `Intl` formatidan emas, umumiy oy nomlari ro'yxatidan chiqariladi (ba'zi brauzerlarda "M12" chiqayotgan edi).

### 6.5. O'quv adabiyotlari — `/literature`

[src/pages/adabiyotlar/Adabiyotlar.jsx](../src/pages/adabiyotlar/Adabiyotlar.jsx). Bog'liq filtrlar zanjiri:
ta'lim darajasi → o'quv yili → bilim sohasi → ta'lim sohasi → yo'nalish → kasb, mas'ullar va bloklar.

API: `ADB/talim-darajalari/`, `ADB/oquv-yillari`, `ADB/bilim-sohalar/`, `ADB/talim-sohalar/?bilim_soha=`, `ADB/talim-yonalishlar/?talim_soha=`, `ADB/kasblar/?talim_yunalish=`, `ADB/masullar/?talim_soha=`, `ADB/bloklar/`.
Jadvaldagi ma'lumotlar hozircha namunaviy, tafsilot sahifasi qilinmagan.

### 6.6. Yangiliklar va media

| Yo'l | Sahifa | API |
|---|---|---|
| `/news` | Yangiliklar ro'yxati: kategoriya filtri (mobil — select, desktop — tugmalar), sahifalash | `BASE/shared_app/yangiliklar/?page=` |
| `/announcements` | E'lonlar — `elon` kategoriyasidagi yangiliklar | shu API, `categorySlug="elon"` |
| `/news/:id` | Yangilik tafsiloti: rasm slayderi (blur fon bilan), ko'rishlar soni, o'xshash 4 ta yangilik | `BASE/shared_app/yangiliklar/{id}/` |
| `/photo-gallery` | Fotogalereya: alohida albomlar + yangiliklardan olingan albomlar. Kichik/sifatsiz rasmlar avtomatik chiqarib tashlanadi | `BASE/shared_app/fotogalereya/`, yangiliklar (`useAllNews`) |
| `/video-gallery` | Videogalereya: alohida videolar + yangiliklar matnidagi YouTube videolar | `BASE/shared_app/videogalereya/`, yangiliklar |

Media sahifalari umumiy qobiqda: [MediaPageLayout.jsx](../src/pages/media/MediaPageLayout.jsx).

### 6.7. Institut bo'limi

[src/pages/institut-info/](../src/pages/institut-info/). Barchasi `InstitutInfo` yon panelli layout ichida.

| Yo'l | Sahifa | API |
|---|---|---|
| `/about` | Biz haqimizda (matn infografikaga aylantiriladi) | `BASE/shared_app/institut/`, `BASE/institut/sahifalar/vazifalar/` |
| `/leadership` | Rahbariyat: rasm, ma'lumot, "Vazifasi"/"Faoliyati" ochiladigan bloklar | `BASE/shared_app/rahbariyat/` |
| `/structure` | Tuzilma (daraxt ko'rinishida) | `BASE/shared_app/tuzilma/` |
| `/structure/department/:id` | Bo'lim xodimlari | `BASE/shared_app/tuzilma/{id}/xodimlar/` |
| `/structure/employee/:id` | Xodim tafsiloti | `BASE/shared_app/xodim/{id}/` |
| `/vacancy` | Vakansiyalar ro'yxati (har biri uchun JobPosting schema) | `BASE/shared_app/vacancies/?page=` |
| `/vacancy/:id` | Vakansiya tafsiloti: nomzodlar soni, muddat tugashigacha teskari sanoq | `BASE/shared_app/vacancies/{id}/` |
| `/vacancy/:id/apply` | 4 bosqichli ariza: shaxsiy ma'lumot, ta'lim, ish tajribasi, hujjatlar (fayl yuklash) | `POST BASE/shared_app/vacancies/{id}/apply/` |
| `/normativ-documents` | Normativ hujjatlar: qidiruv, kategoriya, sahifalash | `BASE/shared_app/hujjatlar/?page=` |
| `/anti-corruption` | Korrupsiyaga qarshi kurash: ma'lumot va murojaat formasi | `BASE/shared_app/anti-corruption/` (backendda hali yo'q) |
| `/korik-tanlov` | Ko'rik-tanlov: 4 ta PDF, yuklab olinadi | statik, `public/files/1-4.pdf` |
| `/hududiy-filiallar` | Hududiy fakultetlar (`SahifaPage`) | `BASE/institut/sahifalar/hududiy-fakultetlar/` |
| `/raqamlashtirish-laboratoriyasi` | Raqamlashtirish laboratoriyasi (`SahifaPage`) | `BASE/institut/sahifalar/raqamlashtirish-laboratoriyasi/` |
| `/xalqaro-hamkorlik` | Xalqaro hamkorlik: matn, hamkorlar jadvali, loyiha materiallari | `BASE/institut/sahifalar/xalqaro-hamkorlik/`, `BASE/institut/xalqaro-hamkorlar/`, `BASE/institut/materiallar/?bolim=xalqaro` |
| `/oquv-metodik-birlashmalar` | O'quv-metodik birlashmalar | `BASE/institut/birlashmalar/` |
| `/karyera-rivojlantirish` | Karyera rivojlantirish (`MaterialListPage`) | `BASE/institut/materiallar/?bolim=karyera` |
| `/ijtimoiy-emotsional-konikma` | Ijtimoiy-emotsional ko'nikma | `...?bolim=ijtimoiy-emotsional` |
| `/doktorantlar` | Doktorantlar | `...?bolim=doktorantlar` |
| `/ilmiy-qarorlar` | Ilmiy qarorlar | `...?bolim=ilmiy-qarorlar` |
| `/dars-jadvali` | Dars jadvali (rasm bilan) | `...?bolim=dars-jadvali` |

Ikkita qayta ishlatiladigan sahifa:

- `SahifaPage` — backenddagi `institut_app.Sahifa` modelidan bitta matnli sahifa (`slug` bo'yicha).
- `MaterialListPage` — `institut_app.Material` ro'yxati (fayllar va havolalar, `bolim` bo'yicha).

### 6.8. Ilmiy faoliyat — `/science`

[src/pages/science/Science.jsx](../src/pages/science/Science.jsx). Ma'lumotlar statik: eski saytning "Science.profedu" bo'limidan olingan ([src/data/scienceProfEdu.js](../src/data/scienceProfEdu.js)).
Kategoriyalar: me'yoriy-huquqiy hujjatlar, avtoreferatlar, malakaviy imtihonlar, nashr ishlar, ikkita jurnal, doktorantlar, tadqiqot mavzulari, innovatsion loyihalar, himoya qilganlar.
Sarlavhalarning ru/en tarjimalari [scienceProfEduTranslations.js](../src/data/scienceProfEduTranslations.js) da, HTML entity'lar dekodlanadi, manba havolasi joriy tilda ochiladi. Qidiruv va sahifalash (10 tadan) bor.

### 6.9. O'qituvchilar, materiallar, reyting va profillar

| Yo'l | Sahifa | API |
|---|---|---|
| `/teachers` | O'qituvchilar: bilim sohasi → ta'lim sohasi → yo'nalish → kasb → fan filtrlari (mobil — drawer) | `BASE/edu-prof/bilim-soha/`, `.../talim-soha/`, `.../talim-yunalish/`, `.../kasb-va-mutaxassislik/`, `.../fan/`, `BASE/teachers/?...` |
| `/teachers/:id` | O'qituvchi materiallari (kategoriya bo'yicha) | `BASE/birlashma/kategoriya-material/`, `BASE/teachers/{id}` |
| `/materials-detail/:id` | Material tafsiloti: PDF ko'rish, yuklab olish, baholash (yulduzcha) | `BASE/birlashma/material-detail/{id}/`, `BASE/birlashma/dowloand-material/`, `POST BASE/birlashma/materials/{id}/rate/` |
| `/rating` | O'qituvchilar reytingi (shu filtrlar bilan) | `BASE/edu-prof/...`, `BASE/teachers/` |
| `/profile` | O'qituvchi profili: material qo'shish (modal), materiallar jadvali, metodist bilan chat | `POST BASE/birlashma/material-create/`, `BASE/birlashma/material/...`, `BASE/shared_app/fanlar/{userId}` |
| `/expert-profile` | Ekspert (metodist) profili: tekshiriladigan materiallar | `BASE/birlashma/metodist/...` |
| `/expert-profile/material-detail/:id` | Materialni tekshirish: tasdiqlash/rad etish, muhokama (chat), bildirishnomalar | `BASE/birlashma/material-detail/{id}/`, `BASE/birlashma/material-update/{id}/`, `BASE/birlashma/material/{id}/muhokama-update/`, `BASE/birlashma/muhokama-create/`, `BASE/notification_app/...` |

O'qituvchi va metodist o'rtasidagi chat ([ChatTeacher.jsx](../src/components/ChatTeacher.jsx), [ExpertChat.jsx](../src/pages/profil/expert/ExpertChat.jsx)) bildirishnomalarni WebSocket orqali oladi.

### 6.10. Boshqa sahifalar

| Yo'l | Sahifa | Izoh |
|---|---|---|
| `/faq` | Ko'p so'raladigan savollar: qidiruv, kategoriyalar, aloqa kartasi | statik tarjimalar |
| `/contact` | Bog'lanish formasi (O'zbekiston telefon raqami tekshiriladi), real vaqt soati, aloqa ma'lumotlari | `POST BASE/shared_app/contact/create/` |
| `/settings` | Sozlamalar (faqat kirganlar uchun), 8-bo'limga qarang | |
| `*` | 404 sahifa | |

## 7. Ko'p tillilik va yangi o'zbek alifbosi

Fayllar: [src/i18n/i18n.js](../src/i18n/i18n.js), [src/i18n/LanguageContext.jsx](../src/i18n/LanguageContext.jsx), tarjimalar [src/i18n/locales/](../src/i18n/locales/) (auth, colleges, common, contact, home, institut, misc, news, profile, resources).

- 3 til: `uz` (asosiy), `ru`, `en`. Tanlangan til `localStorage` da saqlanadi, `?lang=ru` kabi havola bilan ham ochiladi.
- Komponentlarda `const { t } = useTranslation()`, `t("kalit", { o'zgaruvchi })`.
- **Har bir API so'roviga** (GET va POST) `Accept-Language: uz|ru|en` header qo'shiladi. `fetch` global darajada o'ralgan, faqat bizning API manzillarimizga (`VITE_BASE_URL*` va `kasb-edu.uz/api`) qo'shiladi. Til almashganda sahifa ma'lumotlari qayta so'raladi (`useGetFetch`).
- **Yangi o'zbek alifbosi**: o'zbek tilida matnlar avtomatik `o' → ö`, `g' → ğ`, `sh → ş`, `ch → ç` ga o'giriladi. Bu statik tarjimalarga ham, backenddan kelgan kontentga ham qo'llanadi. HTML teglar, havolalar, email, `{o'zgaruvchi}`, texnik maydonlar (id, rasm yo'li) va inglizcha/nemischa matnlar o'zgartirilmaydi.
- Backend nima qilishi kerakligi: [backend-i18n.md](backend-i18n.md).

## 8. Autentifikatsiya va foydalanuvchi hisobi

Fayllar: [src/components/authentication/auth.js](../src/components/authentication/auth.js), [src/context/AuthContext.jsx](../src/context/AuthContext.jsx), [src/pages/auth/](../src/pages/auth/), [src/pages/settings/Settings.jsx](../src/pages/settings/Settings.jsx).

Barcha auth so'rovlari `VITE_BASE_URL` ga boradi. Avval login `kasb-edu.uz` ga borardi, 2026-12-01 dan bitta backendda.

| Yo'l | Vazifa | Endpoint |
|---|---|---|
| `/register` | Ro'yxatdan o'tish (parol maydonida ko'z ikonkasi) | `POST /register/ordinary/` |
| `/verify-email` | Emailga kelgan 6 xonali kodni kiritish, kodni qayta yuborish (taymer bilan) | `POST /auth/email/verify/`, `POST /auth/email/resend/` |
| `/login` | Kirish. Email tasdiqlanmagan bo'lsa `/verify-email` ga yo'naltiriladi | `POST /login/` |
| Google tugmasi | Google Identity Services orqali kirish | `POST /auth/google/` |
| `/confirm-email` | Parolni tiklash, 1-qadam: emailga kod yuborish | `POST /auth/password/forgot/` |
| `/create-new-parol` | 2-qadam: avval kod tekshiriladi, keyin yangi parol | `POST /auth/password/verify-code/`, `POST /auth/password/reset/` |
| `/settings` | Profil rasmini yuklash (sudrab tashlash bilan), parolni o'zgartirish yoki Google hisobi uchun parol o'rnatish | `PATCH /auth/me/`, `POST /auth/password/change/` |

- Tokenlar (`access`, `refresh`) `AuthContext` da saqlanadi. 401 bo'lsa `/login/refresh/` orqali yangilanib, so'rov bir marta qayta yuboriladi.
- Foydalanuvchi ma'lumotlari: `GET /user-data/`, bildirishnomalar: `/notification_app/notification-list`.
- Kirgan foydalanuvchi `/login`, `/register` va shunga o'xshash sahifalarni ochsa bosh sahifaga, kirmagan foydalanuvchi `/settings` ni ochsa `/login` ga yo'naltiriladi.
- Backend xato kodlari (`code`) uz/ru/en ga tarjima qilinadi.
- Sozlamalar sahifasi: gradient banner (avatar, ism, email, rol), "Profil" va "Xavfsizlik" bo'limlari (`?tab=` bilan saqlanadi), parol kuchliligi ko'rsatkichi.
- Auth sahifalari umumiy qobig'i: [AuthShell.jsx](../src/components/authentication/AuthShell.jsx), header bo'lmagan sahifalar uchun ixcham [LanguageSwitcher.jsx](../src/components/LanguageSwitcher.jsx).

## 9. Umumiy komponentlar va yordamchilar

| Komponent / fayl | Vazifasi |
|---|---|
| [AiAssistant.jsx](../src/components/AiAssistant.jsx), [AiRobot.jsx](../src/components/AiRobot.jsx), [utils/aiAssistant.js](../src/utils/aiAssistant.js) | Pastki o'ng burchakdagi AI robotcha: kasbiy ta'lim bo'yicha savol-javob, tezkor savollar, tarix sessiyada saqlanadi, 10 soniyadan keyin salomlashadi, kichraytirish/yopish, Esc. So'rov backend orqali (`/ai_app/chat/`), LLM kaliti frontendda yo'q. Kelajakda audio (STT/TTS) qo'shiladi |
| [InfographicContent.jsx](../src/components/InfographicContent.jsx) | Backenddan kelgan HTML matnni infografikaga aylantiradi: raqamlar → ko'rsatkich kartalari, yil bilan boshlanadigan xatboshilar → vaqt chizig'i, ro'yxatlar → kartochkalar/bosqichlar. DOMPurify bilan tozalanadi |
| [FloatingActionButton.jsx](../src/components/FloatingActionButton.jsx) | Robotcha ustidagi tugma: kalendar, bildirishnomalar, yordam |
| [InstitutCalendar.jsx](../src/components/InstitutCalendar.jsx), [CalendarModal.jsx](../src/components/CalendarModal.jsx) | Institut tadbirlari kalendari: o'tgan va kelgusi tadbirlar, tadbir tafsiloti modali |
| [Pagination.jsx](../src/components/Pagination.jsx) | Umumiy sahifalash |
| [PageFallback.jsx](../src/components/PageFallback.jsx) | Lazy sahifa yuklanayotganda ko'rsatiladi |
| [SEO.jsx](../src/components/SEO.jsx), [StructuredData.jsx](../src/components/StructuredData.jsx) | 10-bo'limga qarang |
| [hooks/useGetFetch.jsx](../src/hooks/useGetFetch.jsx) | GET so'rov: `{ data, isPending, error }`, til o'zgarganda qayta yuklaydi, o'zbekcha kontentni yangi alifboga o'giradi |
| [hooks/useGetFetchProfile.jsx](../src/hooks/useGetFetchProfile.jsx) | Token bilan GET so'rov (profil sahifalari) |
| [hooks/useAllNews.js](../src/hooks/useAllNews.js) | Barcha sahifalardagi yangiliklarni bitta ro'yxatga yig'adi (foto/video galereya uchun) |
| [context/GlobalContext.jsx](../src/context/GlobalContext.jsx) | Tema (light / night) |

## 10. SEO

- Har sahifada `<SEO>` komponenti: title, description, keywords, Open Graph, Twitter card, canonical, geo teglar (O'zbekiston). Manzillar `VITE_SITE_URL` asosida to'liq qilinadi.
- JSON-LD schema'lar: `OrganizationSchema`, `WebSiteSchema` (bosh sahifa), `BreadcrumbSchema`, `JobPostingSchema` (vakansiyalar), `ArticleSchema` (yangiliklar), `CourseSchema`.
- `public/robots.txt`, `public/sitemap.xml`, Google Search Console tasdiqlash fayli (`public/google74d25c4a99a59032.html`).

## 11. Statik fayllar (public/)

| Fayllar | Qayerda ishlatiladi |
|---|---|
| `home_bg_video.MP4` | Bosh sahifa hero foni (2026-12-01 da 6,6 MB dan 2 MB ga siqilgan, birinchi chizilishdan keyin yuklanadi) |
| `new_logo_*.png`, `new_logo_*_2026.png`, `gerb.png` | Logotiplar |
| Viloyat rasmlari (`andijon.jpg`, `buxoro.jpg` ...) | Hududlar sahifasi |
| Hamkor logotiplari (`unicef.png`, `bibb.png` ...) | Hamkorlar bo'limi |
| `edu_bg*.png`, `metodic_bg*.png`, `rtr_bg*.jpg` | Hero va bo'lim fonlari |
| `files/1-4.pdf` | Ko'rik-tanlov hujjatlari |
| `flags/uz.svg`, `ru.svg`, `gb.svg` | Til tanlagich (flagcdn.com ba'zida ochilmagani uchun lokal) |
| `teacher*.jpg`, `xodim*.jpg`, `person.png` | Namunaviy rasmlar |

## 12. Ishlar tarixi

Git tarixida 128 ta commit bor (2025-12-12 dan 2026-12-10 gacha). Ko'p commitlar faqat "fix" deb nomlangan, shuning uchun ular o'zgargan fayllar bo'yicha tiklangan.

### 2025-yil dekabr — loyiha boshlandi

- 12.12: loyiha yaratildi (React + Vite).
- 13.12: bosh sahifaning birinchi bo'limi, fon video.
- 15.12: yorug' (light) rejim.
- 16–19.12: liderlar va ekspertlar, statistika, o'qituvchilar bo'limi, hamkorlar sahifasi, footer. Vercel'dagi build xatosi tuzatildi.
- 25.12: footer xatolari tuzatildi.

### 2026-yil yanvar — hududlar, auth, profillar

- 06.01: O'zbekiston xaritasi.
- 09–13.01: viloyat → tuman → kollej sahifalari, kollejning barcha ma'lumotlari, texnikum hujjatlari.
- 14.01: reyting sahifasi.
- 16–20.01: profil sahifasi, auth komponentlari (login, register, parolni tiklash).
- 21.01: o'qituvchi fayllari sahifasi.
- 22–25.01: chat, metodist bilan chat, chatning mobil ko'rinishi.
- 29–31.01: o'qituvchi materiallari sahifasi, tema almashtirgich tuzatildi.

### 2026-yil fevral — yangi dizayn, institut, RTR, metodik ta'minot

- 07–11.02: materiallar, barcha fayllardagi xatolar, header logotipi tuzatildi.
- 13.02: **yangi dizayn**.
- 14–27.02: institut bo'limi (biz haqimizda, rahbariyat, tuzilma, vakansiyalar, aloqa), yangiliklar ro'yxati va tafsiloti, RTR va metodik ta'minot sahifalari (hero bilan), bosh sahifadagi yangiliklar, RTR va EduProf bloklari, sahifalash.
- 26.02: EduProf bo'limi qo'shildi.

### 2026-yil mart — 3 tillilik, SEO, ko'p yangi sahifalar

- 16–17.03: til boshqaruvi qo'shildi va qaytarildi (revert), keyin qayta qilindi: uz/ru/en, `LanguageContext`.
- Normativ hujjatlar, vakansiya tafsiloti va 4 bosqichli ariza, tuzilma (bo'lim va xodim sahifalari).
- Adabiyotlar, FAQ, bog'lanish sahifasi, interaktiv xizmatlar, Prezident nutqi, FAQ bloki.
- Institut kalendari va FAB tugmasi.
- SEO va JSON-LD schema'lar.
- Auth sahifalari yangilandi (eski versiyalar `*_OLD.jsx` bo'lib qoldi), test rejimi banneri.

### 2026-yil aprel–oktabr — tuzatishlar va yangi bo'limlar

- Aprel–may: header, kalendar, hero, metodik ta'minot, yangiliklar, RTR tafsilotidagi tuzatishlar.
- Iyun: auth sahifalari, footer, hero'lar tuzatildi.
- Avgust: hero va RTR tafsiloti.
- Sentabr: **Ilmiy faoliyat** (`/science`), **Korrupsiyaga qarshi kurash**, **Ko'rik-tanlov** sahifalari. Metodik mahsulotlarning video bo'limida videolar ko'rsatildi (21.09).
- Oktabr: yangilik rasmlari asl holida ko'rsatildi, test rejimi banneri olib tashlandi, tuzilma sahifasi stillari.

### 2026-yil noyabr

- 11–12.11: o'zbek tilidagi statik matnlar yangi alifboda; interaktiv xizmatlar bosh sahifada va 3 tilda; BIBB logosi (Linux'da harf katta-kichikligi tufayli ko'rinmasdi), ko'rishlar soni tarjimasi, Ilmiy faoliyat tarjimalari.
- 13.11: backend kontenti ham yangi alifboga avtomatik o'giriladi; lokal bayroq ikonkalari. `institut_app` API asosida yangi sahifalar: hududiy fakultetlar, raqamlashtirish laboratoriyasi, xalqaro hamkorlik, O'MB, karyera va ilmiy materiallar. Institut menyusi guruhlarga ajratildi. Yangilik ikonkalari `kategoriya_slug` bo'yicha.
- 16.11: **AI yordamchi (robotcha)**, eski tezkor aloqa modali o'rniga. Header bo'limlari alohida menyularga ajratildi (Institut haqida, Ochiq ma'lumotlar, Ilmiy faoliyat, Platformalar, Media, Bog'lanish). Yangi sahifalar: E'lonlar, Fotogalereya, Videogalereya. `InfographicContent`.
- 17.11: sayt manzili **ipitvet.uz → ktri.uz**, vazirlik nomi "Ta'lim va ilm-fan vazirligi". AI robotcha yangi dizaynda, header, media va institut sahifalari tuzatildi.

### 2026-yil dekabr

- 01.12: Ko'rik-tanlov PDF'lari yuklab olinadigan qilindi. Bosh sahifa tezlashtirildi (video siqildi, kech yuklanadi, `PageFallback`). **Auth qayta qilindi**: email tasdiqlash, kod bilan parolni tiklash (2 bosqich), Google orqali kirish, login va register bitta backendda. Sozlamalar sahifasi (profil rasmi, parol) va uning yangi dizayni. Ikki marta chiqib, yopilmayotgan toast xatosi tuzatildi.
- 07.12: bosh sahifa hero statistikasi uchta manbadan (o'z backend, edu.profedu.uz, RTR) yig'iladigan bo'ldi.
- 10.12: metodik ta'minotning 5 bo'limi uchun umumiy tafsilot sahifasi, yangilik kartalari to'liq bosiladi, kartalar bir xil balandlikda, yilda joriy yil standart, sana formati tuzatildi, bosh sahifada eng ko'p ko'rilgan 10 ta material slayderi, Google Drive videolari uchun thumbnail va embed.

## 13. Ma'lum muammolar va qilinishi kerak bo'lgan ishlar

| # | Muammo | Qayerda |
|---|---|---|
| 1 | Chat WebSocket manzili lokal IP'ga qattiq yozilgan: `ws://192.168.100.10/ws/notifications/`. Productionda ishlamaydi, `wss://ktri.uz/...` va `.env` ga o'tkazish kerak | [ChatTeacher.jsx](../src/components/ChatTeacher.jsx) |
| 2 | Korrupsiyaga qarshi murojaat API'si backendda hali yo'q | [AntiCorruption.jsx](../src/pages/institut-info/AntiCorruption.jsx) |
| 3 | Metodik ta'minot tafsilotida izoh faqat "O'quv me'yoriy hujjatlar" uchun backendga ulangan, qolgan 4 bo'lim uchun API kerak | [MetodikTaminotDetail.jsx](../src/pages/metodik-taminot/MetodikTaminotDetail.jsx) |
| 4 | `/region` dagi texnikumlar statik, kartani bosish `/college/:id` ga o'tadi, bunday marshrut yo'q | [Region.jsx](../src/pages/kasbiy-talim-tashkilotlari/Region.jsx) |
| 5 | Institut kalendaridagi tadbirlar demo ma'lumot, backendga ulanmagan | [InstitutCalendar.jsx](../src/components/InstitutCalendar.jsx) |
| 6 | Adabiyotlar jadvali namunaviy ma'lumot, tafsilot sahifasi yo'q | [Adabiyotlar.jsx](../src/pages/adabiyotlar/Adabiyotlar.jsx) |
| 7 | `sitemap.xml` va `robots.txt` dagi yo'llar eski (`/institut-info/...`, `/rtr`, `/metodiklar`, `/adabiyotlar`). Hozirgi marshrutlarga (`/about`, `/digital-educational-resources`, `/methodological-support`, `/literature` ...) moslash kerak | `public/` |
| 8 | Ishlatilmaydigan fayllar: `*_OLD.jsx` (4 ta auth sahifasi), `Statistics.jsx`, `lidersExpert.jsx`, `Teachers.jsx` (bosh sahifada o'chirilgan), `@react-map/uzbekistan` kutubxonasi | `src/pages/` |
| 9 | `dist.bak-*` zaxira papkalari git'ga tushib qolgan (500 dan ortiq fayl). `.gitignore` ga qo'shib, git'dan olib tashlash kerak | loyiha ildizi |
| 10 | `.env` `.gitignore` da turibdi, lekin git'da kuzatilyapti. Hozir unda maxfiy kalit yo'q, lekin kelajakda tushib qolmasligi uchun git'dan chiqarib, `.env.example` qo'shish kerak | loyiha ildizi |
| 11 | `README.md` Vite shablonining standart matni | loyiha ildizi |
