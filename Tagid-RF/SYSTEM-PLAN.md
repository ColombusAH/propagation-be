<div dir="rtl" lang="he">

# TAGID-RF — מסמך תכנון מערכת

> מסמך זה מתאר את הארכיטקטורה המלאה של מערכת TAGID-RF: חומרה, תגים, מודל נתונים, שירותים, זרימות, אבטחה, חזיתות ופריסה.
> לכל אספקט מצוין **מצב המימוש בפועל** בקוד — `מלא` / `חלקי` / `חסר` / `שבור` — כדי שהמסמך ישמש גם כתכנון וגם כמפת דרכים.
>
> **גרסה:** 1.0 · **בסיס:** האפיון המקורי (`requirements_doc.txt`, `be/Files/איפיון מוצר.docx`) והקוד בענף הנוכחי.
> **מסמכים נלווים:** `be/docs/M200_*.md` (פרוטוקול הקורא), `README.md` (הרצה מהירה).
> `web/ARCHITECTURE.md`, `mobile/PAYMENT_STATUS.md` ו‑`mobile/README.md` **מיושנים ומתארים מערכת שאינה קיימת** — אין להסתמך עליהם.

---

## תוכן עניינים

1. [מטרות ותחום](#1-מטרות-ותחום)
2. [סקירת ארכיטקטורה](#2-סקירת-ארכיטקטורה)
3. [חומרה ותגים](#3-חומרה-ותגים)
4. [ארבעת סוגי הקוראים](#4-ארבעת-סוגי-הקוראים)
5. [מודל התג ומחזור החיים](#5-מודל-התג-ומחזור-החיים)
6. [מודל הנתונים](#6-מודל-הנתונים)
7. [צינור האירועים](#7-צינור-האירועים)
8. [ממשק ה‑API](#8-ממשק-ה-api)
9. [הזרימות המרכזיות](#9-הזרימות-המרכזיות)
10. [מנוע המלאי](#10-מנוע-המלאי)
11. [מנוע הגניבות ושער היציאה](#11-מנוע-הגניבות-ושער-היציאה)
12. [מנוע ההתראות](#12-מנוע-ההתראות)
13. [אבטחה והרשאות](#13-אבטחה-והרשאות)
14. [זמן אמת — WebSocket](#14-זמן-אמת--websocket)
15. [אפליקציית הווב](#15-אפליקציית-הווב)
16. [אפליקציית המובייל](#16-אפליקציית-המובייל)
17. [BI ודוחות](#17-bi-ודוחות)
18. [אימות מקוריות](#18-אימות-מקוריות)
19. [מצלמות — הרחבה עתידית](#19-מצלמות--הרחבה-עתידית)
20. [תשתית ופריסה](#20-תשתית-ופריסה)
21. [בדיקות](#21-בדיקות)
22. [מיפוי פערים](#22-מיפוי-פערים)
23. [תוכנית מימוש](#23-תוכנית-מימוש)

---

## 1. מטרות ותחום

האפיון המקורי מגדיר ארבע מטרות מוצר. המערכת בנויה כך שכל הארבע נשענות על **תשתית אחת**: תג UHF יחיד לכל מוצר, שעליו מודפס QR המייצג את מזהה התג.

| # | מטרה | מה זה אומר בפועל |
|---|---|---|
| 1 | **מניעת גניבות** | קורא בשער מזהה תג שלא שולם עליו ביציאה, מפעיל אזעקה ושולח התראה |
| 2 | **מניעת זיופים** | צרכן סורק QR ומקבל אימות מקוריות, פרטי יצרן, כשרות ותאריך ייצור |
| 3 | **שליטה במלאי** | קוראים תקרתיים סורקים ברצף ומשווים מלאי נסרק מול מלאי צפוי |
| 4 | **קנייה חכמה ללא תורים** | הלקוח סורק QR או מניח פריטים באמבט, משלם באפליקציה, והתגים מסומנים כמשולמים |

**מחוץ לתחום בגרסה זו:** מצלמות ואנליטיקת וידאו (פרק 19 מגדיר את התפר בלבד), ניהול שרשרת אספקה, ומודול הכשרות כמוצר עצמאי.

**ארבעת סוגי הקוראים** לפי האפיון: **תקרתי** (FIXED), **ידני** (HANDHELD), **אמבט** (BATH), **שער** (GATE).

---

## 2. סקירת ארכיטקטורה

### 2.1 תמונת מצב

<div dir="ltr">

```mermaid
graph TB
    subgraph HW["Hardware — Chafon UHF (M100/M200/M300/M400, CF-H906)"]
        F["FIXED<br/>ceiling / shelf"]
        H["HANDHELD<br/>CF-H906"]
        B["BATH<br/>tub reader"]
        G["GATE<br/>exit gate + relay"]
    end

    subgraph EDGE["Edge / Transport"]
        T1["TCP client<br/>(server dials reader)"]
        T2["TCP server :4001<br/>(reader dials in — push mode)"]
        T3["Serial RS-232 / USB"]
        T4["Cellular SIM / Wi-Fi"]
    end

    subgraph BE["Backend — FastAPI"]
        DRV["M200 protocol driver"]
        MGR["ReaderManager<br/>connect / heartbeat / reconnect"]
        BUS["Event Bus — TagEvent"]
        INV["Inventory engine"]
        THF["Theft engine"]
        CART["Cart / Checkout"]
        ALR["Alert engine"]
        WS["WebSocket hub"]
    end

    DB[("PostgreSQL<br/>via Prisma")]

    subgraph FE["Clients"]
        WEB["Web console<br/>React 19 · RTL"]
        MOB["Mobile<br/>React Native / Expo"]
    end

    subgraph EXT["External"]
        PAY["Stripe · Tranzila · Nexi"]
        PUSH["Web Push / VAPID · FCM"]
        SMS["SMS · Email"]
    end

    F --> T1
    H --> T3
    B --> T1
    G --> T2
    T1 & T2 & T3 & T4 --> DRV --> MGR --> BUS
    BUS --> INV & THF & CART & WS
    THF --> ALR
    INV --> ALR
    MGR --> ALR
    INV & THF & CART & ALR --> DB
    ALR --> PUSH & SMS
    ALR -.dry contact.-> G
    CART --> PAY
    WS --> WEB
    BE --> WEB & MOB
```

</div>

### 2.2 שכבות

| שכבה | אחריות | מיקום בקוד |
|---|---|---|
| **Transport** | פתיחת ערוץ פיזי לקורא — TCP יוצא, TCP נכנס, סריאלי, סלולרי | `app/services/rfid_reader.py`, `tag_listener_server.py` |
| **Protocol** | קידוד/פענוח פריימים בינאריים של M‑200, CRC16 | `app/services/m200_protocol.py` |
| **Reader Manager** | רישום קוראים, חיבור, heartbeat, reconnect, ניתוב פקודות | `app/services/rfid_reader.py` (`RFIDReaderManager`) |
| **Event Bus** | `TagEvent` אחיד מכל מקור, פיזור לצרכנים | **לבנייה** — היום הלוגיקה inline |
| **Domain** | מלאי, גניבות, עגלה, תשלום, התראות | `app/services/*` |
| **API** | REST + WebSocket | `app/api/v1/`, `app/routers/` |
| **Persistence** | Prisma על PostgreSQL | `app/db/prisma.py`, `prisma/schema.prisma` |

### 2.3 שרת מקומי מול שרת גלובלי

האפיון מגדיר שתי טופולוגיות פריסה, ושתיהן נתמכות באותו קוד:

| טופולוגיה | קישוריות | מתי | מצב |
|---|---|---|---|
| **שרת מקומי** | הקורא מחובר בכבל Ethernet או USB/RS‑232 לשרת בחנות | חנות ללא אינטרנט יציב; דרישת latency נמוך בשער | חלקי — TCP בלבד |
| **שרת גלובלי** | הקורא מתחבר ב‑TCP מעל Ethernet / Wi‑Fi / סלולר עם SIM | ריבוי סניפים, ניהול מרכזי | חלקי — Wi‑Fi/סלולר לא ממומשים |

> **פער:** ה‑enum `ConnectionMethod { TCP, WIFI, CELLULAR }` קיים בסכמה (`schema.prisma:278`) אך **אינו נקרא ואינו נכתב באף מקום בקוד**. כל החיבורים קשיחים ל‑TCP. פקודות `build_set_wifi_command` ו‑`build_set_remote_server_command` כן ממומשות בדרייבר (`m200_protocol.py:789,765`) אך אינן נחשפות ב‑API.

### 2.4 שני מסלולי קליטה — ואיחודם

זו נקודה ארכיטקטונית מרכזית. קורא M‑200 יכול לעבוד בשני מצבים, והקוד מממש את שניהם בנפרד:

| | מסלול A — פולינג יוצא | מסלול B — האזנה פסיבית |
|---|---|---|
| מי יוזם | השרת פותח socket לקורא | **הקורא** מתחבר לשרת (`0.0.0.0:4001`) |
| מנגנון | `_scan_loop` שולח `Inventory` כל 100ms | `handle_client` מרכיב פריימים מתוך זרם, מזהה `0xCF` |
| זיהוי מצב | — | אוטומטי: פריים `0x0082` מעביר ל‑`PASSIVE` ומפסיק לשלוח Start‑Inventory |
| כותב ל‑DB | **SQLAlchemy** (`rfid_tags`, `rfid_scan_history`) | **Prisma** (`RfidTag`) |
| קובץ | `app/services/rfid_reader.py:509` | `tag_listener_server.py:454` + `app/services/tag_listener_service.py` |

> **פער קריטי:** שני המסלולים משדרים אירוע `tag_scanned` ב‑WebSocket **בשני מבנים שונים** (`rfid_reader.py:598` מול `tag_listener_service.py:202`), ולקוחות חייבים לטפל בשניהם. בנוסף, מסלול A כותב לטבלאות SQLAlchemy שאינן מסונכרנות עם Prisma.
>
> **החלטה:** מסלול יחיד. שני ה‑Transports נשארים (הקורא הפיזי קובע), אך שניהם פולטים `TagEvent` אחיד ל‑Event Bus, וההתמדה היא ב‑Prisma בלבד.

---

## 3. חומרה ותגים

### 3.1 סוגי תגים

**לפי חומר המוצר** (`TagMaterial`):

| סוג | שימוש |
|---|---|
| `METAL` | מוצרים מתכתיים — נדרש תג עם ניתוק שדה כדי למנוע ניחות |
| `GLASS` | מוצרי זכוכית |
| `GENERAL` | כל השאר |

**לפי הזנה** (`RfidTagType`):

| סוג | מקור מתח | טווח | חיי מוצר | הערה |
|---|---|---|---|---|
| `PASSIVE` | שואב אנרגיה מהקורא | מטרים בודדים, תלוי הספק שידור | ללא הגבלה | ברירת המחדל; עיקרון זהה לכרטיס אשראי |
| `ACTIVE` | סוללה פנימית | עד ~15 מ׳ | ~5 שנים | לפריטים יקרים / שטחים גדולים |

**הגנת הסרה (tamper):** אופציונלית לפי צורך. התג מדווח על ניתוק פיזי, והמערכת מבחינה בין שלושה מצבים שהאפיון דורש: **מדבקה תקינה**, **מדבקה הוסרה**, **חוסר במדבקה**.

> **פער:** ל־`TagStatus` אין ערך שמייצג "הוסרה". יתווסף `TAMPERED`. שדה `batteryLevel` לתגים אקטיביים אינו קיים.

### 3.2 חומרה נתמכת

- **קוראים:** Chafon M100 / M200 / M300 / M400, CF‑H906 (ידני, Android 9, מסך 5.7״, 7000mAh, טווח 0–20 מ׳, עד 200 תגים/שנייה).
- **הזנה:** מתח DC — ישירות מסוללה או דרך שנאי.
- **פרוטוקול:** ISO 18000‑6C / EPC Gen2. פריים: `[HEAD=0xCF][ADDR][CMD_H][CMD_L][LEN][DATA][CRC_L][CRC_H]`, CRC16 פולינום `0x8408`.
- **SDK ומדריכים:** `be/Files/` (כולל דוגמאות C# ו‑Android SDK), `CF READER.DLL User Guide V1.1 EN.pdf`.

> **פער:** מתוך 28 פקודות M‑200 מומשו 5 (18%). **GPIO 0/2 ו‑Gate Control 0/3** — כלומר שליטת השער עצמה אינה ממומשת. `strict_crc=False` מועבר בכל קריאה ב‑`rfid_reader.py`, ולכן **ה‑CRC לעולם אינו נאכף**. ראה `be/docs/M200_COMMAND_REFERENCE.md`.

---

## 4. ארבעת סוגי הקוראים

כל ארבעת הסוגים חולקים את אותו דרייבר ואת אותה שכבת Transport. ההבדל היחיד ביניהם הוא **תפקיד** — כיצד נצרכים האירועים שהם פולטים.

### 4.1 קורא תקרתי — `FIXED`

| | |
|---|---|
| **מיקום** | מעל מדף, בתוך ארון/כספת חכמה, בחלל אחסון |
| **מצב עבודה** | סריקה רציפה בקצב מוגדר מראש (`scanIntervalMs`) |
| **תפקיד** | ספירת מלאי מתמשכת; זיהוי הורדה/החזרה של פריט ממדף |
| **אירועים** | `TagEvent(seen)` לכל תג בכל מחזור; היעדרות תג נגזרת בהשוואה |
| **קונפיגורציה** | קצב סריקה, הספק שידור, סף RSSI, מיפוי אנטנות |
| **פריסות** | **מדף חכם** — התראה או סטטיסטיקה על כל פריט שהורד. **ארון/כספת חכמה** — נפתח בתג עובד, ונרשם מי פתח ואילו פריטים נלקחו או הוחזרו |
| **מצב מימוש** | **חסר.** ההתייחסות היחידה בקוד היא `tag_listener_service.py:231` — `elif reader_db.type == "FIXED": pass` עם הערה "לוגיקה יכולה להיכנס כאן" |

### 4.2 קורא ידני — `HANDHELD`

| | |
|---|---|
| **מיקום** | בידי עובד |
| **מצב עבודה** | סריקה יזומה לפי דרישה |
| **תפקיד** | ספירת מלאי מהירה; איתור פריט; בדיקה אילו תגים לא שולמו |
| **אירועים** | `InventoryScan` — אצווה של EPCים בסריקה אחת, עם `sessionId` |
| **קונפיגורציה** | הספק, סף RSSI, מצב סריקה (אצווה/רציף) |
| **מצב מימוש** | **חסר לחלוטין.** חיפוש `HANDHELD` בכל `app/` מחזיר אפס תוצאות מחוץ לסכמה |

### 4.3 קורא אמבט — `BATH`

| | |
|---|---|
| **מיקום** | מתחת לאמבט/גיגית בעמדת הקופה העצמית |
| **מצב עבודה** | סריקה על פי דרישה או רציפה בעוצמה נמוכה (כדי לא לקרוא פריטים סמוכים) |
| **תפקיד** | סנכרון עגלת הלקוח עם תכולת האמבט |
| **זיהוי** | לכל אמבט QR ייחודי: `BATH:{sha256(readerId)[:12]}` |
| **אירועים** | `TagEvent(in_bath)` — הוספה והסרה מהעגלה |
| **מצב מימוש** | **חלקי.** ה‑QR והעגלה עובדים, אך העגלה בזיכרון והתשלום אינו אמיתי (פרק 9.3) |

### 4.4 קורא שער — `GATE`

| | |
|---|---|
| **מיקום** | בפתח היציאה |
| **מצב עבודה** | סריקה רציפה, מצב פסיבי (הקורא דוחף אירועים לשרת) |
| **תפקיד** | החלטת מעבר: כל תג שאינו משולם מפעיל צפצוף/אזעקה והתראה |
| **אירועים** | `TagEvent(at_gate)` → `ExitEvent` עם החלטה |
| **פלט פיזי** | רלה / מגע יבש (Relay 1) — סירנה או כל התקן סמוך; פועל גם ללא רשת |
| **קונפיגורציה** | זמן שהייה (dwell), חלון חסד אחרי תשלום, משך פעימת רלה |
| **מצב מימוש** | **חלקי/שבור.** זיהוי התג עובד; הפעלת הרלה שבורה (פרק 11) |

### 4.5 טבלת השוואה

| | תקרתי | ידני | אמבט | שער |
|---|---|---|---|---|
| יוזם החיבור | שרת | שרת | שרת | **קורא** |
| קצב | רציף איטי | לפי דרישה | לפי דרישה | רציף מהיר |
| צרכן האירוע | מנוע מלאי | מנוע מלאי | עגלה | מנוע גניבות |
| פלט פיזי | — | מסך המכשיר | — | רלה |
| מצב מימוש | חסר | חסר | חלקי | חלקי |

---

## 5. מודל התג ומחזור החיים

### 5.1 זהות כפולה: EPC + QR

לכל תג פיזי שני מזהים ביחס **1:1**:

- **EPC** — המזהה הרדיו, נקרא ע"י קוראי UHF.
- **QR** — מודפס על התווית, נסרק במצלמת הטלפון. אינו ה‑EPC עצמו אלא **טוקן אטום** המייצג אותו.

הפרדה זו מכוונת: היא מונעת מצרכן להסיק EPC מ‑QR ולזייף תגים, ומאפשרת לבטל טוקן מבלי להחליף את התג.

### 5.2 סכמת ה‑QR — מצב נוכחי ויעד

> **פער חמור:** בקוד קיימות היום **שלוש סכמות QR לא תואמות**:
>
> | סכמה | פורמט | מי מייצר | הפיך? |
> |---|---|---|---|
> | A | `TAG:{epc}:{nonce}` מוצפן Fernet ומקודד base64 שוב | `tag_encryption.py:56` | כן |
> | B | `RFID:{sha256(epc:tagId)[:16]}` | `tag_registration.py:111` | **לא** — חד‑כיווני |
> | C | `BATH:{sha256(readerId)[:12]}` | `reader_config.py:100` | לא (מזהה אמבט, לא תג) |
>
> **בפועל נשמר בשדה `encryptedQr` רק פורמט B**, בעוד כל קוד הפענוח מצפה ל‑A. התוצאה: `decrypt_qr()` מחזיר `None` על כל תג אמיתי, ולכן **`POST /cart/add`, `GET /products/scan/{qr}` והעשרת סריקה חיה שבורים לצמיתות**.
>
> בנוסף, פורמט A מייצר מחרוזת של 150+ תווים — QR צפוף מדי להדפסה על תווית קטנה. ופורמט A מקודד base64 פעמיים (פלט Fernet כבר urlsafe‑b64), מה שמנפח את המטען ב‑33% לחינם.

**היעד — סכמה אחת:**

<div dir="ltr">

```
qrToken = base32( HMAC-SHA256(serverKey, epc)[0:6] || random(4) )   → 16 chars
```

</div>

- נשמר בעמודה `qrToken` עם `@unique` ואינדקס — החיפוש הוא lookup בטבלה, לא פענוח.
- אטום: לא ניתן לגזור ממנו EPC.
- קצר: QR דליל וקריא במצלמת טלפון גם בתווית 20×20 מ"מ.
- ניתן לביטול והנפקה מחדש בלי להחליף תג.
- `encryptedQr` נשמר לתאימות לאחור ומסומן `@deprecated`.

### 5.3 מחזור החיים

<div dir="ltr">

```mermaid
stateDiagram-v2
    [*] --> UNREGISTERED: tag scanned for the first time
    UNREGISTERED --> REGISTERED: linked to SKU + QR printed
    REGISTERED --> IN_CART: scanned by BATH / QR into cart
    IN_CART --> REGISTERED: removed from cart / cart cleared
    IN_CART --> SOLD: payment captured (isPaid = true)
    REGISTERED --> STOLEN: unpaid tag detected at GATE
    REGISTERED --> TAMPERED: tamper signal / removed from product
    REGISTERED --> DAMAGED: physically damaged
    REGISTERED --> INACTIVE: legally checked out of the system
    SOLD --> [*]
    STOLEN --> REGISTERED: alert resolved as false positive
```

</div>

| מצב | משמעות |
|---|---|
| `UNREGISTERED` | התג נסרק אך טרם קושר למוצר |
| `REGISTERED` | קושר ל‑SKU, מוכן למכירה, **נספר במלאי** |
| `IN_CART` | בעגלת לקוח |
| `SOLD` | שולם ויצא מהחנות |
| `STOLEN` | זוהה בשער ללא תשלום |
| `TAMPERED` | *(חדש)* הוסר מהמוצר / חבלה |
| `DAMAGED` | פגום פיזית |
| `INACTIVE` | הוצא חוקית מהמערכת (החזרה לספק, פחת) — **לא נספר במלאי ולא מפעיל התראה** |
| `ACTIVE` | *legacy* — יש להתייחס כ‑`REGISTERED`; לניקוי |

---

## 6. מודל הנתונים

### 6.1 עקרונות

1. **מקור אמת יחיד — Prisma על PostgreSQL.** כל טבלאות SQLAlchemy המקבילות (`rfid_tags`, `rfid_scan_history`, `stores`, `users`, `notifications`) מוסרות.
2. **כסף כמספר שלם באגורות** בכל המערכת. היום `Payment.amount` הוא `Int` אך `Product.price` הוא `Float` — חוסר עקביות שגורם לשגיאות עיגול.
3. **`storeId` על כל ישות תפעולית** — הבסיס לבידוד רב‑דיירי (פרק 13.3).
4. **מחיקה רכה** (`deletedAt`) לישויות ניהוליות; אירועים אינם נמחקים.

### 6.2 דיאגרמת ישויות

<div dir="ltr">

```mermaid
erDiagram
    Business ||--o{ Store : owns
    Business ||--o{ User : employs
    Store ||--o{ Product : stocks
    Store ||--o{ RfidReader : hosts
    Store ||--o{ RfidTag : scopes
    Product ||--o{ RfidTag : "tagged by"
    RfidReader ||--o{ ScanEvent : emits
    RfidReader ||--o{ ReaderHeartbeat : reports
    RfidReader ||--o{ InventorySnapshot : produces
    RfidTag ||--o{ ScanEvent : "seen in"
    RfidTag ||--o{ TagLifecycleEvent : "audited by"
    RfidTag ||--o{ TheftAlert : triggers
    RfidTag ||--o{ ExitEvent : "evaluated in"
    User ||--o{ Cart : owns
    Cart ||--o{ CartItem : contains
    CartItem }o--|| RfidTag : references
    Cart ||--o| Order : "checks out to"
    Order ||--o{ OrderItem : contains
    Order ||--|| Payment : "paid by"
    Store ||--o{ AlertRule : configures
    TheftAlert ||--o{ AlertRecipient : "delivered to"
    User ||--o{ PushSubscription : registers
    Store ||--o{ Camera : monitors
    Camera ||--o{ VideoEvent : records
```

</div>

### 6.3 ישויות קיימות — שינויים נדרשים

#### `RfidTag`

<div dir="ltr">

```prisma
model RfidTag {
  id       String      @id @default(uuid())
  epc      String      @unique
  tagType  RfidTagType @default(PASSIVE)
  material TagMaterial @default(GENERAL)
  status   TagStatus   @default(UNREGISTERED)

  // --- QR identity (chapter 5.2) ---
  qrToken     String  @unique          // NEW — the single canonical scheme
  encryptedQr String? @unique          // deprecated, kept for migration
  epcHash     String?

  // --- Product link ---
  productId          String?
  product            Product? @relation(fields: [productId], references: [id])   // NEW relation
  productDescription String?
  containerId        String?

  // --- Tenancy (chapter 13.3) ---
  storeId String                                                                 // NEW, required
  store   Store  @relation(fields: [storeId], references: [id])

  // --- Runtime state ---
  lastSeenAt   DateTime?                                                         // NEW
  lastReaderId String?                                                           // NEW
  tamperState  TamperState @default(INTACT)                                      // NEW
  batteryLevel Int?                                                              // NEW — active tags only

  // --- Payment ---
  isPaid    Boolean   @default(false)
  paidAt    DateTime?
  paymentId String?
  payment   Payment?  @relation(fields: [paymentId], references: [id])

  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  theftAlerts    TheftAlert[]
  snapshotItems  InventorySnapshotItem[]
  scanEvents     ScanEvent[]
  lifecycleEvents TagLifecycleEvent[]
  cartItems      CartItem[]
  exitEvents     ExitEvent[]

  @@index([epc])
  @@index([qrToken])
  @@index([storeId, status])
  @@index([storeId, isPaid])
}

enum TamperState { INTACT REMOVED SUSPECTED }
```

</div>

> **הבאג שזה מתקן:** היום קיים `productId String?` **ללא relation**. `verify.py:42` קורא `include={"product": ...}` → Prisma דוחה → 500 בכל קריאה ל‑endpoint אימות המקוריות.

#### `Product`

<div dir="ltr">

```prisma
model Product {
  id          String  @id @default(uuid())
  name        String
  sku         String? @unique
  barcode     String?                    // NEW — EAN/UPC for camera scan fallback
  price       Int                        // CHANGED Float -> Int (agorot)
  currency    String  @default("ILS")    // NEW
  category    String?
  description String?
  imageUrl    String?

  lowStockThreshold Int?                 // NEW — drives LOW_STOCK notification
  expiryDate        DateTime?            // NEW — required by the spec

  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  storeId String
  store   Store  @relation(fields: [storeId], references: [id])
  tags    RfidTag[]                      // NEW back-relation

  @@index([storeId])
  @@index([sku])
  @@index([barcode])
}
```

</div>

#### `RfidReader`

<div dir="ltr">

```prisma
model RfidReader {
  id         String           @id @default(uuid())
  name       String
  ipAddress  String           @unique
  port       Int              @default(4001)   // NEW — was hardcoded in code
  location   String?
  type       ReaderType       @default(FIXED)
  connection ConnectionMethod @default(TCP)    // now actually honoured

  serialNumber String?                          // NEW
  firmware     String?                          // NEW

  // --- Tuning ---
  txPowerDbm         Int  @default(20)          // NEW
  antennaConfig      Json?                      // NEW
  scanIntervalMs     Int  @default(1000)        // NEW
  rssiThreshold      Int?                       // NEW
  heartbeatTimeoutSec Int @default(120)         // NEW — alert condition #3
  relayConfig        Json?                      // NEW — dry-contact wiring

  status   ReaderStatus @default(OFFLINE)
  lastSeen DateTime?

  storeId String                                 // CHANGED optional -> required
  store   Store  @relation(fields: [storeId], references: [id])

  qrCode String? @unique                         // BATH only

  inventorySnapshots InventorySnapshot[]
  scanEvents         ScanEvent[]
  heartbeats         ReaderHeartbeat[]

  @@index([storeId, type])
  @@index([status])
}
```

</div>

#### תיקונים נקודתיים

| ישות | שינוי | סיבה |
|---|---|---|
| `InventorySnapshotItem` | הוספת `rssi Int?` | `services/inventory.py:55` כותב לשדה שאינו קיים → **כל snapshot נכשל בשקט ומחזיר `None`** |
| `TheftAlert` | הוספת `storeId`, `readerId`, `snapshotUrl` | בידוד רב‑דיירי; קישור למצלמה (פרק 19) |
| `Payment` | הוספת `storeId`, `orderId` כ‑relation אמיתי | היום `orderId` הוא מחרוזת חופשית ללא ישות מקבילה |
| `TagStatus` | הוספת `TAMPERED` | האפיון מבחין "תקינה / הוסרה / חסרה" |
| `User` | `storeId String?` | עובד/מנהל חנות משויך לסניף; היום רק `businessId` |

### 6.4 ישויות חדשות

#### עגלה והזמנה — מחליפות את ה‑dict בזיכרון

<div dir="ltr">

```prisma
model Cart {
  id        String     @id @default(uuid())
  status    CartStatus @default(OPEN)
  source    CartSource                       // QR_SCAN | BATH
  storeId   String
  store     Store      @relation(fields: [storeId], references: [id])
  userId    String?
  user      User?      @relation(fields: [userId], references: [id])
  bathReaderId String?                       // set when source = BATH
  sessionKey   String  @unique               // anonymous / pre-login carts
  items     CartItem[]
  order     Order?
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
  expiresAt DateTime                         // TTL sweep for abandoned carts

  @@index([storeId, status])
  @@index([bathReaderId, status])
}

model CartItem {
  id         String   @id @default(uuid())
  cartId     String
  cart       Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)
  tagId      String
  tag        RfidTag  @relation(fields: [tagId], references: [id])
  priceAtAdd Int                             // price snapshot in agorot
  addedAt    DateTime @default(now())

  @@unique([cartId, tagId])
}

model Order {
  id        String      @id @default(uuid())
  orderNo   String      @unique              // human-readable: ORD-XXXXXXXX
  storeId   String
  store     Store       @relation(fields: [storeId], references: [id])
  userId    String?
  cartId    String?     @unique
  cart      Cart?       @relation(fields: [cartId], references: [id])
  subtotal  Int
  tax       Int         @default(0)
  total     Int
  currency  String      @default("ILS")
  status    OrderStatus @default(PENDING)
  items     OrderItem[]
  paymentId String?     @unique
  payment   Payment?    @relation(fields: [paymentId], references: [id])
  createdAt DateTime    @default(now())
  paidAt    DateTime?

  @@index([storeId, status])
}

model OrderItem {
  id        String  @id @default(uuid())
  orderId   String
  order     Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  tagId     String
  epc       String
  productId String?
  name      String
  price     Int
}

enum CartStatus  { OPEN CHECKING_OUT PAID ABANDONED EXPIRED }
enum CartSource  { QR_SCAN BATH }
enum OrderStatus { PENDING PAID FAILED REFUNDED CANCELLED }
```

</div>

#### אירועי סריקה, heartbeat ויציאה

<div dir="ltr">

```prisma
model ScanEvent {
  id        String   @id @default(uuid())
  epc       String
  tagId     String?
  tag       RfidTag? @relation(fields: [tagId], references: [id])
  readerId  String
  reader    RfidReader @relation(fields: [readerId], references: [id])
  storeId   String
  rssi      Int?
  antenna   Int?
  cycleId   String?                          // groups one full scan cycle
  seenAt    DateTime @default(now())

  @@index([storeId, seenAt])
  @@index([readerId, cycleId])
  @@index([epc, seenAt])
}

model ReaderHeartbeat {
  id       String   @id @default(uuid())
  readerId String
  reader   RfidReader @relation(fields: [readerId], references: [id])
  at       DateTime @default(now())
  tagCount Int?
  rssiAvg  Int?

  @@index([readerId, at])
}

model ExitEvent {
  id         String       @id @default(uuid())
  storeId    String
  readerId   String
  tagId      String?
  tag        RfidTag?     @relation(fields: [tagId], references: [id])
  epc        String
  decision   ExitDecision
  reason     String?
  dwellMs    Int?
  relayFired Boolean      @default(false)
  alertId    String?
  at         DateTime     @default(now())

  @@index([storeId, at])
  @@index([decision])
}

enum ExitDecision { ALLOWED BLOCKED GRACE UNKNOWN_TAG }
```

</div>

#### מלאי צפוי וכללי התראה

<div dir="ltr">

```prisma
model ExpectedInventory {
  id        String   @id @default(uuid())
  storeId   String
  readerId  String                            // the FIXED reader guarding this zone
  epc       String
  addedAt   DateTime @default(now())
  removedAt DateTime?                         // legal check-out sets this
  removedBy String?
  reason    String?

  @@unique([readerId, epc])
  @@index([storeId])
}

model AlertRule {
  id      String @id @default(uuid())
  storeId String
  store   Store  @relation(fields: [storeId], references: [id])

  // Spec condition #1 + #2 — N consecutive mismatching cycles
  missingCycleThreshold Int @default(3)
  tamperCycleThreshold  Int @default(2)
  // Spec condition #3 — reader silence
  readerTimeoutSec      Int @default(120)

  // Spec channels — 4 of them
  channels     NotificationChannel[]
  relayEnabled Boolean @default(true)

  // Gate tuning
  gateDwellMs      Int @default(800)
  gateGracePeriodS Int @default(120)
  alertCooldownS   Int @default(60)

  isActive Boolean @default(true)

  @@unique([storeId])
}

model TagLifecycleEvent {
  id        String    @id @default(uuid())
  tagId     String
  tag       RfidTag   @relation(fields: [tagId], references: [id])
  fromState TagStatus?
  toState   TagStatus
  actorId   String?
  reason    String?
  at        DateTime  @default(now())

  @@index([tagId, at])
}
```

</div>

#### לוגי ערוצים ומצלמות

<div dir="ltr">

```prisma
model SmsLog {
  id         String    @id @default(uuid())
  to         String
  body       String
  provider   String
  externalId String?
  status     String
  error      String?
  sentAt     DateTime  @default(now())
  @@index([to, sentAt])
}

model EmailLog {
  id      String   @id @default(uuid())
  to      String
  subject String
  status  String
  error   String?
  sentAt  DateTime @default(now())
  @@index([to, sentAt])
}

// --- Future extension, chapter 19 ---
model Camera {
  id       String  @id @default(uuid())
  name     String
  storeId  String
  store    Store   @relation(fields: [storeId], references: [id])
  location String?
  streamUrl String?
  isActive Boolean @default(true)
  events   VideoEvent[]
  @@index([storeId])
}

model VideoEvent {
  id          String   @id @default(uuid())
  cameraId    String
  camera      Camera   @relation(fields: [cameraId], references: [id])
  storeId     String
  kind        String                       // motion | person | exit | manual
  startedAt   DateTime
  endedAt     DateTime?
  clipUrl     String?
  snapshotUrl String?
  @@index([storeId, startedAt])
}
```

</div>

### 6.5 להסרה

| מה | למה |
|---|---|
| כל מודלי SQLAlchemy ב‑`app/services/database.py`, `app/models/rfid_tag.py`, `app/models/store.py` | שכבת התמדה שנייה, לא מסונכרנת |
| 10 ההפניות ל‑`prisma_client.client.tagmapping` | הטבלה נמחקה במיגרציה `20260118094419_phase1_rfid_schema` — כל הפניה זורקת `AttributeError` |
| `TagStatus.ACTIVE` | כפילות סמנטית עם `REGISTERED` |

---

## 7. צינור האירועים

### 7.1 האירוע האחיד

<div dir="ltr">

```python
@dataclass(frozen=True)
class TagEvent:
    epc: str
    reader_id: str
    store_id: str
    seen_at: datetime
    rssi: int | None = None
    antenna: int | None = None
    cycle_id: str | None = None       # groups one full inventory cycle
    tamper: bool = False
    battery: int | None = None
    source: Literal["poll", "push", "handheld"] = "poll"
```

</div>

### 7.2 הצרכנים

<div dir="ltr">

```mermaid
flowchart LR
    A["Transport A<br/>TCP poll"] --> N["Normalizer"]
    B["Transport B<br/>TCP passive :4001"] --> N
    C["Handheld batch"] --> N
    N --> D["Dedup + debounce<br/>per (epc, reader)"]
    D --> BUS(("Event Bus"))
    BUS --> I["InventoryConsumer<br/>cycle diff vs ExpectedInventory"]
    BUS --> T["TheftConsumer<br/>GATE only"]
    BUS --> K["CartConsumer<br/>BATH only"]
    BUS --> W["WebSocketConsumer<br/>store-scoped rooms"]
    BUS --> P["PersistConsumer<br/>ScanEvent + tag.lastSeenAt"]
```

</div>

| צרכן | קורא מ | פועל על |
|---|---|---|
| `PersistConsumer` | כל הקוראים | כותב `ScanEvent`, מעדכן `RfidTag.lastSeenAt` / `lastReaderId` |
| `InventoryConsumer` | `FIXED`, `HANDHELD` | צובר מחזור, משווה מול `ExpectedInventory`, סופר מחזורים חריגים |
| `TheftConsumer` | `GATE` | מייצר `ExitEvent`, מחליט, מפעיל רלה, פותח `TheftAlert` |
| `CartConsumer` | `BATH` | מוסיף/מסיר `CartItem` בעגלה הפתוחה של האמבט |
| `WebSocketConsumer` | כל הקוראים | משדר לחדר של החנות בלבד |

### 7.3 Debounce ו‑Dedup

חובה, ובמיוחד בשער: במצב פסיבי הקורא פולט פריים לאותו EPC **עשרות פעמים בשנייה** כל עוד התג בשדה האנטנה.

| מנגנון | פרמטר | ברירת מחדל |
|---|---|---|
| Dedup בתוך מחזור | `(epc, readerId, cycleId)` | — |
| Dwell בשער | `AlertRule.gateDwellMs` | 800ms — נדרשות קריאות רצופות לפני החלטה |
| Cooldown להתראה | `AlertRule.alertCooldownS` | 60s לכל `(epc, readerId)` |
| חלון חסד אחרי תשלום | `AlertRule.gateGracePeriodS` | 120s — לקוח ששילם זה עתה לא ייחסם |

> **פער:** אף אחד מהמנגנונים הללו אינו קיים היום. `check_tag_payment_status` (`theft_detection.py:32`) נקרא לכל פריים, וכל קריאה יוצרת רשומת `TheftAlert`, רשומת `AlertRecipient` לכל בעל תפקיד, פוש ופעימת רלה.

---

## 8. ממשק ה-API

בסיס: `/api/v1`. תיעוד OpenAPI חי ב‑`/docs`.

### 8.1 מפת הראוטרים

| Prefix | קובץ | מצב |
|---|---|---|
| `/auth` | `endpoints/auth.py` | פעיל — ראה אזהרה למטה |
| `/users` | `endpoints/users.py` | פעיל (`GET /me` בלבד) |
| `/tags` | `endpoints/tag_registration.py` | פעיל |
| `/tags` | `routers/tags.py` | פעיל — **SQLAlchemy, ללא אימות, מוצל ע"י הקודם** |
| `/tag-mapping` | `endpoints/tag_mapping.py` | **מת** — כל 7 ה‑endpoints קוראים למודל `TagMapping` שנמחק |
| `/rfid-scan` | `endpoints/rfid_scan.py` | פעיל — 24 endpoints לשליטה בקורא |
| `/readers` | `endpoints/reader_config.py` | פעיל — **ללא אימות** |
| `/bath` | `endpoints/bath_cart.py` | פעיל — **ללא אימות, ללא תשלום אמיתי** |
| `/cart` | `endpoints/cart.py` | פעיל — **`/add` שבור** (פענוח QR) |
| `/payment` | `endpoints/payment.py` | פעיל — **`/confirm` לא מסמן תגים** |
| `/alerts` | `endpoints/alerts.py` | פעיל — ללא בידוד חנות |
| `/inventory` | `endpoints/inventory.py` (Prisma) | פעיל — snapshots נכשלים |
| `/inventory` | `routers/inventory.py` (SQLAlchemy) | **התנגשות prefix** |
| `/products` | `endpoints/verify.py` | **שבור** — relation חסר |
| `/products` | `routers/products.py` | **התנגשות prefix** |
| `/network` | `endpoints/network.py` | פעיל — **המקום היחיד עם בידוד רשת אמיתי** |
| `/notifications` | `endpoints/notifications.py` | פעיל |
| `/push` | `routers/web_push.py` | פעיל — **ללא אימות, חסר `await`** |
| `/stores`, `/exit-scan` | `routers/*.py` | פעיל — SQLAlchemy, ללא אימות |
| `/ws/rfid` | `routers/websocket.py` | פעיל — ללא אימות |

### 8.2 עקרונות ה‑API היעד

1. **כל endpoint דורש אימות**, למעט `/products/verify/*` ו‑`/products/scan/*` (ציבוריים בכוונה, לאימות מקוריות ע"י צרכן).
2. **`storeId` לעולם אינו מגיע מהלקוח** אלא נגזר מהטוקן; פרמטר `store_id` מותר רק ל‑`SUPER_ADMIN`/`NETWORK_MANAGER` ומאומת מול `businessId`.
3. **גרסה אחת** — כל הראוטרים תחת `/api/v1`; `app/routers/*` הישן מקופל פנימה.
4. **Webhooks נכנסים** — `POST /api/v1/payment/webhook/stripe` ו‑`POST /api/v1/payment/callback/tranzila`. שניהם חסרים היום, ולכן סליקה אסינכרונית אינה מטופלת.

---

## 9. הזרימות המרכזיות

### 9.1 תיוג מוצר

<div dir="ltr">

```mermaid
sequenceDiagram
    actor Op as Operator
    participant W as Web console
    participant API as Backend
    participant R as Reader
    participant P as Label printer

    Op->>W: open Tag Linking
    W->>API: POST /rfid-scan/start
    API->>R: Start Inventory
    R-->>API: EPC stream
    API-->>W: ws tag_scanned
    Op->>W: pick SKU + select tags
    W->>API: POST /tags/register {epc}
    API->>API: qrToken = base32(HMAC(epc))
    API->>API: RfidTag{status: UNREGISTERED, storeId}
    W->>API: POST /tags/{id}/link-product {productId}
    API->>API: status -> REGISTERED, TagLifecycleEvent
    API->>API: ExpectedInventory += epc
    W->>P: print label (QR + human-readable SKU)
```

</div>

**מצב:** עובד. `TagLinkingPage.tsx` (1147 שורות) מממש את שלושת השלבים מול API אמיתי.
**חסר:** רישום ל‑`ExpectedInventory` ו‑`TagLifecycleEvent`; `storeId` על התג.

### 9.2 Self‑checkout בסריקת QR

<div dir="ltr">

```mermaid
sequenceDiagram
    actor C as Customer
    participant M as Mobile app
    participant API as Backend
    participant PG as Payment gateway
    participant G as Gate

    C->>M: scan QR on label
    M->>API: POST /cart/add {qrToken}
    API->>API: lookup RfidTag by qrToken (indexed)
    API->>API: reject if isPaid or status != REGISTERED
    API->>API: CartItem + tag.status = IN_CART
    API-->>M: cart summary (real prices)
    C->>M: Pay
    M->>API: POST /payment/create-intent {cartId}
    API->>API: Order (server-side pricing)
    API->>PG: create intent
    PG-->>M: client secret
    C->>PG: authorise
    PG-->>API: webhook: succeeded
    API->>API: TX { Payment.COMPLETED, Order.PAID,<br/>tags -> isPaid, status = SOLD }
    API-->>M: receipt
    C->>G: walk out
    G->>API: TagEvent(at_gate)
    API-->>G: allowed (isPaid = true)
```

</div>

> **נקודה קריטית:** התמחור הוא **תמיד בצד השרת**, מתוך `Product.price`. הלקוח לעולם אינו שולח סכום.
> היום `mobile/server/index.ts` מסכם `priceInCents * qty` **מנתוני הלקוח** — פרצה שמאפשרת לשלם ₪1 על כל עגלה. ההערה בקוד עצמו מודה בכך.

**מצב:** **שבור לאורך כל הזרימה.** `/cart/add` נכשל בפענוח QR (פרק 5.2); המחירים ב‑`cart.py:86` קבועים `price_cents=0`; `/payment/confirm` פונה למודל שנמחק ולכן **לא מסמן שום תג**; אין webhook.

### 9.3 Self‑checkout באמבט

<div dir="ltr">

```mermaid
sequenceDiagram
    actor C as Customer
    participant M as Mobile app
    participant API as Backend
    participant B as Bath reader

    C->>M: scan bath QR  (BATH:xxxxxxxxxxxx)
    M->>API: POST /bath/{bathId}/session
    API->>API: Cart{source: BATH, bathReaderId, userId}
    C->>B: place items in tub
    C->>M: press Scan
    M->>API: POST /bath/{bathId}/scan-cycle
    API->>B: Inventory
    B-->>API: EPC list
    API->>API: reconcile cart with tub contents (add + remove)
    API-->>M: ws cart_updated
    C->>M: Pay
    Note over M,API: identical to 9.2 from here
```

</div>

**מצב:** **חלקי ולא בטוח.**
- העגלה היא `dict` ברמת המודול (`bath_cart.py:78`) — נמחקת ב‑restart, שגויה מעל worker אחד.
- `POST /bath/{id}/checkout` **מסמן את כל התגים כמשולמים בלי לגבות דבר**, בלי אימות משתמש, בלי רשומת `Payment`, ומתעלם מ‑`payment_method`. מחזיר `"התשלום בוצע בהצלחה!"` תמיד.
- אין אימות כלל על אף אחד מחמשת ה‑endpoints.
- הסנכרון הוא חד‑כיווני (`scan` מוסיף) — הוצאת פריט מהאמבט אינה מסירה אותו מהעגלה.

### 9.4 שער היציאה

<div dir="ltr">

```mermaid
sequenceDiagram
    participant G as Gate reader
    participant API as Backend
    participant DB as PostgreSQL
    participant N as Alert engine
    actor S as Staff

    G->>API: TCP connect (passive mode)
    loop continuous
        G-->>API: frame 0x0082 (EPC, RSSI)
    end
    API->>API: dedup + dwell >= gateDwellMs
    API->>DB: lookup tag by EPC
    alt tag.isPaid
        API->>DB: ExitEvent{ALLOWED}
    else within grace period
        API->>DB: ExitEvent{GRACE}
    else unknown EPC
        API->>DB: ExitEvent{UNKNOWN_TAG}
        Note right of API: log only, no alarm
    else unpaid
        API->>G: close Relay 1 (dry contact, 1s)
        API->>DB: ExitEvent{BLOCKED} + TheftAlert + tag.status=STOLEN
        API->>N: dispatch (relay + push + SMS + email)
        N-->>S: push notification
    end
```

</div>

**מצב:** **חלקי/שבור** — ראה פרק 11.

### 9.5 ספירת מלאי

<div dir="ltr">

```mermaid
sequenceDiagram
    participant F as FIXED reader
    participant API as Backend
    participant DB as PostgreSQL
    participant N as Alert engine

    loop every scanIntervalMs
        F-->>API: EPC list (one cycle)
        API->>API: cycleId, dedup
        API->>DB: InventorySnapshot + items
        API->>DB: read ExpectedInventory for this reader
        API->>API: diff = expected - scanned
        alt diff empty
            API->>DB: reader.lastSuccessfulScanAt = now
        else diff non-empty
            API->>API: consecutiveMismatch += 1
            alt consecutiveMismatch >= missingCycleThreshold
                API->>N: TAG_MISSING alert (list of EPCs)
            end
        end
    end
```

</div>

**קורא ידני:** אותו מנגנון, אך המחזור נפתח ידנית ומוגדר `sessionId`; הפער מוצג לעובד במכשיר במקום לייצר התראה.

**הוצאה חוקית:** `POST /inventory/check-out {epcs[], reason}` מסמן `ExpectedInventory.removedAt` ו‑`RfidTag.status = INACTIVE`, כך שהפריט **גורע מהמלאי הצפוי ואינו מפעיל התראה** — דרישה מפורשת באפיון.

**מצב:** **חסר לחלוטין.** אין `ExpectedInventory`, אין השוואה, אין ספירת מחזורים. `POST /inventory/snapshot` קיים אך נכשל בשקט (שדה `rssi` לא בסכמה).

### 9.6 אימות מקוריות

<div dir="ltr">

```mermaid
sequenceDiagram
    actor C as Consumer
    participant App
    participant API as Backend (public)
    App->>API: GET /products/scan/{qrToken}
    API->>API: lookup by qrToken
    alt not found
        API-->>App: is_authentic=false  "not in system, may be counterfeit"
    else status in (STOLEN, DAMAGED)
        API-->>App: is_authentic=false  "reported stolen or damaged"
    else
        API-->>App: is_authentic=true + manufacturer, production date,<br/>kashrut level, shochet, originality certificate
    end
```

</div>

**מצב:** **שבור** — ראה פרק 18.

---

## 10. מנוע המלאי

### 10.1 מודל ההשוואה

| מושג | מקור |
|---|---|
| **מלאי צפוי** | `ExpectedInventory` לכל `(readerId, epc)` — מה שאמור להיות באזור שהקורא שומר |
| **מלאי נסרק** | אצוות ה‑EPC של המחזור האחרון |
| **פער** | `expected − scanned` = חסר · `scanned − expected` = פריט לא צפוי |

התראה נשלחת רק אחרי **N מחזורים רצופים** עם אותו פער (`AlertRule.missingCycleThreshold`) — מונע רעש מהפרעות רדיו רגעיות. מחזור תקין מאפס את המונה **ומעדכן חותמת "סריקה מוצלחת אחרונה"**, בדיוק כדרישת האפיון.

### 10.2 מצבי הפעלה

| מצב | תיאור |
|---|---|
| **קליטה (enrollment)** | המערכת במצב סריקה; כל תג שנקרא נשמר ל‑`ExpectedInventory` |
| **שמירה (guard)** | סריקה רציפה והשוואה מתמדת |
| **ספירה יזומה** | קורא ידני, `sessionId`, תוצאה מוצגת ולא מייצרת התראה |

### 10.3 פריסות מיוחדות

| פריסה | דרישה מהאפיון | מודל |
|---|---|---|
| **מדף חכם** | התראה על כל פריט שהורד, או סטטיסטיקה על הורדות | `ScanEvent` + נגזרת `shelf_removed`/`shelf_returned` |
| **ארון/כספת חכמה** | נפתח בתג עובד; נרשם **מי פתח** ו**אילו פריטים נלקחו או הוחזרו** | `CabinetSession{userId, openedAt, closedAt}` + diff בין המחזור לפני ואחרי |

### 10.4 פעולות ניהול

- הוספת מוצרים ותגים באופן שוטף.
- עריכת תיאור הפריט המקושר לתג — **מחיר, תאריך תפוגה** ועוד.
- הוצאה חוקית מהמערכת (10.5 לעיל).

> **מצב מימוש:** `services/inventory.py` מכיל `take_snapshot` ו‑`get_current_stock` בלבד. **אין מלאי צפוי, אין השוואה, אין ספירת מחזורים, אין מדף/ארון חכם, אין הוצאה חוקית.** זהו הפער הגדול ביותר מול האפיון.

---

## 11. מנוע הגניבות ושער היציאה

### 11.1 אלגוריתם ההחלטה

<div dir="ltr">

```
on TagEvent(at_gate, epc):
    if dwell(epc, reader) < AlertRule.gateDwellMs:      return          # not settled yet
    if cooldown_active(epc, reader):                    return          # already handled

    tag = lookup(epc, storeId)

    if tag is None:              decision = UNKNOWN_TAG   # log, no alarm
    elif tag.isPaid:             decision = ALLOWED
    elif tag.paidAt within AlertRule.gateGracePeriodS:
                                 decision = GRACE
    elif tag.status == INACTIVE: decision = ALLOWED       # legally checked out
    else:                        decision = BLOCKED

    persist ExitEvent(decision, dwellMs)

    if decision == BLOCKED:
        fire_relay(reader, pulse_ms)                     # dry contact — works offline
        tag.status = STOLEN
        alert = TheftAlert(tag, reader, storeId)
        AlertEngine.dispatch(alert)
        start_cooldown(epc, reader, AlertRule.alertCooldownS)
```

</div>

**עקרונות:**
- **תג לא מוכר אינו מפעיל אזעקה** — רק נרשם. פריט של חנות אחרת או תג פגום לא יפעיל סירנה על לקוח תמים.
- **הרלה קודמת להתראה.** המגע היבש עובד גם כשאין רשת, בדיוק כדרישת האפיון.
- **כשל DB אינו משתיק את המנוע** — נרשם `ExitEvent{reason:"lookup_failed"}` ומופעלת התראה תפעולית.

### 11.2 מצב המימוש

| רכיב | מצב |
|---|---|
| זיהוי תג בשער | **עובד** — `tag_listener_service.py:211` מפעיל את הבדיקה על קוראים מסוג `GATE` |
| זיהוי הקורא | **שביר** — הקורא מזוהה לפי כתובת ה‑IP המקורית של החיבור הנכנס מול `RfidReader.ipAddress`. אי‑התאמה (NAT, DHCP) → הבדיקה **פשוט לא רצה** |
| dwell / cooldown | **חסר** — כל פריים מייצר התראה מלאה |
| תג לא מוכר | **שגוי** — `return True` (נחשב "משולם"), אין אפילו רישום |
| כשל DB | **שגוי** — `except: return True` משתיק את כל זיהוי הגניבות |
| הפעלת רלה | **שבור** — `from tag_listener_server import trigger_alarm` (`theft_detection.py:63`). הסקריפט הוזז ל‑`scripts/diagnostics/`, ולכן הייבוא נכשל תמיד והרלה **לעולם אינה מופעלת** |
| התראה למשתמש | **שבור** — פרק 12.3 |
| בידוד חנות | **חסר** — כל מנהל בכל רשת מקבל התראה על כל חנות |
| `ExitEvent` | **חסר** — אין תיעוד החלטות שער |

### 11.3 מימושים כפולים

קיימים **שלושה** מימושים חופפים לזיהוי גניבה:

| קובץ | מצב |
|---|---|
| `services/theft_detection.py` | היחיד הפעיל |
| `services/push_notification_service.py` | `send_theft_alert` + `check_gate_scan` — **אפס קוראים**, קוד מת |
| `routers/exit_scan.py` | צד SQLAlchemy, עם `# TODO: Actually send via channels` |

`exit_scan.py:117` אף בודק תפקידים בשם `ADMIN/MANAGER/SELLER` — **אוצר מילים שונה לגמרי** מזה של Prisma.

---

## 12. מנוע ההתראות

### 12.1 תנאי ההפעלה — לפי האפיון

| # | תנאי | פרמטר |
|---|---|---|
| 1 | רשימת התגים שהתקבלה שונה מהמלאי הצפוי, ב‑**N מחזורים רצופים** | `missingCycleThreshold` |
| 2 | זוהו תגים **פגומים/שהוסרו** ב‑**N מחזורים רצופים** | `tamperCycleThreshold` |
| 3 | **קורא רשום שלא דיווח** בתוך פרק זמן מוגדר | `readerTimeoutSec` |

בנוסף, המערכת מפיקה: `THEFT_ALERT` (תג לא משולם בשער), `PAYMENT`, `LOW_STOCK`, `SYSTEM`.

### 12.2 ערוצי המסירה — לפי האפיון

| # | ערוץ | מימוש יעד | מצב |
|---|---|---|---|
| 1 | **מגע יבש / רלה** — סירנה או התקן סמוך, פועל ללא רשת | פקודת GPIO/Relay לקורא | **שבור** — ייבוא כושל |
| 2 | **SMS** | ספק חיצוני + `SmsLog` | **חסר** |
| 3 | **פוש** | Web Push (VAPID) לווב, FCM למובייל | **שבור** |
| 4 | **אימייל** | ספק SMTP/API + `EmailLog` | **חסר** — `web/src/utils/emailService.ts` אף נמחק |

### 12.3 שלושת שירותי הפוש

| קובץ | טכנולוגיה | מצב |
|---|---|---|
| `services/push_service.py` | Web Push / VAPID (`pywebpush`) | **הפעיל היחיד.** `send_to_user()` מיושם נכון: שולף את מינויי המשתמש, שולח במקביל, מוחק מינויים שפגו (404/410) |
| `services/push_notification_service.py` | כתיבה ל‑DB + `logger.info("📱 Push sent")` | **קוד מת** — אפס קוראים |
| `services/push_notifications.py` | FCM (`firebase_admin`) | **קוד מת וגם stub** — בלוק `messaging.send()` מוער בהערה; הפונקציה רק מלוגגת ומחזירה `True` |

> **שני באגים שמבטלים את הפוש בפועל:**
>
> 1. `theft_detection.py:178` מעביר **`{"endpoint": "test"}` קבוע** כמינוי, במקום לקרוא ל‑`send_to_user()`. **אף בעל תפקיד לא מקבל אף פעם התראת גניבה אמיתית.**
> 2. `web_push.py:120` — `success = push_service.send_notification(...)` **ללא `await`**. אובייקט coroutine תמיד truthy, ולכן `POST /push/send-notification` מדווח "נשלח" לכל מינוי בלי לשלוח דבר.

### 12.4 מטריצת הנמענים

| התראה | `SUPER_ADMIN` | `NETWORK_MANAGER` | `STORE_MANAGER` | `EMPLOYEE` | `CUSTOMER` |
|---|---|---|---|---|---|
| `THEFT_ALERT` | הרשת שלו | הרשת שלו | **החנות שלו** | החנות שלו (אופציונלי) | — |
| `TAG_MISSING` / `TAG_REMOVED` | ✓ | ✓ | ✓ | — | — |
| `READER_OFFLINE` | ✓ | ✓ | ✓ | — | — |
| `LOW_STOCK` | ✓ | ✓ | ✓ | ✓ | — |
| `PAYMENT` | — | — | — | — | ✓ (שלו) |

האפיון קובע במפורש: **כל בעל תפקיד בחנות יוכל לראות פריטים שהשער זיהה כלא משולמים.**

> **פער:** `_get_stakeholders()` (`theft_detection.py:119`) מסנן **לפי תפקיד בלבד** — `SUPER_ADMIN`/`NETWORK_MANAGER`/`STORE_MANAGER` עם `receiveTheftAlerts=true`. אין סינון לפי חנות או רשת. `settings.ALERT_STAKEHOLDER_ROLES` קיים ב‑config אך אינו בשימוש.

### 12.5 Escalation

התראת גניבה שלא טופלה תוך `escalationAfterMin` מועברת לרמה הבאה (מנהל חנות → מנהל רשת) ומקבלת ערוץ נוסף (פוש → SMS). מיושם כמשימה תקופתית על `TheftAlert.resolved = false`.

---

## 13. אבטחה והרשאות

### 13.1 אימות

- **JWT** ב‑Bearer header. `SECRET_KEY` נדרש מהסביבה (אין ברירת מחדל — נכון).
- כניסה: `POST /auth/login` (אימייל+סיסמה, `passlib`), `POST /auth/google` (OAuth).
- הרשמה ציבורית כופה `role = CUSTOMER`.

> **פערים:**
> - **`POST /auth/dev-login` מנפיק טוקן לכל תפקיד ללא כל אישור**, ורשום בראוטר הפרודקשן (`endpoints/auth.py:65`). חייב לרדת או להיחסם מאחורי `ENV != production`.
> - `ACCESS_TOKEN_EXPIRE_MINUTES` ברירת מחדל **30000 דקות (~21 יום)**. יעד: 60 דקות + refresh token.
> - **שני מימושים** ל‑`get_current_user` (`core/deps.py:22` עם `OAuth2PasswordBearer` מול `api/dependencies/auth.py:22` עם `HTTPBearer`) הנבדלים באיזו claim הם קוראים. Endpoints שונים מייבאים מאחד מהם.
> - **שני מימושים** ל‑`get_db`: `core/deps.get_db` **מתחבר ומתנתק מלקוח ה‑Prisma הסינגלטון בכל בקשה** — בעיית connection churn, שכבר אולצה לעקיפה ב‑`network.py:14`.

### 13.2 תפקידים והרשאות

| תפקיד | תחום | יכולות |
|---|---|---|
| `SUPER_ADMIN` | כל המערכת | הכול, כולל אשף טכנאי והגדרות קורא |
| `NETWORK_MANAGER` | רשת אחת | חנויות, משתמשים, קוראים, BI ברמת רשת |
| `STORE_MANAGER` | חנות אחת | מלאי, התראות, עובדים, BI ברמת חנות |
| `EMPLOYEE` | חנות אחת | תיוג, ספירה, טיפול בהתראות |
| `CUSTOMER` | עצמו | עגלה, תשלום, הזמנות |

**אכיפה:** דרך `Depends(requires_any_role([...]))`. הדקורטור `requires_role` (`permissions.py:12`) **אינו בשימוש ואף שבור** — מזריק `current_user` ל‑`**kwargs` אחרי ש‑FastAPI כבר פתר את החתימה. לניקוי.

> **פער:** **~40 endpoints ללא אימות כלל** — כולל CRUD קוראים (`reader_config.py`, כל 11), `DELETE /stores/{id}`, `POST /exit-scan/mark-paid`, כל 5 ה‑endpoints של האמבט (כולל checkout), ושידור פוש. גם `WS /ws/rfid` פתוח.

### 13.3 בידוד רב‑דיירי

<div dir="ltr">

```
Business ─┬─ Store ─┬─ Product
          │         ├─ RfidReader
          │         ├─ RfidTag        (NEW scope)
          │         ├─ Cart / Order / Payment
          │         └─ TheftAlert / ExitEvent
          └─ User (businessId, storeId?)
```

</div>

**מנגנון האכיפה:** dependency יחיד `store_scope(current_user)` שמחזיר את קבוצת ה‑`storeId` המותרת לפי התפקיד. כל שאילתה על ישות תפעולית חייבת לכלול `where: { storeId: { in: scope } }`.

> **פער:** בידוד מיושם היום **בשני מקומות בלבד** — `network.py:98` ו‑`network.py:178`. בכל שאר המקומות: `reader_config.list_readers` מקבל `store_id` **כפרמטר מהלקוח ללא אימות** (והשמטתו מחזירה את כל הקוראים בכל הרשתות); `alerts.list_theft_alerts` מסנן לפי `resolved` בלבד; ול‑`RfidTag` אין `storeId` בכלל, כך שבידוד ברמת תג הוא **בלתי אפשרי מבנית** היום.

### 13.4 סודות ומפתחות

| מפתח | מצב |
|---|---|
| `SECRET_KEY` | נדרש מהסביבה — תקין |
| `TAG_ENCRYPTION_KEY` | **לא מוגדר ב‑`Settings`** — נקרא ב‑`os.getenv` ישיר. בהיעדרו נוצר **מפתח אקראי לכל תהליך**, וכל QR קודם הופך לבלתי‑פענוח (`tag_encryption.py:36`) |
| `VAPID_PRIVATE_KEY` | קיים |
| מפתחות סליקה | `STRIPE_*`, `TRANZILA_*`, `NEXI_*` |
| מפתח Stripe במובייל | **מקומיט בקוד** כברירת מחדל ב‑`mobile/app/_layout.tsx` |

### 13.5 CORS, קצב ותעבורה

> **פערים:**
> - `allow_origins` כולל `"*"` **יחד עם `allow_credentials=True`** (`config.py:40`, `main.py:181`). דפדפנים דוחים את הצירוף הזה — יש לרשום origins מפורשים.
> - **Rate limiting מנוטרל** — `slowapi` מוער ב‑`main.py:51-56,189-191` וגם ב‑`requirements.txt`.
> - אין CSRF/replay protection על ה‑webhooks (שעדיין לא קיימים).

### 13.6 היקף PCI

המערכת **אינה נוגעת בנתוני כרטיס**. הסליקה מתבצעת מול Stripe (PaymentSheet / Elements) או דף מתארח של Tranzila. המערכת שומרת `externalId` בלבד. זה שומר את ההיקף ב‑SAQ‑A.

---

## 14. זמן אמת — WebSocket

**נקודת קצה:** `WS /ws/rfid`

| אירוע | כיוון | מתי |
|---|---|---|
| `welcome` | שרת → לקוח | בחיבור |
| `pong` | שרת → לקוח | מענה ל‑`{"command":"ping"}` |
| `subscribed` | שרת → לקוח | מענה ל‑`subscribe` |
| `tag_scanned` | שרת → לקוח | כל קריאת תג |
| `theft_alert` | שרת → לקוח | החלטת `BLOCKED` בשער |
| `cart_updated` | שרת → לקוח | **חדש** — שינוי בעגלת אמבט |
| `reader_status` | שרת → לקוח | **חדש** — חיבור/ניתוק/heartbeat |
| `error` | שרת → לקוח | פקודה לא מוכרת / JSON פגום |

**שינויים נדרשים:**

1. **אימות** — טוקן ב‑query או בהודעה ראשונה; ניתוק אם אינו תקף.
2. **חדרים לפי חנות** — היום `ConnectionManager` מחזיק `List[WebSocket]` שטוח אחד, וכל אירוע נשלח **לכל המחוברים בכל הרשתות**.
3. **מבנה אחיד ל‑`tag_scanned`** — היום שני מבנים שונים משני מסלולי הקליטה.
4. **Heartbeat יזום מהשרת** — היום ה‑docstring ממליץ שהלקוח יעשה זאת.
5. **Backoff אקספוננציאלי בלקוח** — היום `useWebSocket.ts` מתחבר מחדש כל 3 שניות קבועות.

---

## 15. אפליקציית הווב

**Stack:** React 19.2 · TypeScript · Vite 7 · react-router 7 · Zustand 5 · styled‑components 6 · `@zxing` · `qrcode.react` · Recharts · Vitest + Playwright. עברית RTL, גופן Heebo.

### 15.1 המסכים

| נתיב | תפקידים | תיאור | מצב |
|---|---|---|---|
| `/dashboard` | כולם | רשת קוראים חיה, פעולות מהירות, ווידג'ט תגים חי | חלקי — קוראים אמיתיים, סטטיסטיקות קשיחות |
| `/readers` | ADMIN, NET | CRUD קוראים | **מלא** |
| `/reader-settings` | ADMIN | שליטה נמוכת‑רמה: הספק, רלה, רשת, סף RSSI, שער | **מלא** |
| `/technician-wizard` | ADMIN | אשף התקנה בן 4 שלבים | כמעט מלא — בדיקת טווח "בקרוב" |
| `/tag-scanner` | ADMIN, NET, STORE | סריקה חיה, יצירת QR | מלא — אך יצירת ה‑QR היא `btoa()`, לא הצפנה |
| `/tag-linking` | ADMIN, NET, STORE | מוצר → תגים → הדפסה | **מלא** |
| `/tag-mapping` | כולם | מיפוי QR ↔ EPC | **מת** — ה‑API מאחוריו קורא למודל שנמחק |
| `/bath-setup` | ADMIN, NET, STORE | הגדרת אמבט + QR | **מלא** |
| `/exit-gate` | ADMIN, NET, STORE | ניטור שער והתראות | **סימולציה בלבד** — שני כפתורים עם `Math.random()`, ללא API וללא WebSocket |
| `/stores` | ADMIN, NET | CRUD סניפים | חלקי — סטטיסטיקות מדומות |
| `/users` | ADMIN, NET | ניהול משתמשים | **קליפה** — מערך מקומי, אפס קריאות API |
| `/store-bi` | ADMIN, NET, STORE | BI: מכירות, קטגוריות, שעות, מוצרים מובילים | **פיקטיבי לגמרי** — כל הגרפים אפסים קשיחים |
| `/transactions` | ADMIN, NET, STORE | טרנזקציות + 6 מסננים | **קליפה** — `useState([])` ללא setter |
| `/payments` | כולם | חשבונות בנק ותשלומים | **קליפה** |
| `/notifications` | כולם | פיד התראות | **סטטי** — JSX קשיח |
| `/notification-settings` | כולם (חוסם CUSTOMER) | מטריצת ערוצים לכל אירוע/עובד/סניף | **מדומה** — 3 שמות ו‑3 סניפים קשיחים; המתגים רק מלוגגים |
| `/settings` | כולם | שפה, מטבע, מצב כהה, ערוצים, מיתוג | מעורב — הבלוק העסקי הוא `alert()` בלבד |
| `/customer-cart` | כולם | **המסך היחיד ללקוח** — מצלמה → עגלה → תשלום | חצי — ראה למטה |
| `/catalog` | כולם | קטלוג מוצרים | **מת** — `loadProducts()` לא נקרא אף פעם |
| `/orders` | כולם | היסטוריית הזמנות | **מיותם** — נכתב רק ע"י `paySimple()` שאיש לא קורא |
| `/containers` | כולם | מיכלים + QR | localStorage בלבד, מנותק מזרימת האמבט האמיתית |

### 15.2 פערים מרכזיים בחזית

1. **אין ספק תשלום מחובר לווב כלל.** `handlePayment()` ב‑`CustomerCartPage` שולח `/bath/:id/checkout` עם `payment_method: 'card'` קשיח ומציג ✅ ירוק.
2. **סריקת ברקוד מוצר תמיד נכשלת** — הקטלוג ריק, ולכן רק QR עם קידומת `BATH:` עובד.
3. **מצב כהה לא עובד.** `App.tsx` מזין `darkTheme` ל‑`ThemeProvider` כראוי, אך רק **2 קבצים** קוראים `props.theme`; ~30 מייבאים את אובייקט ה‑light הסטטי.
4. **i18n מאומץ ב‑6 מתוך 21 עמודים.** בשאר — עברית קשיחה ב‑JSX. `he.ts` ו‑`en.ts` בדוקים בזמן קומפילציה (`TranslationKeys = typeof en`) אך הלוקאל האנגלי בלתי נגיש בפועל.
5. **האפליקציה אינה PWA להתקנה** — אין `manifest.json`, `public/icons/` ריקה למרות ש‑`index.html` מפנה אליה, ו‑`sw.js` הוא push בלבד ללא `install`/`fetch`. `lib/pwa/registerSW.ts` הוא stub ריק מתועד.
6. **חוסר עקביות RBAC** — הסרגל מציג `/reader-settings` ו‑`/technician-wizard` ל‑`NETWORK_MANAGER`, אך ה‑router מגביל ל‑`SUPER_ADMIN`; לחיצה זורקת ל‑dashboard.
7. **החלפת תפקיד מאפסת את הטוקן** — `TopBar` קורא `login(role)` בלי טוקן, וכל בקשה עוקבת יוצאת ללא אימות.
8. **3 עמודים משתמשים ב‑`axios` גולמי ללא Bearer** (`CustomerCartPage`, `BathSetupPage`, `TechnicianWizardPage`) — אין `axios.defaults` ואין interceptors.
9. **מסלולים שאינם קיימים** אך מוזכרים בקוד ובבדיקות: `/orders/:id/success`, `/scan/:storeId`, `/login`.
10. **שני מודלי עגלה מקבילים** — `cartSlice` ב‑Zustand מול `useState` מקומי ב‑`CustomerCartPage`.

### 15.3 מערכת העיצוב

קיימת תשתית tokens אמיתית: `styles/theme_base.ts` (spacing, radius, shadows, typography, transitions, zIndex, breakpoints) ו‑`styles/theme.ts` ("Titanium White Enterprise") עם `lightTheme` ו‑`darkTheme` מלאים, כולל צבעי badge לתפקידים.

**חסר:** primitives משותפים. אין `Button`/`Input`/`Card`/`Table` — כל עמוד מגדיר משלו. יעד: חילוץ ל‑`components/ui/`.

---

## 16. אפליקציית המובייל

**Stack:** Expo ~54 · expo-router · React Native 0.81 · `expo-camera` · `@stripe/stripe-react-native` · Zustand.

**זרימת הלקוח:** `ScanScreen` (מצלמה, QR + EAN/UPC, debounce שנייה) → `CartScreen` (כמויות, סכום) → `PayScreen` (Stripe PaymentSheet).

> **הממצא המרכזי: המובייל הוא מוצר נפרד ואינו מדבר עם ה‑backend הראשי.**
>
> | | ווב | מובייל |
> |---|---|---|
> | שרת | FastAPI `:8000` | Express `:3002` (`mobile/server/index.ts`) |
> | שפה | עברית RTL | אנגלית LTR |
> | קטלוג | API | **object literal קשיח בן 2 פריטים** בתחתית `ScanScreen.tsx` |
> | אימות | JWT | אין |
> | RFID / אמבט | כן | אין |
> | תשלום | אין | Stripe |
>
> שתי האפליקציות אינן חולקות קוד, טיפוסים, API או מודל מוצר.

**פערים נוספים:**
- `mobile/PAYMENT_STATUS.md` טוען שקיים מצב Mock — **ב‑`PayScreen` אין ענף כזה בכלל**. עם `MVP_MODE: true` וללא שרת פעיל, מסך התשלום נתקע ב‑"Payment Error".
- `mobile/server/index.ts` מסכם מחירים **מנתוני הלקוח** — פרצת תמחור. ההערה בקוד מודה: *"In real life, re-price on server using product IDs"*.
- מפתח Stripe publishable מקומיט בקוד; `extra` מוגדר פעמיים ב‑`app.json` כך שהבלוק בשורש אינו נקרא.
- `@tanstack/react-query` ו‑`nativewind` מותקנים ואינם בשימוש; `app/modal.tsx` הוא boilerplate של Expo.

**יעד:** המובייל הופך ללקוח של אותו `/api/v1` — אימות JWT, קטלוג מהשרת, אותה זרימת עגלה/תשלום, סריקת QR של אמבט, עברית RTL, ורישום פוש דרך FCM.

---

## 17. BI ודוחות

האפיון דורש שלושה דוחות ליבה:

| דוח | חישוב | מקור נתונים |
|---|---|---|
| **כמה פעמים נמכר מוצר מסוג מסוים** | `count(OrderItem)` לפי `productId` בטווח תאריכים | `Order` + `OrderItem` |
| **רמת מלאי ברשת או בסניף, למוצר או לקבוצת מוצרים** | `count(RfidTag)` לפי `status = REGISTERED` בקיבוץ `storeId`/`productId` | `RfidTag` |
| **כמה פעמים מוצר הורד ממדף והוחזר אליו** | ספירת מעברי `seen → not_seen → seen` על אותו EPC בקורא `FIXED` | `ScanEvent` |

**דוחות נוספים:** אחוז שרידה (shrinkage), התראות לפי סוג וסניף, זמינות קוראים, ממוצע זמן טיפול בהתראה, המרת עגלה לתשלום.

**מצב:** **חסר לחלוטין.** `StoreBIPage.tsx` מציג גרפי Recharts יפים שכל הנתונים בהם **מערכי אפסים קשיחים**, ומסנן התאריכים אינו משנה דבר.

---

## 18. אימות מקוריות

**נקודות קצה ציבוריות** (ללא אימות — בכוונה, זהו שירות לצרכן):

<div dir="ltr">

```
GET /api/v1/products/verify/{tagId}    # by EPC or tag id
GET /api/v1/products/scan/{qrToken}    # by printed QR
```

</div>

**תגובה:** `is_authentic`, תיאור המוצר, **יצרן**, **תאריך ייצור**, **פרטי כשרות** (מי השוחט, רמת הכשרות), **תעודת מקוריות**, וחנות.

**כללי החלטה:** לא נמצא → "ייתכן שאינו מקורי". `status ∈ {STOLEN, DAMAGED}` → אזהרה. אחרת → מאומת.

> **פערים:**
> 1. שתי השאילתות מעבירות `include={"product": {"include": {"store": True}}}` — **אך ל‑`RfidTag` אין relation בשם `product`**. Prisma דוחה → 500 בכל קריאה.
> 2. השדות `manufacturer`, `productionDate`, `kosherInfo`, `originalityCert` נקראים דרך `hasattr()` — **הם אינם קיימים בסכמה כלל** ולכן תמיד `None`.
> 3. `verify_by_qr` מסתמך על `decrypt_qr`, שנכשל תמיד (פרק 5.2).
>
> **תיקון:** הוספת ה‑relation, הוספת השדות לסכמה (או מודל `ProductProvenance` נפרד), ומעבר ל‑lookup לפי `qrToken`.

---

## 19. מצלמות — הרחבה עתידית

לא נבנה בגרסה זו. המסמך מגדיר את התפר כדי שההוספה לא תדרוש שינוי ארכיטקטוני.

### 19.1 מודל

`Camera` (סניף, מיקום, `streamUrl`) ו‑`VideoEvent` (`kind`, `startedAt`, `endedAt`, `clipUrl`, `snapshotUrl`) — ראה פרק 6.4.

### 19.2 קורלציה

<div dir="ltr">

```
on ExitEvent(BLOCKED) at store S, time T:
    clips = VideoEvent where storeId = S
                        and startedAt <= T + Δ
                        and (endedAt is null or endedAt >= T - Δ)
    TheftAlert.snapshotUrl = nearest(clips).snapshotUrl
```

</div>

`Δ` ברירת מחדל 10 שניות. הקורלציה היא **זמן + סניף בלבד** — אין צורך בזיהוי אובייקטים כדי לצרף תמונה להתראה.

### 19.3 תפר האינטגרציה

- `POST /api/v1/cameras/{id}/events` — המצלמה או ה‑NVR דוחפים אירועים.
- `snapshotUrl` על `TheftAlert` — החזית מציגה תמונה בכרטיס ההתראה.
- אחסון קליפים באובייקט‑סטור חיצוני; המערכת שומרת URL בלבד.

### 19.4 מחוץ לתחום

זיהוי פנים, ספירת אנשים, ANPR, אנליטיקת התנהגות. נושאי פרטיות ורגולציה (GDPR / חוק הגנת הפרטיות) מחייבים אפיון נפרד לפני כל מימוש.

---

## 20. תשתית ופריסה

### 20.1 סביבת פיתוח

<div dir="ltr">

```bash
# Everything at once, from Tagid-RF/
docker compose up -d          # postgres:15 (:5435) + pgadmin (:8080) + be (:8000) + web (:5173)

# Or per service
cd be  && uvicorn app.main:app --reload      # :8000, docs at /docs
cd web && npm run dev                        # :5001, proxies /api and /ws to :8000
cd mobile && npx expo start
```

</div>

### 20.2 פרודקשן — Railway

- **Build:** Dockerfile, לפי `be/railway.toml`.
- **Start:** `Procfile` — `prisma generate && prisma migrate deploy && uvicorn app.main:app --host=0.0.0.0 --port=$PORT`.
- **Health:** `GET /`, `/health`, `/healthz`.
- **רשת פנימית:** IPv6 בלבד; יש לבצע bind ל‑`0.0.0.0`. ראה `RAILWAY-CONFIG.md`.
- **דומיין:** `app.tagid-rf.com`.

> **פער:** `endpoints/network.py` מקודד קשיח `https://app.tagid.com/...` בארבעה מקומות (שורות 75, 112, 155, 181) — **דומיין שגוי**. ה‑QR של הרשת והסניף מפנים ליעד לא נכון.

### 20.3 משתני סביבה

| משתנה | חובה | הערה |
|---|---|---|
| `DATABASE_URL` | ✓ | PostgreSQL |
| `SECRET_KEY` | ✓ | חתימת JWT |
| `TAG_ENCRYPTION_KEY` | ✓ | **חסר מ‑`Settings` — יש להוסיף** |
| `VAPID_PRIVATE_KEY` / `VAPID_CLAIMS_SUB` | ✓ | Web Push |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | לפי ספק | ה‑webhook secret חסר |
| `TRANZILA_*` / `NEXI_*` | לפי ספק | |
| `ALLOWED_ORIGINS` | ✓ | חייב להחליף את `"*"` |
| `SMS_PROVIDER_*` / `SMTP_*` | ✓ | **חדשים** — ערוצי ההתראה החסרים |

### 20.4 CI/CD

`.github/workflows/`: `backend-ci.yml` (Python 3.13 · `prisma generate` · black/isort/flake8 · pytest+coverage), `frontend-ci.yml` (Node 20 · `npm ci` · tsc · eslint · vitest · build · Playwright), `deploy.yml`.

**להוספה:** בדיקת סחף מיגרציות (`prisma migrate diff`) — הייתה תופסת את מחיקת `TagMapping` בעודה עם 10 הפניות חיות בקוד.

---

## 21. בדיקות

### 21.1 הפירמידה היעד

| רמה | היקף | כלי |
|---|---|---|
| **Unit** | פענוח פרוטוקול, אלגוריתם החלטת שער, diff מלאי, תמחור | pytest, Vitest |
| **Integration** | endpoints מול **PostgreSQL אמיתי** (testcontainers), טרנזקציות | pytest + Prisma |
| **Contract** | Webhooks של ספקי סליקה מול payloads מוקלטים | pytest |
| **Hardware sim** | הרכבת פריימים מבייטים מוקלטים של M‑200, כולל פריימים חלקיים | pytest |
| **E2E** | 20 specs של Playwright | Playwright |

### 21.2 המצב היום — ובעיה מבנית

1122 פונקציות בדיקה ב‑149 קבצים. אך:

> **`tests/conftest.py` מדמה את כל גבול ה‑I/O ברמת המודול** — `create_engine`, `get_settings` (כ‑`MagicMock`), `firebase_admin`, `Prisma.connect`, ואת **מאפיין `PrismaClient.client` עצמו**, שמוחלף במימוש ידני. רשימת המודלים המדומה **כוללת את `tagmapping`** (`tests/conftest.py:94`) — הטבלה שנמחקה.
>
> **התוצאה: חבילת הבדיקות מסתירה באופן פעיל את שלושת הבאגים החמורים ביותר.** 16 בדיקות עוברות על ראוטר `/tag-mapping` שקורס בפרודקשן, ו‑14 נוספות על `mark_order_tags_as_paid`.
>
> כיוון ש‑`mock_settings` הוא `MagicMock`, כל `settings.X` הוא truthy — ולכן לוגיקת ה‑gating (`if not settings.VAPID_PRIVATE_KEY`) לעולם אינה נבדקת במסלול השלילי.
>
> בדיקות ריבוי‑הקוראים מאשרות `status_code in (200, 403)` ו‑`(200, 404, 403)` — **עוברות בין אם הפיצ'ר עובד ובין אם הוא שבור לחלוטין.**

**כיסוי:** `coverage.xml` המקומיט מדווח **36.8% שורות, 0% ענפים**. `cash_gateway` ו‑`tranzila` ב‑**0%**.

**קבצי בדיקה ריקים** (אפס `def test_`): `test_exit_scan.py`, `test_additional_services.py`, `test_rfid_reader_mock.py`, `test_stripe_extended.py`, `test_tranzila_extended.py`.

### 21.3 E2E

20 specs (`web/e2e/`) — כיסוי טוב של RBAC וניווט (`role-based-sidebar.spec.ts` בודק את המטריצה המלאה), אך כמעט כל assertion הוא "העמוד נטען / הכותרת מוצגת / אין שגיאות קונסול". מעט מאוד התנהגות — מה שצפוי, כי לרוב העמודים אין נתונים.

`bath-cart.spec.ts` בודק `/scan/store_abc123` ו‑`mocked-comprehensive.spec.ts` בודק `/orders/123/success` — **שני מסלולים שאינם רשומים**, כך שה‑catch‑all שולח ל‑dashboard וה‑assertion עובר במקרה.

---

## 22. מיפוי פערים

### P0 — שוברי תפקוד

| # | ממצא | מקור |
|---|---|---|
| 1 | מודל `TagMapping` נמחק במיגרציה אך **10 הפניות נשארו**. ראוטר `/tag-mapping` מת, ו‑`POST /payment/confirm` **מחזיר 200 בלי לסמן שום תג** — החריגה נבלעת | `payment.py:404,416` · `migration.sql:32` |
| 2 | אין מסלול תשלום עובד. `bath/{id}/checkout` הוא היחיד שמסמן `isPaid` — בלי לגבות, בלי אימות, בלי `Payment` | `bath_cart.py:233` |
| 3 | **שלוש סכמות QR לא תואמות** — כל נתיבי הפענוח שבורים לצמיתות | `tag_registration.py:111` מול `tag_encryption.py:56` |
| 4 | פוש להתראת גניבה נשלח ל‑`{"endpoint": "test"}` — **אף אחד לא מקבל התראה** | `theft_detection.py:178` |
| 5 | `verify.py` משתמש ב‑relation שאינו קיים → 500 בכל קריאה | `verify.py:42` |
| 6 | `POST /push/send-notification` חסר `await` — מדווח "נשלח" בלי לשלוח | `web_push.py:120` |
| 7 | `take_snapshot` כותב `rssi` לשדה שאינו בסכמה → כל snapshot נכשל בשקט | `services/inventory.py:55` |
| 8 | `trigger_alarm` מיובא ממודול שהוזז → **הרלה לעולם אינה מופעלת** | `theft_detection.py:63` |

### P0 — אבטחה

| # | ממצא | מקור |
|---|---|---|
| 9 | **~40 endpoints ללא אימות** — CRUD קוראים, מחיקת סניף, `mark-paid`, checkout, שידור פוש | `routers/*`, `reader_config.py`, `bath_cart.py`, `web_push.py` |
| 10 | `POST /auth/dev-login` מנפיק טוקן לכל תפקיד ללא אישור, בפרודקשן | `endpoints/auth.py:65` |
| 11 | אין בידוד לפי חנות/רשת; `store_id` מגיע מהלקוח; ל‑`RfidTag` אין `storeId` | `alerts.py:62`, `reader_config.py:110`, `theft_detection.py:119` |
| 12 | `CORS "*"` עם `allow_credentials=True`; טוקן ל‑21 יום; rate limiting מנוטרל | `config.py:40`, `main.py:181` |
| 13 | `TAG_ENCRYPTION_KEY` לא ב‑`Settings` — מפתח אקראי לכל תהליך | `tag_encryption.py:36` |
| 14 | WebSocket ללא אימות, broadcast גלובלי | `websocket.py:16` |
| 15 | מפתח Stripe מקומיט; `mobile/server` מתמחר מנתוני הלקוח; החלפת תפקיד מאפסת טוקן; 3 עמודים שולחים `axios` ללא Bearer | `mobile/app/_layout.tsx`, `mobile/server/index.ts`, `TopBar.tsx` |

### P1 — פערים מול האפיון

| # | ממצא |
|---|---|
| 16 | **מנוע "מלאי צפוי מול נסרק" לא קיים** — ספירת N מחזורים, ליבת האפיון, חסרה לגמרי |
| 17 | מ‑4 ערוצי ההתראה: SMS, אימייל ומגע יבש חסרים; פוש שבור |
| 18 | **אין debounce** — כל פריים מייצר התראה, רשומות ופעימת רלה |
| 19 | תג לא מוכר נחשב "משולם"; כשל DB משתיק את כל זיהוי הגניבות (`return True`) |
| 20 | **HANDHELD לא ממומש כלל; FIXED הוא `pass` ריק** |
| 21 | `ConnectionMethod` (WIFI/CELLULAR) — שדה מת |
| 22 | **אין heartbeat** — `status`/`lastSeen` לא נכתבים, `READER_OFFLINE` לא נפלט |
| 23 | 5 מתוך 28 פקודות M‑200; GPIO 0/2, Gate Control 0/3; `strict_crc=False` תמיד |
| 24 | אין Stripe webhook ואין Tranzila callback; Nexi שומר state ב‑instance שנוצר מחדש בכל בקשה |
| 25 | עגלות ב‑dict בזיכרון — נעלמות ב‑restart |
| 26 | זיהוי הקורא בשער לפי IP מקור — שביר תחת NAT/DHCP |
| 27 | קוד כפול/מת: 3 שירותי פוש · 2 `get_current_user` · 2 `get_db` · 2 ראוטרי inventory באותו prefix · `cash_provider` מיותם · `requires_role` שבור |
| 28 | דומיין שגוי `app.tagid.com` ב‑4 מקומות ב‑`network.py` |

### P1 — חזית

| # | ממצא |
|---|---|
| 29 | 6 עמודים הם קליפה ללא נתונים: Transactions, Payments, UserManagement, StoreBI, Notifications, ExitGate |
| 30 | אין ספק תשלום מחובר לווב; סריקת ברקוד תמיד נכשלת |
| 31 | מצב כהה לא עובד (2 קבצים מול ~30) |
| 32 | i18n ב‑6 מתוך 21 עמודים |
| 33 | אינה PWA להתקנה — אין manifest, אין icons, SW ללא caching |
| 34 | סרגל צד מול router חלוקים על RBAC |
| 35 | **Mobile הוא מוצר נפרד** — אנגלית, Express :3002, קטלוג קשיח, ללא RFID |
| 36 | מסלולים מפוברקים: `/orders/:id/success`, `/scan/:storeId`, `/login` |

### P1 — בדיקות ותיעוד

| # | ממצא |
|---|---|
| 37 | `conftest.py` מדמה את לקוח Prisma כולל `tagmapping` — **הבדיקות מסתירות את הבאגים החמורים ביותר** |
| 38 | כיסוי 36.8% שורות, 0% ענפים; assertions מסוג `status_code in (200,403)` |
| 39 | תיעוד שגוי להחלפה: `web/ARCHITECTURE.md`, `mobile/PAYMENT_STATUS.md`, `mobile/README.md` |

---

## 23. תוכנית מימוש

### שלב 1 — עצירת הדימום (P0)

הפיצ'רים שנראים עובדים אך אינם. ללא שלב זה אין מערכת לפרוס.

1. הסרת 10 ההפניות ל‑`TagMapping`; החלפת `mark_order_tags_as_paid` בעדכון דרך `Order` → `OrderItem` → `RfidTag`.
2. **סכמת QR אחת** — `qrToken`, מיגרציה מ‑`encryptedQr`, החלפת כל נתיבי הפענוח ב‑lookup.
3. תיקון `verify.py` — הוספת relation `product` והשדות החסרים.
4. תיקון `take_snapshot` — הוספת `rssi` לסכמה.
5. תיקון הפוש — `send_to_user()` במקום `{"endpoint":"test"}`; הוספת ה‑`await` החסר.
6. תיקון הרלה — קריאה ל‑`control_relay` דרך `ReaderManager` במקום ייבוא מסקריפט.
7. אימות על כל endpoint; הסרת `dev-login` מהפרודקשן; `ALLOWED_ORIGINS` מפורש; תוקף טוקן 60 דק'.
8. `TAG_ENCRYPTION_KEY` ל‑`Settings`, כשלון מפורש בהיעדרו.

### שלב 2 — ליבה ארכיטקטונית

9. הסרת שכבת SQLAlchemy; Prisma כמקור אמת יחיד; `ScanEvent` מחליף את `rfid_scan_history`.
10. `TagEvent` + Event Bus; איחוד שני מסלולי הקליטה; מבנה `tag_scanned` אחיד.
11. `storeId` על `RfidTag`/`TheftAlert`/`Payment`; dependency `store_scope` ואכיפה בכל שאילתה.
12. `Cart`/`CartItem`/`Order`/`OrderItem` ב‑DB; מסלול תשלום יחיד עם תמחור בצד שרת בטרנזקציה; webhooks ל‑Stripe ו‑Tranzila.
13. `AlertRule` + debounce, dwell, cooldown, חלון חסד; `ExitEvent`.
14. Heartbeat לקוראים + `READER_OFFLINE`.

### שלב 3 — סגירת הפער מול האפיון

15. **מנוע המלאי** — `ExpectedInventory`, השוואת מחזורים, ספירת N רצופים, הוצאה חוקית.
16. **קורא תקרתי** — מדף חכם וארון חכם (מי פתח, מה נלקח).
17. **קורא ידני** — ספירה יזומה, אצוות, בדיקת תגים לא משולמים.
18. **ערוצי התראה** — SMS ואימייל; מגע יבש דרך פקודות GPIO/Relay שיושלמו בדרייבר.
19. `ConnectionMethod` — חשיפת Wi‑Fi וסלולר ב‑API (הפקודות כבר בדרייבר).
20. `TamperState` וזיהוי הסרת מדבקה.

### שלב 4 — חזית ומוצר

21. חיבור 6 עמודי הקליפה לנתונים אמיתיים; BI על שאילתות אמיתיות.
22. תשלום אמיתי בווב; תיקון סריקת הברקוד.
23. איחוד המובייל לאותו `/api/v1` — אימות, קטלוג מהשרת, עברית RTL, אמבט.
24. תיקון מצב כהה; אימוץ i18n בכל העמודים; `manifest.json` והפיכה ל‑PWA.
25. יישור RBAC בין הסרגל ל‑router; תיקון החלפת התפקיד; interceptor ל‑`axios`.
26. **בדיקות אינטגרציה מול PostgreSQL אמיתי** — ביטול המוק הגורף של Prisma; בדיקת סחף מיגרציות ב‑CI.
27. החלפת `web/ARCHITECTURE.md` ו‑`mobile/PAYMENT_STATUS.md`; כתיבת `UX-UI.md`.

### מצלמות — אחרי שלב 4

מודל `Camera`/`VideoEvent`, קורלציה ל‑`ExitEvent`, ו‑`snapshotUrl` בכרטיס ההתראה.

</div>
