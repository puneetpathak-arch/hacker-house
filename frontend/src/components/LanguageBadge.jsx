import React from 'react';

export default function LanguageBadge({ language }) {
  if (!language) return null;

  const cleanLang = language.lower ? language.lower().split('-')[0] : String(language).toLowerCase().split('-')[0];

  const langConfig = {
    hi: {
      label: 'हिंदी (Hindi)',
      code: 'HI',
      badgeClass: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
    },
    ta: {
      label: 'தமிழ் (Tamil)',
      code: 'TA',
      badgeClass: 'bg-cyan-950/60 text-cyan-300 border-cyan-500/40'
    },
    bn: {
      label: 'বাংলা (Bengali)',
      code: 'BN',
      badgeClass: 'bg-purple-950/60 text-purple-300 border-purple-500/40'
    },
    unsupported: {
      label: 'Unsupported Language',
      code: 'UNSUPPORTED',
      badgeClass: 'bg-rose-950/60 text-rose-300 border-rose-500/40'
    }
  };

  const config = langConfig[cleanLang] || langConfig.unsupported;

  return (
    <div className={`inline-flex items-center space-x-1.5 px-3 py-1 text-xs font-semibold rounded-full border shadow-sm backdrop-blur-md transition-all ${config.badgeClass}`}>
      <span className="w-2 h-2 rounded-full bg-current animate-pulse"></span>
      <span className="uppercase tracking-wider text-[10px] font-mono">{config.code}</span>
      <span className="opacity-80">|</span>
      <span>{config.label}</span>
    </div>
  );
}
