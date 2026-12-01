# Ro'yxatdan o'tish, kirish va Google orqali kirish — backend shartnomasi

Frontend fayllari:

- [src/components/authentication/auth.js](../src/components/authentication/auth.js) — barcha auth so'rovlari
- [src/components/authentication/GoogleSignInButton.jsx](../src/components/authentication/GoogleSignInButton.jsx) — Google tugmasi
- [src/pages/auth/login/Login.jsx](../src/pages/auth/login/Login.jsx), [src/pages/auth/register/Register.jsx](../src/pages/auth/register/Register.jsx)
- [src/context/AuthContext.jsx](../src/context/AuthContext.jsx) — tokenlarni saqlash va yangilash

Barcha so'rovlar **`VITE_BASE_URL`** (`https://ktri.uz/api`) ga boradi. Avval login `kasb-edu.uz/api` ga,
register esa `ktri.uz/api` ga borardi, ya'ni bir saytda ro'yxatdan o'tgan foydalanuvchi boshqa saytda kira olmasdi.
Endi ikkalasi bitta backendda.

Har bir so'rovda `Accept-Language: uz|ru|en` header'i bor. Xato matnlari shu tilda qaytsa, frontend ularni to'g'ridan-to'g'ri ko'rsatadi.

## Endpointlar

| Metod | Yo'l | Auth | Vazifasi |
|---|---|---|---|
| POST | `/register/ordinary/` | — | Email + parol bilan ro'yxatdan o'tish |
| POST | `/login/` | — | Email + parol bilan kirish → JWT |
| POST | `/login/refresh/` | — | Access tokenni yangilash |
| POST | `/auth/google/` | — | **Yangi.** Google ID token → JWT |
| GET | `/user-data/` | Bearer | Joriy foydalanuvchi (allaqachon bor) |

### `POST /register/ordinary/`

`multipart/form-data`:

| Maydon | Turi | Majburiy |
|---|---|---|
| `first_name` | string | ha |
| `last_name` | string | ha |
| `email` | string | ha, unikal (registrga sezgir emas) |
| `image` | fayl (rasm) | ha (frontendda majburiy) |
| `password` | string | ha, Django password validatorlari |
| `password2` | string | ha, `password` bilan teng |
| `user_roles` | string | frontend doim `ordinary_user` yuboradi |

- **201** — `{ "email", "email_sent", "resend_after" }`. Ro'yxatdan o'tgandan keyin email kod bilan tasdiqlanadi,
  to'liq tavsif: [auth-email-backend.md](auth-email-backend.md#21-post-registerordinary).
- **400** — DRF formatida maydon xatolari, masalan:
  ```json
  { "email": ["Bu email bilan foydalanuvchi mavjud."], "password": ["Parol juda qisqa."] }
  ```
  Frontend barcha matnlarni yig'ib, har birini toast qilib ko'rsatadi (`detail`, `non_field_errors` ham).

> ⚠️ `user_roles` ni klientdan qabul qilmang — serverda doim `ordinary_user` qo'ying. Aks holda kimdir
> `user_roles=metodist` yuborib, o'ziga rol berib oladi.

### `POST /login/`

```json
{ "email": "user@mail.com", "password": "..." }
```

- **200** — `{ "access": "<jwt>", "refresh": "<jwt>" }`
- **401** (yoki 400) — noto'g'ri email/parol. Frontend "Email yoki parol noto'g'ri" deb chiqaradi.
- Boshqa status — tanadagi xato matni (yoki umumiy "Serverda xatolik") ko'rsatiladi.

### `POST /login/refresh/`

```json
{ "refresh": "<jwt>" }
```

- **200** — `{ "access": "<jwt>" }` yoki `ROTATE_REFRESH_TOKENS=True` bo'lsa `{ "access": "...", "refresh": "..." }`.
  Frontend ikkala holatni ham qo'llab-quvvatlaydi.

### `POST /auth/google/` — yangi

Frontend Google Identity Services orqali foydalanuvchidan **ID token** (JWT, `credential`) oladi va uni shu yerga yuboradi:

```json
{ "credential": "eyJhbGciOiJSUzI1NiIs..." }
```

Backend:

1. Tokenni Google kalitlari bilan **tekshiradi** (`google-auth` kutubxonasi): imzo, muddat, `iss`,
   va `aud == GOOGLE_CLIENT_ID`.
