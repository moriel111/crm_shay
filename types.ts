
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
  FACEBOOK = 'Facebook',
  TIKTOK = 'TikTok',
  LINKEDIN = 'LinkedIn',
  WORDPRESS = 'WordPress',
  WIX = 'Wix',
  HTML = 'אתר חיצוני'
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  source: LeadSource;
  status: LeadStatus;
  department: string;
  createdAt: string;
  note?: string;
  value?: number;
  deleted?: boolean; // soft-delete flag (crm_deleted) — hidden from main lists
  // Enriched fields populated for WhatsApp bot leads (from the shared Supabase).
  businessName?: string;
  niche?: string;
  serviceInterest?: string;
  monthlyBudget?: string;
  temperature?: 'cold' | 'warm' | 'hot';
  website?: string;
  goal?: string;
  kpi?: string;
  currentPlatforms?: string;
  deadline?: string;
  decisionMaker?: string;
  obstacles?: string;
  proposeCall?: boolean;
  suggestedCallWindow?: string;
  country?: string;
  lang?: string;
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
