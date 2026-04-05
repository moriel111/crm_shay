
import React from 'react';
import { 
  FacebookIcon, 
  TikTokIcon, 
  LinkedInIcon, 
  WordPressIcon, 
  WixIcon, 
  HtmlIcon 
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
  'Facebook': <FacebookIcon className="w-4 h-4 text-blue-600" />,
  'TikTok': <TikTokIcon className="w-4 h-4 text-slate-900" />,
  'LinkedIn': <LinkedInIcon className="w-4 h-4 text-blue-700" />,
  'WordPress': <WordPressIcon className="w-4 h-4 text-blue-500" />,
  'Wix': <WixIcon className="w-4 h-4 text-slate-800" />,
  'אתר חיצוני': <HtmlIcon className="w-4 h-4 text-emerald-600" />,
};

export const SOURCE_ICONS_LARGE: Record<string, React.ReactNode> = {
  'Facebook Ads': <FacebookIcon className="w-8 h-8 text-blue-600" />,
  'TikTok': <TikTokIcon className="w-8 h-8 text-slate-900" />,
  'LinkedIn': <LinkedInIcon className="w-8 h-8 text-blue-700" />,
  'WordPress': <WordPressIcon className="w-8 h-8 text-blue-500" />,
  'Wix': <WixIcon className="w-8 h-8 text-slate-800" />,
  'Custom HTML': <HtmlIcon className="w-8 h-8 text-emerald-600" />,
};
