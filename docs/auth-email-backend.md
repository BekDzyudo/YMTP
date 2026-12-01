# Ro'yxatdan o'tish, email tasdiqlash va parolni tiklash — backend topshirig'i

Bu hujjat **backend dasturchi** uchun. Unda nima qilish kerakligi va tayyor Django kodi bor.
Google orqali kirish alohida hujjatda: [auth-backend.md](auth-backend.md).

Stek: Django + DRF + `djangorestframework-simplejwt` (hozirgi `/login/` va `/login/refresh/` shunda ishlaydi).
Kod namunalarida ilova nomi `accounts`, foydalanuvchi modeli `accounts.User`. O'zingizdagi nomlarga moslang.

---

## 1. Nima o'zgaradi va nima uchun

**Hozirgi holat:**

- Ro'yxatdan o'tgan foydalanuvchi email'i tekshirilmaydi. Istalgan odam birovning email'i bilan hisob ochishi mumkin.
- Parolni tiklash `POST /email-verify/ {email}` → `POST /password-reset/ {email, password}` orqali ishlaydi.
  Ikkinchi qadamda **kod yo'q**. Agar backend shu ikki maydon bilan parolni almashtirsa, **istalgan odam istalgan
  foydalanuvchining parolini o'zgartira oladi**. Bu eng shoshilinch muammo.

**Yangi holat:**

1. **Ro'yxatdan o'tish** → hisob yaratiladi, lekin `email_verified = False`. Email'ga 6 xonali kod boradi.
2. **Email tasdiqlash** → foydalanuvchi kodni saytga kiritadi → `email_verified = True` va darhol tizimga kiradi (JWT qaytadi).
3. **Login** → email tasdiqlanmagan bo'lsa `403 email_not_verified`. Frontend tasdiqlash sahifasiga yo'naltiradi.
4. **Parolni tiklash** → email kiritiladi → kod boradi → kod + yangi parol → parol o'zgaradi, eski sessiyalar bekor qilinadi.

Kod havola (link) emas, **6 xonali raqam**. Foydalanuvchi saytdan chiqmaydi, telefonda email ochsa ham kodni ko'chirib yozishi oson.

---

## 2. Endpointlar (shartnoma)

Barcha so'rovlar `https://ktri.uz/api` ostida. Har bir so'rovda `Accept-Language: uz | ru | en` keladi.

| Metod | Yo'l | Tana | Muvaffaqiyatli javob |
|---|---|---|---|
| POST | `/register/ordinary/` | multipart: `first_name, last_name, email, image, password, password2` | `201` |
| POST | `/auth/email/verify/` | `{email, code}` | `200 {access, refresh}` |
| POST | `/auth/email/resend/` | `{email}` | `200` |
| POST | `/login/` | `{email, password}` | `200 {access, refresh}` |
| POST | `/auth/password/forgot/` | `{email}` | `200` (doim) |
| POST | `/auth/password/reset/` | `{email, code, password, password2}` | `200` |

