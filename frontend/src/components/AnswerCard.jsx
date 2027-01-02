import React, { useState } from 'react';
import LanguageBadge from './LanguageBadge';

export default function AnswerCard({ query, answer, citations, language }) {
  const [expandedIndex, setExpandedIndex] = useState(null);

  if (!answer) return null;

  const toggleCitation = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <div className="glass-panel rounded-3xl p-6 space-y-5">
      {query && (
        <div className="flex items-start justify-between gap-3 border-b border-emerald-900/10 pb-4">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Question</span>
            <p className="text-sm font-medium text-slate-800">“{query}”</p>
          </div>
          {language && <LanguageBadge language={language} />}
        </div>
      )}

      <div className="space-y-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 block">Answer</span>
        <div className="text-[15px] leading-relaxed text-slate-800 bg-white/75 rounded-2xl p-4 border border-emerald-900/10">
          {answer}
        </div>
      </div>

      {citations && citations.length > 0 && (
        <div className="space-y-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
            Sources ({citations.length})
          </span>
          <div className="space-y-2">
            {citations.map((cite, index) => {
              const isExpanded = expandedIndex === index;
              const matchPercentage = Math.round(cite.score * 100);

              return (
                <div
                  key={index}
                  className="bg-white/60 border border-emerald-900/10 rounded-2xl overflow-hidden transition-all"
                >
                  <button
                    onClick={() => toggleCitation(index)}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-emerald-50/50 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] bg-emerald-100/80 text-emerald-800 px-2 py-0.5 rounded-full font-mono font-semibold">
                        #{index + 1}
                      </span>
                      <span className="text-xs text-slate-600 font-mono">{matchPercentage}% match</span>
                      {cite.source && (
                        <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
                          {cite.source}
                        </span>
                      )}
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-3.5 pt-2 border-t border-emerald-900/10 text-sm text-slate-700 leading-relaxed bg-white/40">
                      <p>{cite.text}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
