import React from 'react';
import { getBaseLang, getLanguageDisplayLabel } from '../stt/tinyasrCatalog';

export default function LanguageBadge({ language }) {
  if (!language) return null;

  const base = getBaseLang(language);
  const isUnsupported = base === 'unsupported';
  const label = isUnsupported ? 'Unsupported' : getLanguageDisplayLabel(language);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-full border backdrop-blur-md ${
        isUnsupported
          ? 'bg-rose-50/80 text-rose-700 border-rose-200'
          : 'bg-emerald-50/85 text-emerald-800 border-emerald-200/80'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isUnsupported ? 'bg-rose-500' : 'bg-emerald-500'}`} />
      <span className="uppercase font-mono text-[10px] font-semibold">{base}</span>
      <span className="text-emerald-300">•</span>
      <span>{label}</span>
    </span>
  );
}
