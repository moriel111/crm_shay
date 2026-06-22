import { Lead, LeadSource, LeadStatus, Message } from '../types';

// Local preview data — used only when Supabase isn't configured, so you can see
// exactly how WhatsApp bot leads look before connecting the real database.
// Once VITE_SUPABASE_* are set, real leads from the bot replace all of this.

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export const MOCK_LEADS: Lead[] = [
  // --- WhatsApp bot leads (the real shape the insurance bot produces) ---------
  {
    id: 'wa-1',
    name: 'דנה כהן',
    email: '',
    phone: '972541234567',
    source: LeadSource.WHATSAPP,
    status: LeadStatus.QUALIFIED,
    department: 'ביטוח נסיעות לחו״ל',
    createdAt: daysAgo(0),
    temperature: 'hot',
    insuranceType: 'travel',
    destination: 'תאילנד',
    travelDates: '12–26 ביולי',
    numTravelers: '2 מבוגרים, ילד בן 6',
    medicalConditions: 'אין',
    sentHarelLink: true,
    needs: 'כיסוי רפואי מלא + ביטול נסיעה',
    urgency: 'טסים בעוד שבועיים',
    proposeCall: true,
    preferredCallbackDays: 'ראשון–שלישי',
    preferredCallbackTime: '10:00–12:00',
    country: 'ישראל',
    note: 'סוג ביטוח: ביטוח נסיעות לחו״ל · יעד: תאילנד · תאריכים: 12–26 ביולי',
  },
  {
    id: 'wa-2',
    name: 'אבי מזרחי',
    email: '',
    phone: '972527778899',
    source: LeadSource.WHATSAPP,
    status: LeadStatus.CONTACTED,
    department: 'ביטוח חיים',
    createdAt: daysAgo(1),
    temperature: 'warm',
    insuranceType: 'life',
    age: '41',
    currentInsurer: 'מגדל',
    needs: 'ביטוח חיים למשכנתא',
    proposeCall: false,
    country: 'ישראל',
    note: 'סוג ביטוח: ביטוח חיים · צורך: ביטוח חיים למשכנתא',
  },
  {
    id: 'wa-3',
    name: 'ליד WhatsApp 1020',
    email: '',
    phone: '972501231020',
    source: LeadSource.WHATSAPP,
    status: LeadStatus.NEW,
    department: 'תאונות אישיות',
    createdAt: daysAgo(2),
    temperature: 'cold',
    insuranceType: 'accident',
    needs: 'ביטוח תאונות אישיות לעובד בניין',
    proposeCall: false,
    country: 'ישראל',
    note: 'סוג ביטוח: תאונות אישיות',
  },
  // --- Other-source leads (manual / phone / referral) ------------------------
  { id: '2', name: 'מיכל כהן', email: 'michal@example.com', phone: '0527654321', source: LeadSource.PHONE, status: LeadStatus.QUALIFIED, department: 'ביטוח בריאות', createdAt: daysAgo(4) },
  { id: '4', name: 'נועה אברהם', email: 'noa@example.com', phone: '0584445556', source: LeadSource.REFERRAL, status: LeadStatus.WON, department: 'ביטוח סיעודי', createdAt: daysAgo(6) },
];

// Sample WhatsApp conversations, keyed by phone — shown in the lead card in
// preview mode. Real conversations come from the bot's `messages` table.
export const MOCK_MESSAGES: Record<string, Message[]> = {
  '972541234567': [
    { id: 'm1', phone: '972541234567', role: 'assistant', content: 'היי! הגעת לשי מוריאל סוכנות לביטוח 👋 אני נציג הפניות הראשוני. באיזה תחום ביטוח אפשר לעזור?', createdAt: daysAgo(0) },
    { id: 'm2', phone: '972541234567', role: 'user', content: 'היי, אנחנו טסים לתאילנד ואני צריכה ביטוח נסיעות', createdAt: daysAgo(0) },
    { id: 'm3', phone: '972541234567', role: 'assistant', content: 'מעולה. מתי הטיסה, וכמה נוסעים? יש מצב רפואי קיים שחשוב שנדע עליו?', createdAt: daysAgo(0) },
    { id: 'm4', phone: '972541234567', role: 'user', content: '12 עד 26 ביולי, שני מבוגרים וילד בן 6, אין מצב רפואי', createdAt: daysAgo(0) },
    { id: 'm5', phone: '972541234567', role: 'assistant', content: 'תודה! שולח לך קישור של הראל להפקה עצמית של ביטוח נסיעות — אפשר להשלים שם תוך כמה דקות. אם תיתקלי בקושי, נציג יחזור אליך. מתי נוח שיחזרו?', createdAt: daysAgo(0) },
    { id: 'm6', phone: '972541234567', role: 'user', content: 'מעולה. ראשון בבוקר בין 10 ל-12', createdAt: daysAgo(0) },
  ],
  '972527778899': [
    { id: 'm7', phone: '972527778899', role: 'user', content: 'שלום, לקחתי משכנתא ואני צריך ביטוח חיים', createdAt: daysAgo(1) },
    { id: 'm8', phone: '972527778899', role: 'assistant', content: 'בשמחה נעזור. בן כמה אתה, ויש לך כיום ביטוח חיים פעיל?', createdAt: daysAgo(1) },
    { id: 'm9', phone: '972527778899', role: 'user', content: 'בן 41, יש לי דרך מגדל אבל אני בודק חלופות', createdAt: daysAgo(1) },
  ],
};