2. `email_verified` `true` bo'lishi shart.
3. Foydalanuvchini `google_sub` (Google'dagi doimiy ID) bo'yicha qidiradi. Topilmasa, email bo'yicha qidiradi
   va hisobga `google_sub` ni bog'laydi. U ham topilmasa, yangi `ordinary_user` yaratadi
   (parolsiz: `set_unusable_password()`).
4. Oddiy logindagi kabi JWT juftligini qaytaradi.

Javoblar:

- **200** — `{ "access": "...", "refresh": "...", "created": true|false }`
- **400** — `{ "detail": "Google token yaroqsiz" }` (muddati o'tgan, boshqa client ID, imzo xato)
- **403** — `{ "detail": "Hisob bloklangan" }` (`is_active=False`)

Frontend `detail` matnini toast qilib ko'rsatadi.

## Google Cloud sozlamasi (bir marta)

1. <https://console.cloud.google.com/> → loyiha yarating yoki tanlang.
2. **APIs & Services → OAuth consent screen**: User type — *External*. Ilova nomi, logo, support email,
   *Authorized domains* ga `ktri.uz` ni kiriting. Scope'lar: `openid`, `email`, `profile` (standart, tekshiruv talab qilinmaydi).
   Tayyor bo'lgach, **Publish app** (aks holda faqat test foydalanuvchilar kira oladi).
3. **Credentials → Create credentials → OAuth client ID → Web application**:
   - *Authorized JavaScript origins*:
     - `https://ktri.uz`
     - `https://www.ktri.uz` (agar ishlatilsa)
     - `http://localhost:5173` va `http://localhost` (lokal ishlab chiqish uchun; localhost'da ikkalasi ham kerak)
   - *Authorized redirect URIs* — **bo'sh qoldiring** (popup rejimi redirect ishlatmaydi).
4. Hosil bo'lgan **Client ID** (`xxxx.apps.googleusercontent.com`):
   - frontend `.env`: `VITE_GOOGLE_CLIENT_ID = "xxxx.apps.googleusercontent.com"`
   - backend muhiti: `GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com`

   **Client secret kerak emas** — ID tokenni tekshirish faqat Client ID bilan bo'ladi. Secret'ni hech qayerga yozmang.

`VITE_GOOGLE_CLIENT_ID` bo'sh bo'lsa, Login/Register sahifalarida Google tugmasi umuman ko'rinmaydi. Shuning uchun
backend tayyor bo'lmasdan frontendni deploy qilish xavfsiz.

## Django implementatsiyasi (DRF + simplejwt)

Hozirgi `/login/` va `/login/refresh/` javob formatlari `djangorestframework-simplejwt` niki, quyidagi kod shunga mos.

```bash
pip install google-auth requests
```

### Model

Foydalanuvchi modeliga Google ID uchun maydon qo'shing (model nomi loyihangizdagiga moslang):

```python
# accounts/models.py  (mavjud User modelingizga)
google_sub = models.CharField(max_length=64, unique=True, null=True, blank=True, db_index=True)
```

```bash
python manage.py makemigrations && python manage.py migrate
```

### settings.py

```python
import os
from datetime import timedelta

GOOGLE_CLIENT_ID = os.environ["GOOGLE_CLIENT_ID"]

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,          # frontend yangi refresh'ni saqlaydi
    "BLACKLIST_AFTER_ROTATION": True,       # INSTALLED_APPS ga 'rest_framework_simplejwt.token_blacklist'
    "UPDATE_LAST_LOGIN": True,
}

# Login va Google endpointlariga brute-force'dan himoya
REST_FRAMEWORK = {
    # ... mavjud sozlamalar
    "DEFAULT_THROTTLE_RATES": {
        "auth": "10/min",
    },
}

CORS_ALLOWED_ORIGINS = [
    "https://ktri.uz",
    "http://localhost:5173",
]
```

Agar serverda (nginx yoki Django `SECURE_CROSS_ORIGIN_OPENER_POLICY`) `Cross-Origin-Opener-Policy: same-origin`
o'rnatilgan bo'lsa, Google popup oynasi ishlamaydi. **Frontend sahifalari** uchun uni
`same-origin-allow-popups` qiling (yoki umuman qo'ymang):

```python
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin-allow-popups"
```

### views.py

```python
# accounts/views_google.py
import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.utils.translation import gettext as _
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

logger = logging.getLogger(__name__)
User = get_user_model()
_google_request = google_requests.Request()  # Google ochiq kalitlarini keshlaydi


class EmailLinkedElsewhere(Exception):
    pass


class AuthThrottle(AnonRateThrottle):
    scope = "auth"


def _tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


class GoogleLoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]

    def post(self, request):
        credential = request.data.get("credential")
        if not credential or not isinstance(credential, str):
            return Response({"detail": _("Google token yuborilmadi")}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # imzo, muddat (exp), iss va aud == GOOGLE_CLIENT_ID ni tekshiradi
            info = id_token.verify_oauth2_token(
                credential, _google_request, settings.GOOGLE_CLIENT_ID, clock_skew_in_seconds=10
            )
        except ValueError as exc:
            logger.info("Google token rad etildi: %s", exc)
            return Response({"detail": _("Google token yaroqsiz")}, status=status.HTTP_400_BAD_REQUEST)

        if not info.get("email_verified"):
            return Response({"detail": _("Google email tasdiqlanmagan")}, status=status.HTTP_400_BAD_REQUEST)

        sub = info["sub"]
        email = info["email"].lower()

        try:
            user, created = self._get_or_create_user(sub, email, info)
        except EmailLinkedElsewhere:
            return Response(
                {"detail": _("Bu email boshqa Google hisobga bog'langan")}, status=status.HTTP_400_BAD_REQUEST
            )
        except IntegrityError:
            # bir vaqtda kelgan ikki so'rov — ikkinchisi tayyor userni oladi
            user, created = User.objects.get(google_sub=sub), False

        if not user.is_active:
            return Response({"detail": _("Hisob bloklangan")}, status=status.HTTP_403_FORBIDDEN)

        return Response({**_tokens_for(user), "created": created})

    @transaction.atomic
    def _get_or_create_user(self, sub, email, info):
        user = User.objects.filter(google_sub=sub).first()
        if user:
            return user, False

        # Email bilan avval ro'yxatdan o'tgan hisobga Google'ni bog'lash.
        # Xavfsiz, chunki Google email_verified=True ni tasdiqladi.
        user = User.objects.select_for_update().filter(email__iexact=email).first()
        if user:
            if user.google_sub and user.google_sub != sub:
                # email boshqa Google hisobga bog'langan — bunday holat juda kam
                raise EmailLinkedElsewhere()
            if not user.email_verified:
                # tasdiqlanmagan hisobni email egasi emas, boshqa odam ochgan bo'lishi mumkin —
                # u o'z paroli bilan keyin kirib olmasligi uchun parol bekor qilinadi
                user.set_unusable_password()
                user.email_verified = True
            user.google_sub = sub
            user.save()
            return user, False

        user = User(
            email=email,
            first_name=info.get("given_name", "")[:150],
            last_name=info.get("family_name", "")[:150],
            google_sub=sub,
            user_roles="ordinary_user",
            email_verified=True,   # Google email'ni tasdiqlagan (auth-email-backend.md)
        )
        # Agar USERNAME_FIELD 'username' bo'lsa: user.username = email
        user.set_unusable_password()
        user.save()
        # Ixtiyoriy: info.get("picture") dan profil rasmini yuklab olib, user.image ga saqlash
        return user, True
```

### urls.py

```python
from accounts.views_google import GoogleLoginView

urlpatterns = [
    # ... mavjudlari: register/ordinary/, login/, login/refresh/, user-data/
    path("auth/google/", GoogleLoginView.as_view()),
]
```

### Mavjud endpointlarga tavsiyalar

- `/login/` va `/register/ordinary/` ga ham `throttle_classes = [AuthThrottle]` qo'shing.
- `/login/` da email'ni registrga sezgir qilmasdan tekshiring (`email__iexact`). Aks holda `User@mail.com`
  bilan ro'yxatdan o'tgan foydalanuvchi `user@mail.com` bilan kira olmaydi.
- Google orqali yaratilgan hisobda parol yo'q (`has_usable_password() == False`). `/login/` bunday hisob
  uchun 401 qaytaradi, bu to'g'ri. Foydalanuvchi parol qo'ymoqchi bo'lsa, "Parolni tiklash" orqali qo'yadi.

## Ro'yxatdan o'tish, email tasdiqlash va parolni tiklash

Bu oqimlar (email kodlari, Gmail SMTP, kodsiz parol tiklash muammosini yopish) alohida hujjatda:
[auth-email-backend.md](auth-email-backend.md).

## Tekshirish ro'yxati

- [ ] Google Cloud'da OAuth client yaratildi, origin'lar qo'shildi, consent screen *Published*
- [ ] Backend: `GOOGLE_CLIENT_ID` muhit o'zgaruvchisi, `google_sub` migratsiyasi, `/auth/google/` endpointi
- [ ] Frontend: `.env` da `VITE_GOOGLE_CLIENT_ID` to'ldirildi, `npm run build`
- [ ] Yangi Google hisob bilan kirish → `created: true`, `/user-data/` foydalanuvchini qaytaradi
- [ ] Avval email+parol bilan ro'yxatdan o'tgan email bilan Google orqali kirish → o'sha hisobga kiradi
- [ ] Noto'g'ri parol → 401, frontendda "Email yoki parol noto'g'ri"
- [ ] `user_roles=metodist` yuborib ro'yxatdan o'tish → rol baribir `ordinary_user`
- [ ] Google orqali yaratilgan hisobda `email_verified=True`
- [ ] Tasdiqlanmagan (parolli) hisobga Google bog'langanda eski parol endi ishlamaydi
