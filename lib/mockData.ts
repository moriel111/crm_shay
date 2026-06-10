import { Lead, LeadSource, LeadStatus, Message } from '../types';

// Local preview data — used only when Supabase isn't configured, so you can see
// exactly how WhatsApp bot leads look before connecting the real database.
// Once VITE_SUPABASE_* are set, real leads from the bot replace all of this.

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export const MOCK_LEADS: Lead[] = [
  // --- WhatsApp bot leads (the real shape the bot produces) -------------------
  {
    id: 'wa-1',
    name: 'דנה כהן',
    email: '',
    phone: '972541234567',
    source: LeadSource.WHATSAPP,
    status: LeadStatus.QUALIFIED,
    department: 'מכירות',
    createdAt: daysAgo(0),
    temperature: 'hot',
    businessName: 'סטודיו דנה — עיצוב פנים',
    niche: 'עיצוב פנים',
    serviceInterest: 'both',
    monthlyBudget: '8000',
    value: 8000,
    goal: 'יותר פניות מלקוחות פרימיום',
    kpi: 'לידים איכותיים בחודש',
    currentPlatforms: 'Instagram, Facebook',
    deadline: 'תוך חודש',
    decisionMaker: 'הבעלים',
    suggestedCallWindow: 'מחר 10:00–12:00',
    proposeCall: true,
    country: 'ישראל',
    note: 'מתעניין ב: both · נישה: עיצוב פנים · תקציב: 8000',
  },
  {
    id: 'wa-2',
    name: 'אבי מזרחי',
    email: '',
    phone: '972527778899',
    source: LeadSource.WHATSAPP,
    status: LeadStatus.CONTACTED,
    department: 'PPC',
    createdAt: daysAgo(1),
    temperature: 'warm',
    businessName: 'מזרחי הובלות',
    niche: 'הובלות',
    serviceInterest: 'campaigns',
    monthlyBudget: '4000',
    value: 4000,
    goal: 'יותר שיחות טלפון',
    currentPlatforms: 'Google Ads',
    decisionMaker: 'הבעלים',
    proposeCall: false,
    country: 'ישראל',
    note: 'מתעניין ב: campaigns · נישה: הובלות · תקציב: 4000',
  },
  {
    id: 'wa-3',
    name: 'ליד WhatsApp 1020',
    email: '',
    phone: '972501231020',
    source: LeadSource.WHATSAPP,
    status: LeadStatus.NEW,
    department: 'מכירות',
    createdAt: daysAgo(2),
    temperature: 'cold',
    niche: 'מסעדנות',
    serviceInterest: 'ai_bot',
    goal: 'בוט שמקבל הזמנות',
    proposeCall: false,
    country: 'ישראל',
    note: 'מתעניין ב: ai_bot · נישה: מסעדנות',
  },
  // --- Other-source leads (existing demo) ------------------------------------
  { id: '2', name: 'מיכל כהן', email: 'michal@example.com', phone: '0527654321', source: LeadSource.WORDPRESS, status: LeadStatus.QUALIFIED, department: 'פיתוח AI', createdAt: daysAgo(4), value: 5000 },
  { id: '4', name: 'נועה אברהם', email: 'noa@example.com', phone: '0584445556', source: LeadSource.WIX, status: LeadStatus.WON, department: 'שירות לקוחות', createdAt: daysAgo(6), value: 10000 },
];

// Sample WhatsApp conversations, keyed by phone — shown in the lead card in
// preview mode. Real conversations come from the bot's `messages` table.
export const MOCK_MESSAGES: Record<string, Message[]> = {
  '972541234567': [
    { id: 'm1', phone: '972541234567', role: 'assistant', content: 'היי! הגעת ל-CTR Media 👋 איך אפשר לעזור?', createdAt: daysAgo(0) },
    { id: 'm2', phone: '972541234567', role: 'user', content: 'היי, יש לי סטודיו לעיצוב פנים ואני רוצה יותר פניות', createdAt: daysAgo(0) },
    { id: 'm3', phone: '972541234567', role: 'assistant', content: 'מעולה. עובדת היום עם פרסום ממומן? ומה התקציב החודשי שבא לך להשקיע?', createdAt: daysAgo(0) },
    { id: 'm4', phone: '972541234567', role: 'user', content: 'יש לי אינסטגרם ופייסבוק. תקציב בערך 8000 בחודש', createdAt: daysAgo(0) },
    { id: 'm5', phone: '972541234567', role: 'assistant', content: 'מצוין, זה תקציב שמאפשר גם קמפיינים וגם בוט. אשמח לתאם שיחה קצרה עם מומחה — מחר בבוקר מתאים?', createdAt: daysAgo(0) },
    { id: 'm6', phone: '972541234567', role: 'user', content: 'כן, מחר בבוקר מעולה', createdAt: daysAgo(0) },
  ],
  '972527778899': [
    { id: 'm7', phone: '972527778899', role: 'user', content: 'שלום, כמה עולה לפרסם בגוגל?', createdAt: daysAgo(1) },
    { id: 'm8', phone: '972527778899', role: 'assistant', content: 'תלוי בתחום ובתחרות. במה העסק עוסק?', createdAt: daysAgo(1) },
    { id: 'm9', phone: '972527778899', role: 'user', content: 'הובלות באזור המרכז', createdAt: daysAgo(1) },
  ],
};
