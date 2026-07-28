# עוזר AI לנציגים (Agent AI assist)

מוסיף בתוך "תיבת נציג" עוזר AI שעוזר לנציגי המכירות:
- **הצעת תשובה** אוטומטית בעברית, מותאמת לשיחה ולפרטי הליד (נטענת כשפותחים שיחה).
- כפתורים: **הכנס לתיבה** / **נסח מחדש** / **קצר יותר** / **סכם שיחה** / **רענן**.
- **צ'יפים של תובנות** (מיידיים, ללא AI): ליד חם/חמים, מה חסר לנו, והמלצה לתאם שיחה.

## איך זה עובד (אבטחה)
מפתח ה-AI **לא נחשף בדפדפן**. הבקשה עוברת ל-Supabase Edge Function `ai-assist`,
שמאמתת שהמשתמש מחובר, קוראת בעצמה את הליד + השיחה מ-Supabase, קוראת ל-**OpenAI**
(`gpt-5.5`, עם fallback ל-`gpt-4o` — בדיוק כמו הבוט), ומחזירה את הטקסט. הנציג תמיד
בשליטה — ה-AI רק מציע.

## הקמה (2 צעדים)

### 1. פרוס את ה-Edge Function
דרך הדשבורד (Edge Functions → Create function → שם `ai-assist` → הדבק את
`supabase/functions/ai-assist/index.ts` → Deploy), או ב-CLI:
```bash
supabase functions deploy ai-assist
```

### 2. הגדר את מפתח ה-AI כסוד
Supabase → Edge Functions → **Secrets** → הוסף:
- `OPENAI_API_KEY` = **אותו מפתח של הבוט** (העתק מ-`.env` של הבוט, השורה `OPENAI_API_KEY=`)
- (אופציונלי) `OPENAI_MODEL` = `gpt-5.5` — לשליטה במודל

`SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` מסופקים אוטומטית.
שים לב: ה-Edge Function רץ ב-Supabase, לא ב-Render — לכן צריך עותק של המפתח כסוד
כאן, גם אם הבוט כבר מחזיק אותו ב-env שלו ב-Render.
