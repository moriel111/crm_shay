# העלאת שי מוריאל סוכנות לביטוח CRM ל-Render (מאובטח)

ה-CRM קורא ל-Supabase **רק עם המפתח הציבורי (anon)**, וכל הגישה לנתונים נעולה
מאחורי התחברות (Supabase Auth). הבוט ממשיך לעבוד כרגיל — הוא משתמש ב-service_role
key בשרת, שעוקף את ה-RLS.

## 1. Supabase — מסד הנתונים
הרץ ב-SQL Editor (אותו פרויקט של הבוט), לפי הסדר:
1. `db/crm.sql`
2. `db/meetings.sql`

## 2. כיבוי עקיפת ההתחברות  ⚠️ חובה לפני פרודקשן
בזמן הפיתוח מסך ההתחברות עוקף ע"י `VITE_DISABLE_AUTH=true` ב-`.env.local`.
**לפני העלייה לאוויר — הסר את המשתנה הזה (או הגדר ל-false)** כדי שהמערכת תחזור
להיות נעולה מאחורי התחברות. אל תגדיר `VITE_DISABLE_AUTH` במשתני הסביבה ב-Render.

## 3. Supabase — אבטחת ההתחברות  ⚠️ חובה
1. **Authentication → Providers → Email** → ודא שהוא מופעל.
2. **Authentication → Sign In / Providers (או Settings)** → **כבה הרשמה ציבורית**
   ("Allow new users to sign up" = OFF). אחרת כל אחד יוכל לפתוח חשבון ולהיכנס.
3. **Authentication → Users → Add user** → צור את המשתמש/ים שלך ידנית (אימייל + סיסמה).

## 3. Render — Static Site
צור **Static Site** חדש מהריפו של ה-CRM הזה (ראה אזהרה למטה — אל תשתמש בריפו של CTR):
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Environment Variables:**
  - `VITE_SUPABASE_URL` = ה-Project URL מ-Supabase (Settings → API)
  - `VITE_SUPABASE_ANON_KEY` = ה-**anon public** key (לא service_role!)
- **Redirects/Rewrites** (לאפליקציית SPA): הוסף Rewrite מ-`/*` ל-`/index.html` (Action: Rewrite).

## 4. בדיקה
פתח את הכתובת של Render → אמור להופיע מסך התחברות → התחבר עם המשתמש שיצרת →
הלידים מהבוט והיומן נטענים.

---

### מודל האבטחה בקצרה
- **anon key** בלבד נשלח לדפדפן — הוא חסר ערך בלי התחברות, כי כל מדיניות RLS היא
  `to authenticated`.
- מי שלא מחובר רואה רק מסך התחברות, ולא יכול לקרוא/לשנות שום נתון.
- הרשמה ציבורית מכובה → רק משתמשים שאתה יוצר ידנית יכולים להיכנס.

### לשדרוג עתידי (לא חובה לעכשיו)
- `GEMINI_API_KEY` ב-`vite.config.ts` הוא שריד לא בשימוש — אפשר להסיר.
- אפשר להוסיף תפקידים/הרשאות פר-משתמש אם תרצה הבחנה בין אדמין לנציג מכירות.
