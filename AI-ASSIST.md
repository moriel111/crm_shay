# עוזר AI לנציגים (Agent AI assist)

מוסיף בתוך "תיבת נציג" עוזר AI שעוזר לנציגי המכירות:
- **הצעת תשובה** אוטומטית בעברית, מותאמת לשיחה ולפרטי הליד (נטענת כשפותחים שיחה).
- כפתורים: **הכנס לתיבה** / **נסח מחדש** / **קצר יותר** / **סכם שיחה** / **רענן**.
- **צ'יפים של תובנות** (מיידיים, ללא AI): ליד חם/חמים, מה חסר לנו, והמלצה לתאם שיחה.

## איך זה עובד (אבטחה)
מפתח ה-AI **לא נחשף בדפדפן**. הבקשה עוברת ל-Supabase Edge Function `ai-assist`,
שמאמתת שהמשתמש מחובר, קוראת בעצמה את הליד + השיחה מ-Supabase, קוראת ל-Claude
(`claude-opus-5`), ומחזירה את הטקסט. הנציג תמיד בשליטה — ה-AI רק מציע.

## הקמה (2 צעדים)

### 1. פרוס את ה-Edge Function
דרך הדשבורד (Edge Functions → Create function → שם `ai-assist` → הדבק את
`supabase/functions/ai-assist/index.ts` → Deploy), או ב-CLI:
```bash
supabase functions deploy ai-assist
```

### 2. הגדר את מפתח ה-AI כסוד
Supabase → Edge Functions → **Secrets** → הוסף:
- `ANTHROPIC_API_KEY` = מפתח ה-API של Anthropic (console.anthropic.com)

`SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` מסופקים אוטומטית.

## החלפת ספק / מודל
הקוד משתמש ב-Claude (`claude-opus-5`, effort `low` — מהיר וזול). ניתן לשנות מודל
בקובץ הפונקציה, או להסב ל-OpenAI (אותו מפתח של הבוט) — עריכה קצרה בקובץ אחד.
