import React, { useState } from 'react';
import LanguageBadge from './LanguageBadge';

export default function AnswerCard({ query, answer, citations, language }) {
  const [expandedIndex, setExpandedIndex] = useState(null);

  if (!answer) return null;

  const toggleCitation = (index) => {
    if (expandedIndex === index) {
      setExpandedIndex(null);
    } else {
      setExpandedIndex(index);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-gray-900/60 backdrop-blur-md rounded-2xl border border-gray-800/80 p-6 shadow-xl space-y-6">
      {/* Transcribed Query Card */}
      {query && (
        <div className="border-l-4 border-indigo-500 pl-4 py-1 flex items-start justify-between">
          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider block font-semibold">Your Question</span>
            <p className="text-md text-gray-200 font-medium italic mt-0.5">"{query}"</p>
          </div>
          {language && <LanguageBadge language={language} />}
        </div>
      )}

      {/* Answer Block */}
      <div className="space-y-2">
        <span className="text-xs text-indigo-400 uppercase tracking-wider block font-semibold">Generated Answer</span>
        <div className="text-gray-150 leading-relaxed text-md bg-gray-950/40 p-4 rounded-xl border border-gray-850">
          {answer}
        </div>
      </div>

      {/* Citations List */}
      {citations && citations.length > 0 && (
        <div className="space-y-3">
          <span className="text-xs text-gray-400 uppercase tracking-wider block font-semibold">Cited Source Chunks</span>
          <div className="space-y-2">
            {citations.map((cite, index) => {
              const isExpanded = expandedIndex === index;
              const matchPercentage = Math.round(cite.score * 100);
              
              return (
                <div key={index} className="bg-gray-950/30 border border-gray-850 rounded-xl overflow-hidden transition-all duration-300">
                  <button
                    onClick={() => toggleCitation(index)}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-gray-850/40 text-left transition-colors duration-200"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-xs bg-indigo-950 text-indigo-300 border border-indigo-900 px-2 py-0.5 rounded font-mono font-bold">
                        Source {index + 1}
                      </span>
                      <span className="text-xs text-gray-400 font-mono">
                        {matchPercentage}% Match
                      </span>
                      {cite.is_selected && (
                        <span className="text-[10px] bg-emerald-950/60 text-emerald-400 border border-emerald-900 px-1.5 py-0.25 rounded-full font-semibold uppercase">
                          Selected
                        </span>
                      )}
                    </div>
                    {/* Expand/Collapse Chevron */}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className={`h-4 w-4 text-gray-450 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 border-t border-gray-850/40 text-sm text-gray-350 leading-relaxed font-sans bg-gray-950/20">
                      <p>{cite.text}</p>
                      {cite.source && (
                        <div className="mt-3 pt-2 border-t border-gray-850/20 flex justify-between text-[11px] text-gray-500">
                          <span>Dataset: {cite.source}</span>
                          {cite.passage_idx !== null && <span>Passage Index: {cite.passage_idx}</span>}
                        </div>
                      )}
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
