# פיצ'ר "התערבות נציג בשיחה" (Human Handoff)

מוסיף ל-CRM לשונית **"תיבת נציג"**: רשימת שיחות חיה, צפייה בכל ההתכתבות, כפתור
**קח שליטה / שחרר לבוט**, ושליחת הודעה ללקוח כנציג — דרך WhatsApp.

## איך זה עובד
- **קח שליטה** מסמן `leads.bot_paused = true` עבור אותו טלפון. הבוט מכבד את הדגל
  ושותק **רק** ללקוח הזה, וממשיך לענות לכל השאר. **שחרר לבוט** מחזיר ל-false.
- **שליחת הודעה כנציג** עוברת דרך Supabase Edge Function (`send-whatsapp`) — כדי
  שה-Meta access token **לעולם לא ייחשף בדפדפן**. הפונקציה: (1) מוודאת שהמשתמש
  מחובר, (2) שולחת ל-Meta WhatsApp Cloud API, (3) שומרת את ההודעה ב-`messages`
  עם `role='assistant'` כדי שתופיע בשיחה וההיסטוריה של הבוט תישאר עקבית.
- **Realtime**: השיחה מתעדכנת חי כשמגיעה הודעה חדשה מהלקוח.

## הקמה (3 צעדים)

### 1. SQL
הרץ ב-Supabase SQL Editor (אחרי `db/crm.sql`):
- `db/handoff.sql` — מוסיף `bot_paused` + `emailed_at` ל-`leads`.

### 2. פרוס את ה-Edge Function
```bash
# פעם אחת:
npm i -g supabase
supabase login
supabase link --project-ref thasukhgowsnykqdoaul

# פריסה:
supabase functions deploy send-whatsapp

# סודות (הטוקן נשאר בשרת בלבד):
supabase secrets set META_ACCESS_TOKEN=<הטוקן_של_מטא>
supabase secrets set META_PHONE_NUMBER_ID=1167318596467072
```
`SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` מסופקים אוטומטית
ע"י Supabase — אין צורך להגדיר אותם.

### 3. הבוט
הבוט כבר בנוי לכבד את `bot_paused` (שותק ללקוח שמסומן). אין שינוי נדרש.

## אבטחה
- ה-CRM דורש התחברות (Supabase Auth) + RLS `to authenticated` (מ-`db/crm.sql`).
- הטוקן של Meta חי רק כסוד של ה-Edge Function, לא ב-frontend.
- הפונקציה מסרבת לבקשות ללא משתמש מחובר (401).
