
import React from 'react';
import {
  WhatsAppIcon,
  PhoneIcon,
  WebsiteIcon,
  ReferralIcon
} from './components/Icons';

export const STATUS_COLORS: Record<string, string> = {
  'חדש': 'bg-blue-100 text-blue-700 border-blue-200',
  'נוצר קשר': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  'ליד איכותי': 'bg-purple-100 text-purple-700 border-purple-200',
  'נשלחה הצעה': 'bg-indigo-100 text-indigo-700 border-indigo-200',
  'סגירה': 'bg-green-100 text-green-700 border-green-200',
  'אבוד': 'bg-red-100 text-red-700 border-red-200',
};

export const SOURCE_ICONS: Record<string, React.ReactNode> = {
  'WhatsApp': <WhatsAppIcon className="w-4 h-4 text-green-600" />,
  'טלפון': <PhoneIcon className="w-4 h-4 text-blue-600" />,
  'אתר': <WebsiteIcon className="w-4 h-4 text-emerald-600" />,
  'הפניה': <ReferralIcon className="w-4 h-4 text-amber-600" />,
};

// Maps the bot's raw `insurance_type` enum value → Hebrew label for display.
export const INSURANCE_TYPE_LABELS: Record<string, string> = {
  travel: 'ביטוח נסיעות לחו״ל',
  health: 'ביטוח בריאות',
  life: 'ביטוח חיים',
  car: 'ביטוח רכב',
  home: 'ביטוח דירה',
  business: 'ביטוח עסק',
  pension: 'פנסיה',
  mortgage: 'ביטוח משכנתא',
  long_term_care: 'ביטוח סיעודי',
  accident: 'תאונות אישיות',
  other: 'אחר',
  unknown: '',
};

export const insuranceTypeLabel = (raw?: string): string =>
  raw ? (INSURANCE_TYPE_LABELS[raw] ?? raw) : '';

// Default insurance lines shown as the "סוג ביטוח" options. Editable at runtime.
export const INSURANCE_LINES: string[] = [
  'ביטוח נסיעות לחו״ל',
  'תאונות אישיות',
  'ביטוח מחלות קשות',
  'ביטוח בריאות',
  'ביטוח חיים',
  'ביטוח רכב',
  'ביטוח דירה',
  'ביטוח סיעודי',
  'פנסיה',
  'ביטוח משכנתא',
];
