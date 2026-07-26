
export enum LeadStatus {
  NEW = 'חדש',
  CONTACTED = 'נוצר קשר',
  QUALIFIED = 'ליד איכותי',
  PROPOSAL = 'נשלחה הצעה',
  WON = 'סגירה',
  LOST = 'אבוד'
}

export enum LeadSource {
  WHATSAPP = 'WhatsApp',
  PHONE = 'טלפון',
  WEBSITE = 'אתר',
  REFERRAL = 'הפניה'
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: LeadSource;
  status: LeadStatus;
  department: string; // CRM-assigned insurance line (crm_department) — labelled "סוג ביטוח" in the UI
  createdAt: string;
  note?: string;
  value?: number;
  deleted?: boolean; // soft-delete flag (crm_deleted) — hidden from main lists
  // Enriched fields populated for WhatsApp bot leads (from the shared Supabase).
  insuranceType?: string;       // travel | health | life | car | home | business | pension | mortgage | long_term_care | accident | other
  age?: string;
  destination?: string;         // travel: trip destination
  travelDates?: string;         // travel: trip dates
  numTravelers?: string;        // travel: number of travelers + ages
  medicalConditions?: string;   // travel/health: pre-existing conditions / pregnancy
  currentInsurer?: string;
  needs?: string;               // what the lead wants to cover
  urgency?: string;
  sentHarelLink?: boolean;      // whether the Harel travel self-service link was sent
  proposeCall?: boolean;
  preferredCallbackDays?: string; // days the lead is available for a callback
  preferredCallbackTime?: string; // time range the lead is available for a callback
  temperature?: 'cold' | 'warm' | 'hot';
  country?: string;
  lang?: string;
  // Human handoff: when true a live agent is handling this chat and the bot stays silent.
  botPaused?: boolean;
  updatedAt?: string; // last activity — used to sort the agent inbox
}

export interface Message {
  id: string;
  phone: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface Meeting {
  id: string;
  leadId?: string;
  leadName: string;
  leadPhone?: string;
  title: string;
  startsAt: string; // ISO
  endsAt: string;   // ISO
  notes?: string;
  status: 'scheduled' | 'done' | 'canceled';
  createdAt: string;
}

export interface DashboardStats {
  totalLeads: number;
  newLeadsToday: number;
  conversionRate: number;
  pipelineValue: number;
}
