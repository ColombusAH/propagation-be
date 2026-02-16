# תוכנית בדיקות — Backend ו-Frontend

מטרת המסמך
- להגדיר מבחנים וסימולציות שיש להריץ על ה-BE וה-WEB
- לוודא שהשלבים שבתצורת ה-CI (GitHub Actions) עוברים מקומית או בסביבה מתאימה

היקף
- Backend: קוד תחת `Tagid-RF/be` (unit, integration כשנדרש)
- Frontend: קוד תחת `Tagid-RF/web` (unit, type-check, lint, e2e)

סביבה נדרשת
- Python 3.13, pip, node 20, npm
- Postgres (לריצות integration), Prisma CLI
- אופציונלי: `act` להרצת GitHub Actions מקומית

BE — אסטרטגיית בדיקות
- סיווג:
  - Unit: `pytest tests/unit` (מטרה ראשית)
  - Integration: חיבור ל-Postgres (רק לפי צורך)
  - Lint/format: `black --check`, `isort --check-only`, `flake8`
- תלותיות: להריץ `prisma generate` לפני הרצות שמצריכות DB
- פקודות מקומיות להרצה:
  - התקנת תלויות: `python -m pip install -r Tagid-RF/be/requirements.txt`
  - התקנת תוספות לבדיקה: `pip install pytest pytest-cov pytest-asyncio httpx faker`
  - להריץ יחידות: `pytest Tagid-RF/be/tests/unit -v --cov=app --cov-report=term-missing`
  - להריץ lint: `black --check app/ tests/` בתוך `Tagid-RF/be`

WEB — אסטרטגיית בדיקות
- סיווג:
  - Unit: `vitest` (מסמך `package.json` מפנה ל-`vitest`)
  - Type-check: `tsc --noEmit`
  - Lint: `eslint`
  - E2E: Playwright (`npm run test:e2e`)
- פקודות מקומיות:
  - התקנת תלויות: `cd Tagid-RF/web && npm ci`
  - להריץ unit: `npm test` (מפעיל `vitest`)
  - להריץ type-check: `npm run type-check`
  - להריץ lint: `npm run lint`
  - להריץ e2e: `npm run test:e2e` (דורש התקנת דפדפנים: `npx playwright install`)

CI/CD — מה לבדוק
- קבצי Actions: `.github/workflows/backend-ci.yml` ו-`.github/workflows/frontend-ci.yml`
- לוודא שהשלבים הבאים מבוצעים בהצלחה:
  - התקנת תלויות
  - יצירת Prisma Client (`prisma generate` ב-BE)
  - linting
  - ריצת unit tests
  - בניית FE
  - ריצת E2E (אופציונלי - לעיתים מפעילים רק על ענפים/טאגים)

איך לבדוק מקומית שה-CI יעבור
1. להריץ את פקודות ה-CI ידנית בסביבה מקומית (עוקב אחרי `backend-ci.yml` ו-`frontend-ci.yml`).
2. או להשתמש ב-`act` להרצת GitHub Actions מקומית (דרוש קונפיג נוסף ותמיכה הרצה של שירותים כמו postgres). 

מול בעיות נפוצות ב-CI
- חוסרים של סודות (`CODECOV_TOKEN`) — בנייה/בדיקות יכולות לעבור גם בלי token, רק שלב ה-upload יכול לדלג.
- דרישות DB: יש להפעיל Postgres מקומי או לשנות config לבדיקה רבת- mocked.
- גרסאות Python/Node: להשתמש בגרסאות כפי שמוגדרות ב-workflows (Python 3.13, Node 20)

שורת זמן מומלצת לביצוע
1. להריץ את ה-BE unit וה-lint מקומית (30–60 דקות אם יש תלות ב-DB).
2. להריץ את ה-FE build + unit + type-check (10–20 דקות).
3. להריץ E2E רק לאחר שבדקת שה-BE וה-FE עוברים.

דיווח תוצאות
- אחרי הרצת הפקודות המקומיות, לצלם את ה-log ולהעביר כקובץ או כתוצאה פה. אם תרצה, אני יכול להריץ את הפקודות על המחשב שלך עכשיו ולדווח.

---

אם תרצה, אבצע עכשיו את הרצת הבדיקות המקומיות בסביבת העבודה (BE unit + FE unit). האם להריץ את שניהם או להתחיל עם ה-BE בלבד?
