
export enum LeadStatus {
  NEW = 'חדש',
  CONTACTED = 'נוצר קשר',
  QUALIFIED = 'ליד איכותי',
  PROPOSAL = 'נשלחה הצעה',
  WON = 'סגירה',
  LOST = 'אבוד'
}

export enum LeadSource {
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
}

export interface Integration {
  id: string;
  platform: LeadSource;
  status: 'connected' | 'disconnected';
  lastSync?: string;
  icon: string;
}

export interface DashboardStats {
  totalLeads: number;
  newLeadsToday: number;
  conversionRate: number;
  pipelineValue: number;
}
