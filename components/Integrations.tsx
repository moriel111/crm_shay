
import React, { useState } from 'react';
import { SOURCE_ICONS_LARGE } from '../constants';

export const Integrations: React.FC = () => {
  const [showCode, setShowCode] = useState(false);

  const integrationList = [
    { name: 'WordPress', desc: 'חיבור תוסף Contact Form 7 או Elementor', connected: true, color: 'blue' },
    { name: 'Wix', desc: 'אינטגרציה עם Wix Forms דרך Velo', connected: true, color: 'indigo' },
    { name: 'Facebook Ads', desc: 'משיכת לידים ישירות מ-Lead Forms', connected: false, color: 'blue' },
    { name: 'TikTok', desc: 'חיבור לקמפיינים של TikTok Lead Generation', connected: false, color: 'slate' },
    { name: 'LinkedIn', desc: 'משיכת לידים מ-LinkedIn Campaign Manager', connected: false, color: 'blue' },
    { name: 'Custom HTML', desc: 'סקריפט הטמעה לכל אתר אינטרנט', connected: true, color: 'emerald' },
  ];

  const codeSnippet = `
<!-- OmniLead CRM Snippet -->
<script>
  window.omnilead = {
    apiKey: "YOUR_API_KEY_HERE",
    target: "leads_webhook"
  };
</script>
<script src="https://api.omnilead.com/v1/collect.js" async></script>
<!-- End OmniLead CRM Snippet -->
  `.trim();

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-2">חברו את כל המקורות במקום אחד</h2>
          <p className="text-blue-100 max-w-xl">
            המערכת מסונכרנת אוטומטית עם כל הפלטפורמות. לידים יזרמו ישירות לפייפליין שלכם ללא צורך בהזנה ידנית.
          </p>
          <button 
            onClick={() => setShowCode(!showCode)}
            className="mt-6 bg-white text-blue-700 px-6 py-2 rounded-xl font-bold hover:bg-blue-50 transition-colors"
          >
            {showCode ? 'הסתר קוד הטמעה' : 'קבל קוד הטמעה (HTML/Wix/WP)'}
          </button>
        </div>
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
      </div>

      {showCode && (
        <div className="bg-slate-900 rounded-2xl p-6 text-white font-mono text-sm relative">
          <div className="absolute top-4 right-4 text-xs text-slate-500 uppercase font-sans font-bold">Snippet</div>
          <pre className="overflow-x-auto">
            {codeSnippet}
          </pre>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(codeSnippet);
              alert('הקוד הועתק!');
            }}
            className="mt-4 text-blue-400 hover:text-blue-300 transition-colors text-xs flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
            העתק קוד
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrationList.map((int) => (
          <div key={int.name} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-300 transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-center p-3">
                {SOURCE_ICONS_LARGE[int.name] || int.name.charAt(0)}
              </div>
              <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${int.connected ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                {int.connected ? 'מחובר' : 'לא מחובר'}
              </span>
            </div>
            <h3 className="font-bold text-slate-800 mb-1">{int.name}</h3>
            <p className="text-slate-400 text-xs mb-6 leading-relaxed">{int.desc}</p>
            <button className={`w-full py-2 rounded-lg text-sm font-bold border transition-all ${
              int.connected 
                ? 'border-slate-200 text-slate-600 hover:bg-slate-50' 
                : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-200'
            }`}>
              {int.connected ? 'נהל הגדרות' : 'חבר עכשיו'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
