# TAGID-RF — System & Screen Design

תכנון המערכת, המסכים והארכיטקטורה. מסמך נלווה: [UX-UI.md](UX-UI.md) — זרימות משתמש, מערכת עיצוב ומפרטי מסכים.

מקור האמת לדרישות המוצר הוא `requirements_doc.txt` (עברית). המסמך הזה מתרגם אותו לארכיטקטורה,
ומסמן במפורש מה קיים בקוד היום ומה עדיין לא.

---

## 1. מה המערכת עושה

ארבע יכולות מעל אותה תשתית תג/קורא אחת:

| # | יכולת | הלב של הזרימה |
|---|--------|----------------|
| 1 | **מניעת גניבות** | סריקה רציפה → השוואה מול המצופה → שער יציאה חוסם תג לא-משולם |
| 2 | **צימוד תג למוצר** | קידוד + הדפסת QR + קשירה ל-SKU בפעולה אחת |
| 3 | **מכירות בחנות** | עגלה (QR או אמבט) → תשלום → סימון תגים כמשולמים |
| 4 | **הקמה וניהול שותף** | אשף התקנה לטכנאי + ניהול רשת/חנויות/משתמשים |

היכולת החמישית באפיון — **מניעת זיופים** (אימות מקוריות ע"י לקוח קצה) — ממומשת חלקית
(`GET /api/v1/products/verify/{tag_id}`) ואינה מקבלת מסך ייעודי בתכנון הזה.

---

## 2. מודל הישויות

```
Business (רשת)
  └── Store (חנות)                     slug → QR כניסה לחנות
        ├── Product (SKU, מחיר)
        ├── RfidReader                 FIXED | HANDHELD | GATE | BATH
        └── RfidTag                    EPC ↔ Product, isPaid, status, material
              ├── Payment              STRIPE | TRANZILA | NEXI | CASH
              ├── InventorySnapshot    ספירה בזמן נתון
              └── TheftAlert → AlertRecipient
User (role) ── PushSubscription, NotificationPreference, Notification
```

### תפקידים

מקור האמת היחיד הוא `enum Role` ב-[be/prisma/schema.prisma](be/prisma/schema.prisma):

| Role | היקף | מה רואה |
|------|------|---------|
| `SUPER_ADMIN` | הכל | כולל אשף טכנאי והגדרות קוראים |
| `NETWORK_MANAGER` | רשת | חנויות, משתמשים, BI חוצה-חנויות |
| `STORE_MANAGER` | חנות | מלאי, התראות, אמבט, שער, קופה |
| `EMPLOYEE` | חנות | סריקה, צימוד תגים, קופה |
| `CUSTOMER` | עצמו | עגלה, תשלום, הזמנות |

> **תוקן בסבב הזה.** ה-Frontend הגן על מסלולים עם `NETWORK_ADMIN` ו-`SELLER` — ערכים
> שלא קיימים ב-enum. `/auth/dev-login` ממפה אותם בכניסה אבל מחזיר את השם הקנוני, ולכן
> כל משתמש `NETWORK_MANAGER` נחסם מ-10 מסלולים שנועדו לו. כל ה-Frontend עבר לאוצר
> המילים של Prisma; המיפוי ב-`dev-login` נשאר לתאימות לאחור עם טוקנים ישנים.

---

## 3. ארכיטקטורה

```
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│  web (React)  │   │ mobile (Expo) │   │  קורא Chafon  │
│  צוות + לקוח  │   │     לקוח      │   │ M100…M400/H906│
└───────┬───────┘   └───────┬───────┘   └───────┬───────┘
        │ REST + WS         │ REST              │ TCP / USB-RS232 / סלולר
        └───────────────────┴───────────────────┘
                            │
                ┌───────────▼────────────┐
                │   FastAPI (be/app)     │
                │  api/v1 · routers · ws │
                └───────────┬────────────┘
          ┌─────────────────┼─────────────────┐
   rfid_reader_manager  theft_detection   payment
   tag_listener         inventory         (Nexi/Stripe/Tranzila/Cash)
                            │
                    ┌───────▼────────┐
                    │  PostgreSQL    │
                    └────────────────┘
```

### חוב ארכיטקטוני פתוח

**א. שתי שכבות DB במקביל.** `Prisma` (Business, Store, Product, RfidTag, Payment,
TheftAlert…) לצד `SQLAlchemy` (`app/models/rfid_tag.py`, `app/models/store.py`,
`app/services/database.py`). לתגים יש **שני מאגרים נפרדים**: `RfidTag` ב-Prisma
ו-`rfid_tags` ב-SQLAlchemy. `app/routers/tags.py` כותב לשני, `endpoints/tag_registration.py`
לראשון. שאילתה על תג יכולה להחזיר תשובות שונות לפי הנתיב.

*הכיוון:* להעביר את `routers/tags.py` ל-Prisma ולמחוק את שכבת SQLAlchemy. `main.py` מאתחל
היום שתי מסדי נתונים ב-lifespan — אחרי ההעברה נשארת אחת.

**ב. 67 מסלולים ללא אימות.** ראו §6.

**ג. שתי מימושי אימות סותרים.** `app/api/dependencies/auth.py` (HTTPBearer, קורא
`user_id`) לצד `app/core/deps.py` (OAuth2PasswordBearer, קרא `sub`). ראו §6.1 באג 1.

---

## 4. מפת המסכים

22 מסכים. הסימון: **● מחובר** = קורא/כותב מול ה-API. **○ מעטפת** = UI בלבד, ללא קריאת רשת.

### הקמה וניהול שותף

| מסך | נתיב | תפקידים | מצב |
|------|------|---------|------|
| אשף טכנאי | `/technician-wizard` | SUPER_ADMIN | ● |
| ניהול קוראים | `/readers` | SUPER_ADMIN, NETWORK_MANAGER | ● |
| הגדרות קורא | `/reader-settings` | SUPER_ADMIN | ● |
| ניהול חנויות | `/stores` | SUPER_ADMIN, NETWORK_MANAGER | ● |
| ניהול משתמשים | `/users` | SUPER_ADMIN, NETWORK_MANAGER | ○ |
| הגדרות | `/settings` | כולם | ● |

### צימוד תגים

| מסך | נתיב | תפקידים | מצב |
|------|------|---------|------|
| צימוד תג-מוצר | `/tag-linking` | SUPER_ADMIN, NETWORK_MANAGER, STORE_MANAGER | ● |
| סורק תגים | `/tag-scanner` | SUPER_ADMIN, NETWORK_MANAGER, STORE_MANAGER | ● |
| סנכרון תגים | `/tag-mapping` | כולם | ● |
| קטלוג | `/catalog` | כולם | ○ |

### מניעת גניבות

| מסך | נתיב | תפקידים | מצב |
|------|------|---------|------|
| דשבורד (סריקות חיות) | `/dashboard` | כולם | ● |
| שער יציאה | `/exit-gate` | SUPER_ADMIN, NETWORK_MANAGER, STORE_MANAGER | ○ |
| מכולות/מלאי | `/containers` | כולם | ○ |
| התראות | `/notifications` | כולם | ○ |
| הגדרות התראות | `/notification-settings` | כולם | ● |

### מכירות

| מסך | נתיב | תפקידים | מצב |
|------|------|---------|------|
| הקמת אמבט | `/bath-setup` | SUPER_ADMIN, NETWORK_MANAGER, STORE_MANAGER | ● |
| עגלת לקוח | `/customer-cart` | כולם | ● |
| הזמנות | `/orders` | כולם | ○ |
| תשלומים | `/payments` | כולם | ○ |
| עסקאות | `/transactions` | SUPER_ADMIN, NETWORK_MANAGER, STORE_MANAGER | ○ |
| BI חנות | `/store-bi` | SUPER_ADMIN, NETWORK_MANAGER, STORE_MANAGER | ○ |

**9 מסכים במצב ○.** הם לא נמחקו — הם משטח המוצר המתוכנן, וחסר להם רק החיווט.
סדר החיווט המומלץ ב-§7.

---

## 5. זרימות הליבה

### 5.1 הקמת חנות (אשף טכנאי)

```
1. סריקת QR רשת         → משייך את ההתקנה ל-Business
2. יצירת/בחירת חנות     → POST /api/v1/network/stores
3. גילוי קוראים ברשת    → GET  /api/v1/rfid-scan/available
4. לכל קורא: שיוך תפקיד → PUT  /api/v1/readers/{id}/set-gate | set-bath
5. כיול עוצמה + RSSI    → POST /api/v1/rfid-scan/power, /rssi-filter
6. בדיקת צפצוף          → POST /api/v1/readers/{id}/test-beep
7. סריקת בסיס למלאי     → POST /api/v1/inventory/snapshot
```

עיקרון: הטכנאי לא אמור לגעת ב-IP או בפרוטוקול. גילוי אוטומטי, ותצורה ידנית רק כ-fallback.

### 5.2 צימוד תג למוצר

הדרישה המפורשת באפיון: "מזינים את התגים למערכת ע"י הכנסת המערכת למצב סריקה, ואז כל תג
שנסרק נשמר". כלומר — **מצב רציף, לא טופס לכל תג.**

```
בחירת מוצר (SKU)  →  [מצב צימוד פעיל]  →  הנחת תג על הקורא
                            ↑                      │
                            └──── צימוד + הדפסת QR ┘   (חוזר עד עצירה)
```

`POST /api/v1/tags/register` → `POST /api/v1/tags/{id}/link-product` → `GET /api/v1/tags/{id}/qr`.
מונה חי, ביטול אחרון, וזיהוי תג שכבר מצומד לפני כתיבה.

### 5.3 מניעת גניבות

```
קורא קבוע → סריקה רציפה → tag_listener_service → WS broadcast → דשבורד
                                  │
                         theft_detection
                         ├── תג לא משולם בשער  → TheftAlert + צפצוף
                         ├── תג נעדר N סריקות  → TheftAlert
                         └── קורא שקט מעבר ל-heartbeat → READER_OFFLINE
                                  │
                         ערוצים: מגע יבש · SMS · Push · Email
```

ארבעת הערוצים מופיעים באפיון. בקוד קיימים היום Push ו-Email; מגע יבש נתמך חלקית דרך
`POST /api/v1/rfid-scan/relay/{n}`; SMS עדיין לא.

### 5.4 מכירה

```
מסלול QR:    לקוח סורק QR של תג      → עגלה
מסלול אמבט:  לקוח סורק QR של האמבט   → עגלה מסתנכרנת עם תוכן האמבט
                        ↓
            תשלום → Payment → סימון תגים isPaid=true
                        ↓
            שער יציאה: תג לא-משולם → צפצוף
```

---

## 6. אבטחה — הפריט הדחוף ביותר

**סטטוס: גל 1 הושלם.** נמדד מול האפליקציה הרצה (`GET /api/v1/openapi.json`):
**114 מתוך 124 האופרציות מוגנות** (לפני: 57). עשרת הנותרות ציבוריות בכוונה — בדיקות
בריאות, מסלולי `/auth/*` עצמם, ושתי בדיקות המקוריות ללקוח קצה.

הגנה הוחלה ברמת ה-**router** (`APIRouter(dependencies=[...])`) ולא לכל מסלול בנפרד, כדי
שהוספת מסלול למודול מוגן לא תוכל להישלח בטעות ללא אימות. שלוש רמות מדיניות ב-
[be/app/api/dependencies/auth.py](be/app/api/dependencies/auth.py): `require_manager()`
(STORE_MANAGER ומעלה), `require_staff()` (EMPLOYEE ומעלה), ו-`get_current_user`
(כל משתמש מאומת).

`tests/api/test_route_authorization.py` נועל את זה: הבדיקה עוברת על סכמת ה-OpenAPI
ונכשלת על כל מסלול חדש שאין לו אימות ואינו רשום ב-`PUBLIC_ROUTES` עם נימוק.

הטבלה שלהלן משמרת את מצב הפתיחה לפני התיקון:

| מודול | מסלולים | חשיפה |
|--------|---------|-------|
| `routers/tags.py` | 15 | קריאה/כתיבה/מחיקה של תגים, שליטה בקורא |
| `endpoints/reader_config.py` | 10 | הוספה/מחיקה/הגדרה של קוראים |
| `endpoints/tag_registration.py` | 7 | רישום תגים, צימוד למוצר |
| `routers/stores.py` | 6 | CRUD חנויות |
| `endpoints/bath_cart.py` | 5 | עגלה וצ'ק-אאוט |
| `endpoints/inventory.py` | 4 | ספירות מלאי |
| `endpoints/network.py` | 4 | יצירת חנויות, QR רשת |
| `endpoints/cart.py` | 4 | עגלה |
| `routers/exit_scan.py` | 3 | **`mark-paid` / `mark-unpaid`** |
| `routers/web_push.py` | 3 | מנויי Push |
| `endpoints/verify.py` | 2 | אימות מוצר (ציבורי בכוונה) |
| `routers/inventory.py`, `products.py`, `websocket.py` | 3 | סיכום מלאי, QR, WS |

החמור ביותר: `POST /api/v1/exit-scan/mark-paid` מאפשר לכל אחד לסמן תג כמשולם — כלומר
לעקוף את מניעת הגניבות לגמרי.

**מה כבר תוקן:** `routers/users.py` (6 מסלולים: רשימה, יצירה, קריאה, עדכון, מחיקה, שיוך
חנות) היה פתוח לחלוטין ועכשיו מוגן. נוסף `require_roles(*roles)` ב-
[be/app/api/dependencies/auth.py](be/app/api/dependencies/auth.py) כתשתית לשאר.

**מדיניות מוצעת להמשך:**

| קבוצה | מדיניות |
|--------|---------|
| `verify` | ציבורי — זו הפואנטה של אימות מקוריות |
| `cart`, `bath_cart` | משתמש מאומת; בעלות על העגלה נבדקת |
| `exit_scan`, `inventory`, `tags`, `tag_registration` | `EMPLOYEE` ומעלה |
| `reader_config`, `network`, `stores` | `STORE_MANAGER` ומעלה |
| `websocket` | טוקן ב-query param, ואז סינון לפי חנות |

---

## 6.1 באגים שנמצאו בהרצה בפועל

שלושת הבאגים האלה לא נתפסו ע"י אף בדיקה — הבדיקות מדמות את Prisma עמוק מדי, ולכן
endpoint שמחזיר 500 או דוחה כל טוקן תקין עדיין "עובר".

| # | באג | השפעה | מצב |
|---|-----|--------|------|
| 1 | `app/core/deps.py` קרא `payload["sub"]` (אימייל) והריץ `find_unique(where={"id": ...})` | **כל** endpoint שמשתמש ב-`deps.get_current_active_user` החזיר 401 לכל טוקן תקין — כולל כל זרימת העגלה והצ׳ק-אאוט | תוקן |
| 2 | `PrismaClient.connect()` תפס `ClientAlreadyRegisteredError` אך המנוע זורק `AlreadyConnectedError` | 500 בכל בקשה שנייה ואילך שעברה דרך `prisma_client.connect()` | תוקן |
| 3 | `order_by=` הועבר ל-Prisma Client Python, שמצפה ל-`order=` | `/alerts/`, `/alerts/my-alerts`, `/tags/unregistered` החזירו 500 | תוקן |
| 4 | `endpoints/tag_mapping.py` פונה ל-`db.tagmapping` — מודל שלא קיים בסכמה מעולם | `/tag-mapping/list` מחזיר 500; מסך `/tag-mapping` שבור בזמן ריצה | **פתוח** |

באג 4 לא תוקן כי הוא דורש החלטת מוצר: להוסיף מודל `TagMapping` לסכמה + מיגרציה, או
למפות את המסך ל-`RfidTag` הקיים.

**מסקנה לגבי הבדיקות:** 951 בדיקות עוברות בזמן שארבעה endpoints מרכזיים שבורים. הערך
של הסוויטה הנוכחית מוגבל; שווה להוסיף שכבת בדיקות אינטגרציה דקה מול DB אמיתי שמכסה
את הנתיבים המרכזיים מקצה לקצה.

## 7. סדר עבודה מוצע

**גל 1 — אבטחה.** להחיל `require_roles` על כל §6 לפי טבלת המדיניות. להתחיל מ-`exit_scan`.

**גל 2 — חיווט 9 מסכי המעטפת.** לפי ערך עסקי:
`/exit-gate` (הלב של מניעת גניבות) → `/notifications` → `/containers` → `/transactions`
→ `/orders` → `/payments` → `/store-bi` → `/users` → `/catalog`.

**גל 3 — איחוד ה-DB.** להעביר `routers/tags.py` ל-Prisma, למחוק את שכבת SQLAlchemy,
לצמצם את ה-lifespan למסד אחד. חוסם דיוק בכל דוח מלאי.

**גל 4 — השלמת ערוצי התראה.** SMS; מגע יבש כאובייקט תצורה מלא ולא קריאת ריליי ידנית.

**גל 5 — 37 הבדיקות הכושלות.** קיימות מלפני הסבב הזה, מרוכזות ב-`rfid_scan`,
`test_main` (lifespan) ו-`auth_coverage`. בהזדמנות הזאת גם להוסיף בדיקות אינטגרציה
אמיתיות (§6.1).

---

## 8. הערות תפעול

- **מיגרציית Prisma חסרה.** הסכמה ירדה מ-972 ל-446 שורות (הוסרו 28 מודלים/enums של
  Shifty). לא נוצרה מיגרציה — הטבלאות עדיין קיימות ב-DB. `migrate deploy` לא מושפע.
  לפני `migrate dev` הבא: לגבות, ואז ליצור מיגרציה שמפילה אותן.
- **`NotificationType` שונה** לערכי RFID (`THEFT_ALERT`, `TAG_REMOVED`, `TAG_MISSING`,
  `READER_OFFLINE`, `LOW_STOCK`, `PAYMENT`, `SYSTEM`). זה שינוי enum ב-DB — שורות
  קיימות עם ערכי shift יכשילו את המיגרציה. לנקות לפני.
- **Expo slug** נשאר `scan-and-pay` בכוונה; שינוי מנתק את הפרויקט מ-EAS
  (`projectId: cb06ea88-…`). רק ה-`name` להצגה עודכן.
- **`app.json` של מובייל** מכיל מפתח `extra` כפול ברמה העליונה. Expo קורא רק את
  `expo.extra`, ולכן `EXPO_PUBLIC_API_URL` ו-`EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` שם
  מתעלמים מהם.
- **`VITE_API_URL`** — כל קריאות ה-API ב-web עוברות עכשיו דרך `apiUrl()` מ-
  [web/src/config/api.ts](web/src/config/api.ts). קודם היו שלוש מוסכמות במקביל ושתיים
  מהן נשברו ב-production. הערך צריך להיות origin בלבד (`https://api.example.com`),
  **בלי** `/api/v1`.

---

## 9. הרצה מקומית — מה שנדרש בפועל

```
1. Docker Desktop רץ            → מריץ את tagid-rf-db-1 (postgres:15) על 5435
2. be/  uvicorn app.main:app --host 127.0.0.1 --port 8000
3. web/ npm run dev              → 5001, מפנה /api ו-/ws ל-8000
```

- `.env` מצפה ל-DB בשם **`propogation`** על 5435. זה השם בקומפוז ובוולום הקיים —
  אין לשנות אותו יחד עם שינויי שמות קוסמטיים.
- `main.py` קורא ל-`init_rfid_db()` **פעמיים** ברצף (בלוק משוכפל). כשה-DB לא זמין,
  כל קריאה נחסמת עד ל-timeout של ה-TCP, וההפעלה נתקעת לדקות במקום להיכשל מהר.
  לאחד לקריאה אחת, ועדיף עם timeout קצר.