Eski `/email-verify/` va `/password-reset/` **frontend yangisiga o'tgan kuni o'chiriladi** (8-bo'lim).

### Xato formati

Frontend xato matnlarini o'zi tarjima qiladi ([backend-i18n.md](backend-i18n.md)), shuning uchun har bir
"biznes" xatoda mashina o'qiydigan **`code`** bo'lishi shart. `detail` esa zaxira matn sifatida keladi:

```json
{ "code": "invalid_code", "detail": "Kod noto'g'ri" }
```

Maydon validatsiyasi xatolari odatdagi DRF formatida keladi (frontend ularni to'g'ridan-to'g'ri ko'rsatadi):

```json
{ "email": ["Bu email bilan foydalanuvchi mavjud"], "password": ["Parol juda oddiy"] }
```

| `code` | HTTP | Qachon |
|---|---|---|
| `email_not_verified` | 403 | Login: parol to'g'ri, lekin email tasdiqlanmagan |
| `invalid_code` | 400 | Kod noto'g'ri, yoki bunday email/kod yo'q |
| `code_expired` | 400 | Kod muddati o'tgan (10 daqiqa) |
| `too_many_attempts` | 400 | Bitta kodga 5 marta xato kiritilgan, yangi kod so'rash kerak |
| `resend_cooldown` | 429 | Oldingi koddan 60 soniya o'tmagan. `retry_after` (soniya) qo'shiladi |
| `too_many_requests` | 429 | 1 soatda 5 tadan ko'p kod so'ralgan. `retry_after` qo'shiladi |
| `already_verified` | 400 | Email allaqachon tasdiqlangan, login qilish kerak |
| `email_send_failed` | 503 | SMTP xatosi, kod yuborilmadi |

### 2.1. `POST /register/ordinary/`

`multipart/form-data`:

| Maydon | Qoida |
|---|---|
| `first_name`, `last_name` | majburiy, ≤150 belgi |
| `email` | majburiy, kichik harfga o'tkaziladi. Shu email bilan **tasdiqlangan** hisob bo'lsa → 400 |
| `image` | majburiy rasm, ≤5 MB, jpg/png/webp |
| `password`, `password2` | teng bo'lishi kerak, Django `AUTH_PASSWORD_VALIDATORS` dan o'tishi kerak |
| `user_roles` | frontend `ordinary_user` yuboradi, lekin **backend uni e'tiborsiz qoldiradi** va o'zi `ordinary_user` qo'yadi |

Shu email bilan **tasdiqlanmagan** hisob bo'lsa, u o'chirilib, yangisi yaratiladi. Aks holda kimdir sizning
email'ingiz bilan ro'yxatdan o'tib, tasdiqlamay tashlab ketsa, siz umuman ro'yxatdan o'ta olmay qolasiz.

Javob — `201`:

```json
{ "email": "user@mail.com", "email_sent": true, "resend_after": 60 }
```

`email_sent: false` bo'lsa (SMTP ishlamadi), hisob baribir yaratilgan bo'ladi. Frontend tasdiqlash sahifasiga
o'tadi va "Kodni qayta yuborish" tugmasini ko'rsatadi.

### 2.2. `POST /auth/email/verify/`

```json
{ "email": "user@mail.com", "code": "482913" }
```

- `200` → `{ "access": "...", "refresh": "..." }`. Foydalanuvchi darhol tizimga kiradi.
- `400` → `invalid_code` / `code_expired` / `too_many_attempts` / `already_verified`

Email mavjud bo'lmasa ham `invalid_code` qaytadi (email bazada bor-yo'qligi oshkor bo'lmasligi uchun).

### 2.3. `POST /auth/email/resend/`

```json
{ "email": "user@mail.com" }
```

- `200` → `{ "resend_after": 60 }`. Email bazada yo'q yoki allaqachon tasdiqlangan bo'lsa ham **xuddi shu javob** qaytadi.
- `429` → `resend_cooldown` / `too_many_requests` (`retry_after` bilan)
- `503` → `email_send_failed`

### 2.4. `POST /login/` (mavjud endpoint, o'zgaradi)

- Email kichik harfga o'tkazilib tekshiriladi.
- Parol to'g'ri, lekin `email_verified = False` → `403`:
  ```json
  { "code": "email_not_verified", "detail": "Email tasdiqlanmagan" }
  ```
- Qolgani avvalgidek: `200 {access, refresh}`, noto'g'ri parol → `401`.

### 2.5. `POST /auth/password/forgot/`

```json
{ "email": "user@mail.com" }
```

Javob **har doim** `200 { "resend_after": 60 }`, email bazada bo'lmasa ham. Aks holda bu endpoint orqali
qaysi email ro'yxatdan o'tganini bilib olish mumkin bo'ladi.

Google orqali ro'yxatdan o'tgan (paroli yo'q) foydalanuvchi ham shu yo'l bilan parol o'rnatishi mumkin.

### 2.6. `POST /auth/password/reset/`

```json
{ "email": "user@mail.com", "code": "482913", "password": "...", "password2": "..." }
```

- `200` → `{ "detail": "Parol o'zgartirildi" }`
- `400` → parol validatsiyasi (`{"password": [...]}`), yoki `invalid_code` / `code_expired` / `too_many_attempts`

Muvaffaqiyatli bo'lganda:

- parol o'zgaradi;
- `email_verified = True` bo'ladi (foydalanuvchi email'ga egaligini isbotladi);
- foydalanuvchining **barcha refresh tokenlari bekor qilinadi** (boshqa qurilmalardagi sessiyalar chiqib ketadi).

Parol avval tekshiriladi, keyin kod. Shunda parol zaif bo'lsa, kod "yonib ketmaydi".

---

## 3. Kod qoidalari

| Qoida | Qiymat |
|---|---|
| Uzunlik | 6 raqam, `secrets` bilan tasodifiy |
| Saqlash | faqat HMAC-SHA256 hash (bazada ochiq kod yo'q) |
| Amal qilish muddati | 10 daqiqa |
| Bitta kodga urinishlar | 5 ta, keyin kod bekor |
| Qayta yuborish oralig'i | 60 soniya |
| Bir soatda maksimum | 5 ta kod (har bir maqsad uchun alohida) |
| Yangi kod yuborilganda | shu maqsaddagi eski kodlar bekor qilinadi |

Bu cheklovlar bilan kodni tanlab topish ehtimoli soatiga 25/1 000 000 dan oshmaydi.

---

## 4. Gmail orqali email yuborish

### 4.1. Gmail hisobini tayyorlash

1. Alohida Gmail hisob oching, masalan `ktri.noreply@gmail.com`. Shaxsiy pochtani ishlatmang.
2. <https://myaccount.google.com/security> → **2-Step Verification** ni yoqing (App Password usiz chiqmaydi).
3. <https://myaccount.google.com/apppasswords> → nom: `ktri-backend` → **Create**.
   16 belgili parol chiqadi (`abcd efgh ijkl mnop`). Uni bo'sh joylarsiz saqlang. **Bu Gmail'ning asosiy paroli emas.**
4. Server muhitiga yozing (kodga yoki git'ga emas):
   ```bash
   EMAIL_HOST_USER=ktri.noreply@gmail.com
   EMAIL_HOST_PASSWORD=abcdefghijklmnop
   ```

### 4.2. settings.py

```python
import os

EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = "smtp.gmail.com"
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ["EMAIL_HOST_USER"]
EMAIL_HOST_PASSWORD = os.environ["EMAIL_HOST_PASSWORD"]
DEFAULT_FROM_EMAIL = f"KTRI <{EMAIL_HOST_USER}>"   # Gmail From manzilini baribir shu hisobga almashtiradi
EMAIL_TIMEOUT = 15

# Lokal ishlab chiqishda email terminalga chiqadi:
# EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
```

Tekshirish:

```bash
python manage.py shell -c "from django.core.mail import send_mail; print(send_mail('Test', 'Salom', None, ['siz@mail.com']))"
# 1 chiqsa — ishlaydi
```

### 4.3. Gmail cheklovlari

- Bepul Gmail: kuniga **~500 ta** xat. Oshsa, Google hisobni 24 soatga bloklaydi.
- Google Workspace: kuniga ~2 000 ta.
- Foydalanuvchilar ko'paysa yoki xatlar "Spam"ga tusha boshlasa, `noreply@ktri.uz` domen pochtasiga o'ting
  (Workspace, Yandex 360, Mailgun, Amazon SES) va domen uchun SPF/DKIM yozuvlarini sozlang.
  Kodda faqat `EMAIL_HOST*` sozlamalari o'zgaradi.

---

## 5. Django kodi

### 5.1. Model o'zgarishlari

```python
# accounts/models.py
from django.conf import settings
from django.db import models


class User(AbstractUser):   # MAVJUD modelingiz — faqat shu maydonni qo'shing
    # ...
    email_verified = models.BooleanField(default=False)


class EmailCode(models.Model):
    class Purpose(models.TextChoices):
        VERIFY = "verify", "Email tasdiqlash"
        RESET = "reset", "Parolni tiklash"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="email_codes")
    purpose = models.CharField(max_length=10, choices=Purpose.choices)
    code_hash = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    used_at = models.DateTimeField(null=True, blank=True)   # ishlatilgan yoki bekor qilingan

    class Meta:
        indexes = [models.Index(fields=["user", "purpose", "-created_at"])]
```

### 5.2. Migratsiya — ⚠️ mavjud foydalanuvchilarni bloklab qo'ymang

`email_verified` `False` bilan qo'shiladi. Agar shunday qoldirilsa, **hozirgi barcha foydalanuvchilar login qila
olmay qoladi**. Migratsiyaga ularni tasdiqlangan deb belgilaydigan qadam qo'shing:

```bash
python manage.py makemigrations accounts
```

Hosil bo'lgan migratsiya fayliga, `AddField(email_verified)` dan keyin:

```python
def mark_existing_verified(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    User.objects.update(email_verified=True)


class Migration(migrations.Migration):
    # ...
    operations = [
        # ... avtomatik yaratilgan AddField / CreateModel ...
        migrations.RunPython(mark_existing_verified, migrations.RunPython.noop),
    ]
```

### 5.3. Kod yaratish, tekshirish va email yuborish

```python
# accounts/email_codes.py
import hashlib
import hmac
import logging
import math
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.db import transaction
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.translation import get_language

from .models import EmailCode

logger = logging.getLogger(__name__)

CODE_TTL = timedelta(minutes=10)
MAX_ATTEMPTS = 5
RESEND_COOLDOWN = timedelta(seconds=60)
MAX_PER_HOUR = 5


class CodeError(Exception):
    def __init__(self, code, detail, status=400, retry_after=None):
        super().__init__(detail)
        self.code, self.detail, self.status, self.retry_after = code, detail, status, retry_after

    def as_response_data(self):
        data = {"code": self.code, "detail": self.detail}
        if self.retry_after is not None:
            data["retry_after"] = self.retry_after
        return data


def _hash(code: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode(), code.encode(), hashlib.sha256).hexdigest()


def issue_code(user, purpose):
    """Yangi kod yaratadi va email'ga yuboradi. Cheklovdan oshsa CodeError, SMTP xatosida Exception."""
    now = timezone.now()
    last_hour = EmailCode.objects.filter(user=user, purpose=purpose, created_at__gte=now - timedelta(hours=1))

    last = last_hour.order_by("-created_at").first()
    if last and now - last.created_at < RESEND_COOLDOWN:
        wait = math.ceil((RESEND_COOLDOWN - (now - last.created_at)).total_seconds())
        raise CodeError("resend_cooldown", "Kodni qayta so'rashdan oldin kuting", 429, retry_after=wait)
    if last_hour.count() >= MAX_PER_HOUR:
        oldest = last_hour.order_by("created_at").first()
        wait = math.ceil((oldest.created_at + timedelta(hours=1) - now).total_seconds())
        raise CodeError("too_many_requests", "Juda ko'p urinish. Keyinroq urinib ko'ring", 429, retry_after=wait)

    code = f"{secrets.randbelow(1_000_000):06d}"
    with transaction.atomic():
        EmailCode.objects.filter(user=user, purpose=purpose, used_at__isnull=True).update(used_at=now)
        EmailCode.objects.create(user=user, purpose=purpose, code_hash=_hash(code), expires_at=now + CODE_TTL)

    send_code_email(user, purpose, code)


def check_code(user, purpose, code):
    """Kodni tekshiradi va ishlatilgan deb belgilaydi. Xato bo'lsa CodeError."""
    now = timezone.now()
    code = (code or "").strip()
    error = None

    with transaction.atomic():
        ec = (
            EmailCode.objects.select_for_update()
            .filter(user=user, purpose=purpose, used_at__isnull=True)
            .order_by("-created_at")
            .first()
        )
        if ec is None:
            error = CodeError("invalid_code", "Kod noto'g'ri")
        elif ec.expires_at < now:
            error = CodeError("code_expired", "Kod muddati o'tgan. Yangi kod so'rang")
        elif ec.attempts >= MAX_ATTEMPTS:
            error = CodeError("too_many_attempts", "Urinishlar tugadi. Yangi kod so'rang")
        elif not hmac.compare_digest(ec.code_hash, _hash(code)):
            ec.attempts += 1
            ec.save(update_fields=["attempts"])
            error = CodeError("invalid_code", "Kod noto'g'ri")
        else:
            ec.used_at = now
            ec.save(update_fields=["used_at"])

    # exception tranzaksiyadan TASHQARIDA ko'tariladi, aks holda attempts++ rollback bo'lib ketadi
    if error:
        raise error


# ---------- email matnlari ----------
# Interfeysdagi o'zbekcha matnlar sayt alifbosida (ş, ç, ö, ğ) yozilgan. Xatlar ham shunga moslangan.

TEXTS = {
    "verify": {
        "uz": {"subject": "{code} — tasdiqlaş kodi", "title": "Elektron poçtangizni tasdiqlang",
               "intro": "Röyxatdan ötişni yakunlaş uçun quyidagi kodni saytga kiriting:"},
        "ru": {"subject": "{code} — код подтверждения", "title": "Подтвердите электронную почту",
               "intro": "Чтобы завершить регистрацию, введите этот код на сайте:"},
        "en": {"subject": "{code} — verification code", "title": "Confirm your email",
               "intro": "To finish signing up, enter this code on the website:"},
    },
    "reset": {
        "uz": {"subject": "{code} — parolni tiklaş kodi", "title": "Parolni tiklaş",
               "intro": "Parolni tiklaş uçun quyidagi kodni saytga kiriting:"},
        "ru": {"subject": "{code} — код восстановления пароля", "title": "Восстановление пароля",
               "intro": "Чтобы восстановить пароль, введите этот код на сайте:"},
        "en": {"subject": "{code} — password reset code", "title": "Reset your password",
               "intro": "To reset your password, enter this code on the website:"},
    },
    "common": {
        "uz": {"hello": "Assalomu alaykum, {name}!", "hello_anon": "Assalomu alaykum!",
               "expires": "Kod {minutes} daqiqa amal qiladi.",
               "ignore": "Agar bu siz bölmasangiz, uşbu xatni e'tiborsiz qoldiring.",
               "org": "Kasbiy ta'limni rivojlantiriş instituti"},
        "ru": {"hello": "Здравствуйте, {name}!", "hello_anon": "Здравствуйте!",
               "expires": "Код действует {minutes} минут.",
               "ignore": "Если это были не вы, просто проигнорируйте это письмо.",
               "org": "Институт развития профессионального образования"},
        "en": {"hello": "Hello, {name}!", "hello_anon": "Hello!",
               "expires": "The code is valid for {minutes} minutes.",
               "ignore": "If this wasn't you, you can ignore this email.",
               "org": "Institute for the Development of Vocational Education"},
    },
}


def send_code_email(user, purpose, code):
    lang = (get_language() or "uz")[:2]   # LocaleMiddleware Accept-Language dan o'rnatadi
    if lang not in ("uz", "ru", "en"):
        lang = "uz"
    t = {**TEXTS["common"][lang], **TEXTS[purpose][lang]}
    minutes = int(CODE_TTL.total_seconds() // 60)
    name = (user.first_name or "").strip()

    ctx = {
        "lang": lang,
        "title": t["title"],
        "hello": t["hello"].format(name=name) if name else t["hello_anon"],
        "intro": t["intro"],
        "code": code,
        "expires": t["expires"].format(minutes=minutes),
        "ignore": t["ignore"],
        "org": t["org"],
    }
    text = "\n\n".join([ctx["hello"], ctx["intro"], code, ctx["expires"], ctx["ignore"], "— " + ctx["org"]])
    html = render_to_string("emails/code.html", ctx)

    msg = EmailMultiAlternatives(t["subject"].format(code=code), text, settings.DEFAULT_FROM_EMAIL, [user.email])
    msg.attach_alternative(html, "text/html")
    msg.send(fail_silently=False)
```

Gmail SMTP orqali yuborish 1–3 soniya oladi va bu so'rov ichida bajariladi. Loyihada Celery bo'lsa,
`send_code_email` ni Celery task qilib chaqirgan ma'qul.

### 5.4. Email shabloni

```html
<!-- accounts/templates/emails/code.html -->
<!doctype html>
<html lang="{{ lang }}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{{ title }}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
             style="max-width:480px;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr><td style="background:#0B2B4E;padding:20px 24px;text-align:center;">
          <img src="https://ktri.uz/new_logo_white_2026.png" alt="KTRI" width="64" height="64" style="display:inline-block;">
        </td></tr>
        <tr><td style="padding:28px 24px 8px;">
          <h1 style="margin:0 0 16px;font-size:20px;color:#0B2B4E;">{{ title }}</h1>
          <p style="margin:0 0 8px;font-size:15px;">{{ hello }}</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">{{ intro }}</p>
          <div style="text-align:center;margin:0 0 20px;">
            <span style="display:inline-block;padding:14px 24px;border:2px solid #D4A017;border-radius:10px;
                         font-size:32px;font-weight:bold;letter-spacing:8px;color:#0B2B4E;font-family:'Courier New',monospace;">{{ code }}</span>
          </div>
          <p style="margin:0 0 8px;font-size:14px;color:#4b5563;">{{ expires }}</p>
          <p style="margin:0 0 24px;font-size:13px;color:#6b7280;">{{ ignore }}</p>
        </td></tr>
        <tr><td style="padding:16px 24px;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;text-align:center;">
          {{ org }} · <a href="https://ktri.uz" style="color:#9ca3af;">ktri.uz</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
```

`settings.TEMPLATES` da `APP_DIRS: True` bo'lsa, shablon `accounts/templates/` dan avtomatik topiladi.

### 5.5. Serializerlar

```python
# accounts/serializers_auth.py
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import exceptions, serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

MAX_IMAGE_SIZE = 5 * 1024 * 1024
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}


def _check_password(password, user):
    try:
        validate_password(password, user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError({"password": list(exc.messages)})


class RegisterSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    image = serializers.ImageField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    password2 = serializers.CharField(write_only=True, trim_whitespace=False)
    # user_roles ataylab yo'q — klient yuborsa ham e'tiborga olinmaydi

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value, email_verified=True).exists():
            raise serializers.ValidationError("Bu email bilan foydalanuvchi mavjud")
        return value

    def validate_image(self, f):
        if f.size > MAX_IMAGE_SIZE:
            raise serializers.ValidationError("Rasm hajmi 5 MB dan oshmasin")
        if getattr(f, "content_type", None) not in ALLOWED_IMAGE_TYPES:
            raise serializers.ValidationError("Faqat JPG, PNG yoki WEBP")
        return f

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": ["Parollar mos emas"]})
        stub = User(email=attrs["email"], first_name=attrs["first_name"], last_name=attrs["last_name"])
        _check_password(attrs["password"], stub)
        return attrs

    def create(self, data):
        # shu email bilan tasdiqlanmagan eski hisob bo'lsa — o'chiriladi
        User.objects.filter(email__iexact=data["email"], email_verified=False).delete()
        user = User(
            email=data["email"],
            first_name=data["first_name"],
            last_name=data["last_name"],
            image=data["image"],
            user_roles="ordinary_user",
            email_verified=False,
        )
        # USERNAME_FIELD "username" bo'lsa: user.username = data["email"]
        user.set_password(data["password"])
        user.save()
        return user


class EmailCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(r"^\s*\d{6}\s*$", error_messages={"invalid": "Kod 6 ta raqamdan iborat"})

    def validate_email(self, value):
        return value.strip().lower()


class EmailOnlySerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()


class ResetPasswordSerializer(EmailCodeSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    password2 = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": ["Parollar mos emas"]})
        user = User.objects.filter(email__iexact=attrs["email"]).first()
        _check_password(attrs["password"], user or User(email=attrs["email"]))
        attrs["user"] = user
        return attrs


class EmailNotVerified(exceptions.APIException):
    status_code = 403
    default_detail = {"code": "email_not_verified", "detail": "Email tasdiqlanmagan"}


class LoginSerializer(TokenObtainPairSerializer):
    """/login/ uchun: email registrga sezgir emas + tasdiqlanmagan email'ni to'xtatadi."""

    def validate(self, attrs):
        field = self.username_field
        attrs[field] = (attrs.get(field) or "").strip().lower()
        data = super().validate(attrs)   # noto'g'ri parol → 401
        if not getattr(self.user, "email_verified", True):
            raise EmailNotVerified()
        return data
```

### 5.6. View'lar

```python
# accounts/views_auth.py
import logging

from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .email_codes import RESEND_COOLDOWN, CodeError, check_code, issue_code
from .models import EmailCode
from .serializers_auth import (
    EmailCodeSerializer, EmailOnlySerializer, LoginSerializer, RegisterSerializer, ResetPasswordSerializer,
)

logger = logging.getLogger(__name__)
User = get_user_model()
RESEND_AFTER = int(RESEND_COOLDOWN.total_seconds())


class AuthThrottle(AnonRateThrottle):
    scope = "auth"


class EmailThrottle(AnonRateThrottle):
    scope = "auth_email"


class PublicAPIView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]


def _tokens(user):
    refresh = RefreshToken.for_user(user)
    return {"access": str(refresh.access_token), "refresh": str(refresh)}


def _code_error(exc: CodeError):
    return Response(exc.as_response_data(), status=exc.status)


def _send_failed():
    return Response(
        {"code": "email_send_failed", "detail": "Email yuborib bo'lmadi. Keyinroq urinib ko'ring"},
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer
    throttle_classes = [AuthThrottle]


class RegisterView(PublicAPIView):
    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        with transaction.atomic():
            user = s.save()

        email_sent = True
        try:
            issue_code(user, EmailCode.Purpose.VERIFY)
        except Exception:
            logger.exception("Tasdiqlash kodi yuborilmadi: user=%s", user.pk)
            email_sent = False

        return Response(
            {"email": user.email, "email_sent": email_sent, "resend_after": RESEND_AFTER},
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(PublicAPIView):
    def post(self, request):
        s = EmailCodeSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=s.validated_data["email"]).first()

        if user is None:
            return _code_error(CodeError("invalid_code", "Kod noto'g'ri"))
        if user.email_verified:
            return _code_error(CodeError("already_verified", "Email allaqachon tasdiqlangan. Tizimga kiring"))

        try:
            check_code(user, EmailCode.Purpose.VERIFY, s.validated_data["code"])
        except CodeError as exc:
            return _code_error(exc)

        user.email_verified = True
        user.save(update_fields=["email_verified"])
        return Response(_tokens(user))


class ResendVerificationView(PublicAPIView):
    throttle_classes = [EmailThrottle]

    def post(self, request):
        s = EmailOnlySerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=s.validated_data["email"], email_verified=False).first()

        if user:   # yo'q yoki tasdiqlangan bo'lsa ham bir xil javob
            try:
                issue_code(user, EmailCode.Purpose.VERIFY)
            except CodeError as exc:
                return _code_error(exc)
            except Exception:
                logger.exception("Tasdiqlash kodi qayta yuborilmadi: user=%s", user.pk)
                return _send_failed()

        return Response({"resend_after": RESEND_AFTER})


class ForgotPasswordView(PublicAPIView):
    throttle_classes = [EmailThrottle]

    def post(self, request):
        s = EmailOnlySerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = User.objects.filter(email__iexact=s.validated_data["email"], is_active=True).first()

        if user:
            try:
                issue_code(user, EmailCode.Purpose.RESET)
            except CodeError:
                pass   # cheklov xatosini ham oshkor qilmaymiz — javob doim bir xil
            except Exception:
                logger.exception("Parol tiklash kodi yuborilmadi: user=%s", user.pk)

        return Response({"resend_after": RESEND_AFTER})


class ResetPasswordView(PublicAPIView):
    def post(self, request):
        s = ResetPasswordSerializer(data=request.data)
        s.is_valid(raise_exception=True)   # parol shu yerda tekshiriladi, kod hali ishlatilmaydi
        user = s.validated_data["user"]

        if user is None or not user.is_active:
            return _code_error(CodeError("invalid_code", "Kod noto'g'ri"))
        try:
            check_code(user, EmailCode.Purpose.RESET, s.validated_data["code"])
        except CodeError as exc:
            return _code_error(exc)

        with transaction.atomic():
            user.set_password(s.validated_data["password"])
            user.email_verified = True
            user.save(update_fields=["password", "email_verified"])
            for token in OutstandingToken.objects.filter(user=user):
                BlacklistedToken.objects.get_or_create(token=token)

        return Response({"detail": "Parol o'zgartirildi"})
```

### 5.7. URL'lar

```python
# urls.py (api/ ostida)
from accounts.views_auth import (
    ForgotPasswordView, LoginView, RegisterView, ResendVerificationView, ResetPasswordView, VerifyEmailView,
)

urlpatterns = [
    path("register/ordinary/", RegisterView.as_view()),       # mavjud yo'l — view almashtiriladi
    path("login/", LoginView.as_view()),                      # mavjud yo'l — view almashtiriladi
    path("auth/email/verify/", VerifyEmailView.as_view()),
    path("auth/email/resend/", ResendVerificationView.as_view()),
    path("auth/password/forgot/", ForgotPasswordView.as_view()),
    path("auth/password/reset/", ResetPasswordView.as_view()),
    # login/refresh/, user-data/, auth/google/ — o'zgarmaydi
]
```

### 5.8. settings.py — qolgan sozlamalar

```python
INSTALLED_APPS += ["rest_framework_simplejwt.token_blacklist"]   # parol tiklanganda sessiyalarni bekor qilish uchun

SIMPLE_JWT = {
    # ... mavjudlari
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
}

REST_FRAMEWORK = {
    # ... mavjudlari
    "DEFAULT_THROTTLE_RATES": {
        "auth": "10/min",        # login, register, verify, reset — IP bo'yicha
        "auth_email": "5/min",   # resend, forgot — email yuboradigan endpointlar
    },
    # ⚠️ nginx orqasida bo'lsa SHART: aks holda hamma foydalanuvchi bitta IP (127.0.0.1)
    # deb hisoblanadi va bitta odam limiti hammani bloklaydi
    "NUM_PROXIES": 1,
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# LocaleMiddleware yoqilgan bo'lishi kerak (backend-i18n.md, 3.1) — email tili shundan olinadi
```

`NUM_PROXIES` ishlashi uchun nginx `X-Forwarded-For` ni uzatishi kerak:

```nginx
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

```bash
python manage.py migrate   # token_blacklist jadvallari ham yaratiladi
```

### 5.9. Google orqali kirish bilan bog'liqlik

[auth-backend.md](auth-backend.md) dagi `GoogleLoginView` ga ikkita o'zgartirish kiriting:

1. Yangi foydalanuvchi yaratilganda `email_verified=True` qo'yilsin (Google email'ni tasdiqlagan).
2. Mavjud **tasdiqlanmagan** hisobga Google bog'lanayotganda, uning parolini o'chiring:

   ```python
   if user:
       if not user.email_verified:
           # bu hisobni email egasi emas, boshqa odam ochgan bo'lishi mumkin —
           # uning paroli bilan keyin kirib olmasligi uchun parol bekor qilinadi
           user.set_unusable_password()
           user.email_verified = True
       user.google_sub = sub
       user.save()
   ```

### 5.10. Tozalash (cron)

```python
# accounts/management/commands/cleanup_auth.py
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from accounts.models import EmailCode


class Command(BaseCommand):
    help = "Eski email kodlari va 7 kundan beri tasdiqlanmagan hisoblarni o'chiradi"

    def handle(self, *args, **opts):
        now = timezone.now()
        codes, _ = EmailCode.objects.filter(created_at__lt=now - timedelta(days=1)).delete()
        users, _ = get_user_model().objects.filter(
            email_verified=False, date_joined__lt=now - timedelta(days=7)
        ).delete()
        self.stdout.write(f"kodlar: {codes}, tasdiqlanmagan hisoblar: {users}")
```

```cron
0 3 * * * cd /srv/ktri && /srv/ktri/venv/bin/python manage.py cleanup_auth
```

---

## 6. Admin panel

```python
# accounts/admin.py — mavjud UserAdmin'ga
list_display = (..., "email_verified")
list_filter = (..., "email_verified")
```

Admin foydalanuvchi email'ini qo'lda tasdiqlashi kerak bo'lsa, `email_verified` ni belgilaydi.

---

## 7. Test qilish ro'yxati

**Ro'yxatdan o'tish va tasdiqlash**

- [ ] Ro'yxatdan o'tish → `201`, email'ga kod keldi, bazada `code_hash` bor, ochiq kod yo'q
- [ ] To'g'ri kod → `200 {access, refresh}`, `email_verified=True`
- [ ] Noto'g'ri kod 5 marta → 6-urinishda to'g'ri kod ham `too_many_attempts`
- [ ] 10 daqiqadan keyin → `code_expired`
- [ ] Resend 60 soniya ichida → `429 resend_cooldown`, `retry_after` bor
- [ ] Yangi kod so'ralgandan keyin eski kod ishlamaydi
- [ ] Tasdiqlanmagan email bilan login → `403 email_not_verified`
- [ ] Tasdiqlangan email bilan qayta ro'yxatdan o'tish → `400 {"email": [...]}`
- [ ] Tasdiqlanmagan email bilan qayta ro'yxatdan o'tish → eski hisob o'chib, yangisi yaratildi
- [ ] `user_roles=metodist` yuborilsa ham rol `ordinary_user`
- [ ] 6 MB rasm yoki `.pdf` → `400 {"image": [...]}`
- [ ] `User@Mail.com` bilan ro'yxatdan o'tib, `user@mail.com` bilan kirish ishlaydi
- [ ] Migratsiyadan keyin **eski foydalanuvchilar odatdagidek kira oladi**

**Parolni tiklash**

- [ ] Bazada yo'q email → `200`, xat ketmaydi, javob mavjud email bilan bir xil
- [ ] To'g'ri kod + yangi parol → `200`, eski parol ishlamaydi, yangisi ishlaydi
- [ ] Parol tiklangandan keyin eski refresh token bilan `/login/refresh/` → `401`
- [ ] Zaif parol (`12345678`) → `400 {"password": [...]}` va **kod hali ham ishlaydi**
- [ ] Kodsiz yoki boshqa foydalanuvchining kodi bilan → `invalid_code`
- [ ] Google orqali ochilgan (parolsiz) hisob tiklash orqali parol o'rnata oladi

**Email**

- [ ] `Accept-Language: ru` bilan so'ralganda xat ruscha keladi
- [ ] Xat Gmail, Mail.ru va telefonda to'g'ri ko'rinadi, "Spam"ga tushmaydi

---

## 8. Ishga tushirish tartibi

Frontend ham shu shartnomaga moslab yangilanadi: tasdiqlash kodi sahifasi va parol tiklashda kod maydoni.
Ikkalasi bir vaqtda chiqishi kerak:

1. Backend yangi endpointlarni deploy qiladi. **Eski `/email-verify/` va `/password-reset/` vaqtincha qoladi.**
   `/login/` dagi `email_not_verified` tekshiruvi ham shu bosqichda ishlaydi. Migratsiya eski foydalanuvchilarni
   tasdiqlangan deb belgilagani uchun ularga ta'sir qilmaydi.
2. Frontend yangi sahifalar bilan deploy qilinadi.
3. Backend eski `/email-verify/` va `/password-reset/` ni **o'chiradi**. Kodsiz parol almashtirish shu bilan yopiladi.

Agar hozirgi `/password-reset/` haqiqatan ham kodsiz parol almashtirsa, 3-qadamni kutmasdan uni darhol
o'chirib qo'yish ham mumkin. Unda frontend yangilanguncha "Parolni unutdingizmi?" vaqtincha ishlamay turadi.

---

## 9. Sozlamalar: profil rasmi va parolni o'zgartirish

Frontend: [src/pages/settings/Settings.jsx](../src/pages/settings/Settings.jsx) (`/settings`, Header'dagi profil menyusida "Sozlamalar").
Ikkala endpoint ham `Authorization: Bearer <access>` talab qiladi.

### 9.1. `GET /user-data/` — bitta maydon qo'shiladi

```json
{ "id": 12, "first_name": "...", "last_name": "...", "email": "...", "image": "https://ktri.uz/media/...", "user_roles": "...",
  "has_password": true }
```

- `has_password` = `user.has_usable_password()`. Google orqali ochilgan hisobda `false`. Bunda frontend "Joriy parol"
  maydonini ko'rsatmaydi va sarlavha "Parol o'rnatish" bo'ladi.
- `image` **to'liq URL** bo'lsin (`request.build_absolute_uri(user.image.url)`), yoki rasm yo'q bo'lsa `null`.
  Nisbiy yo'l (`/media/...`) frontend domenida ochilib, rasm buziladi. Header'dagi avatar hozir shu sababdan buzilgan bo'lishi mumkin.

### 9.2. `PATCH /auth/me/` — profil rasmini yangilash

`multipart/form-data`: `image` (≤5 MB, jpg/png/webp). Keyinchalik `first_name`, `last_name` ham shu yerga qo'shiladi.

- `200` → `/user-data/` bilan bir xil obyekt
- `400` → `{"image": ["..."]}`

### 9.3. `POST /auth/password/change/` — parolni o'zgartirish

```json
{ "old_password": "...", "password": "...", "password2": "..." }
```

- `has_password = false` bo'lsa, `old_password` talab qilinmaydi (Google hisobiga birinchi marta parol o'rnatish).
- `200` → `{ "access": "...", "refresh": "..." }`. Barcha eski refresh tokenlar bekor qilinadi, joriy qurilma
  shu yangi juftlik bilan davom etadi (frontend ularni saqlaydi).
- `400`:
  - `{"code": "wrong_password", "detail": "Joriy parol noto'g'ri"}`
  - `{"password": [...]}` yoki `{"password2": ["Parollar mos emas"]}`

### 9.4. Django kodi

```python
# accounts/serializers_auth.py ga qo'shing
class MeSerializer(serializers.ModelSerializer):
    has_password = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "first_name", "last_name", "email", "image", "user_roles", "has_password"]
        read_only_fields = ["id", "email", "user_roles", "has_password"]

    def get_has_password(self, obj):
        return obj.has_usable_password()

    def validate_image(self, f):
        if f.size > MAX_IMAGE_SIZE:
            raise serializers.ValidationError("Rasm hajmi 5 MB dan oshmasin")
        if getattr(f, "content_type", None) not in ALLOWED_IMAGE_TYPES:
            raise serializers.ValidationError("Faqat JPG, PNG yoki WEBP")
        return f


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)
    password = serializers.CharField(trim_whitespace=False)
    password2 = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        user = self.context["request"].user
        if user.has_usable_password() and not user.check_password(attrs.get("old_password") or ""):
            raise serializers.ValidationError({"code": "wrong_password", "detail": "Joriy parol noto'g'ri"})
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password2": ["Parollar mos emas"]})
        _check_password(attrs["password"], user)
        return attrs
```

```python
# accounts/views_auth.py ga qo'shing
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated

from .serializers_auth import ChangePasswordSerializer, MeSerializer


class MeView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        return Response(MeSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        s = MeSerializer(request.user, data=request.data, partial=True, context={"request": request})
        s.is_valid(raise_exception=True)
        old_image = request.user.image.name if request.user.image else None
        s.save()
        # eski faylni diskdan o'chirish (ixtiyoriy)
        if old_image and "image" in request.data and request.user.image.name != old_image:
            request.user.image.storage.delete(old_image)
        return Response(s.data)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [AuthThrottle]

    def post(self, request):
        s = ChangePasswordSerializer(data=request.data, context={"request": request})
        s.is_valid(raise_exception=True)
        user = request.user
        with transaction.atomic():
            user.set_password(s.validated_data["password"])
            user.save(update_fields=["password"])
            for token in OutstandingToken.objects.filter(user=user):
                BlacklistedToken.objects.get_or_create(token=token)
        return Response(_tokens(user))   # joriy qurilma uchun yangi juftlik
```

```python
# urls.py
path("auth/me/", MeView.as_view()),
path("auth/password/change/", ChangePasswordView.as_view()),
```

`/user-data/` ham `MeSerializer` dan foydalansa, `has_password` va to'liq `image` URL u yerda ham bo'ladi.

`ChangePasswordSerializer` dagi `{"code": ..., "detail": ...}` xatosi DRF'da `{"code": ["wrong_password"], "detail": [...]}`
ko'rinishida (ro'yxat bo'lib) qaytadi. Frontend ikkalasini ham tushunadi, lekin tozaroq bo'lishi uchun view'da
`CodeError` kabi qaytarish mumkin:

```python
if user.has_usable_password() and not user.check_password(request.data.get("old_password") or ""):
    return Response({"code": "wrong_password", "detail": "Joriy parol noto'g'ri"}, status=400)
```

### 9.5. Test

- [ ] Sozlamalarda rasm tanlab saqlash → Header'dagi avatar ham yangilanadi
- [ ] 6 MB rasm → `400 {"image": [...]}`
- [ ] Noto'g'ri joriy parol → `400 wrong_password`
- [ ] Parol o'zgargach boshqa brauzerdagi sessiya chiqib ketadi, joriy brauzer ishlashda davom etadi
- [ ] Google orqali ochilgan hisob: `has_password: false`, joriy parolsiz parol o'rnatiladi, keyin email+parol bilan kirish ishlaydi
