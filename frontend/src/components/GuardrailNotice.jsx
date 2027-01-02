import React from 'react';

export default function GuardrailNotice({ blockReason, answer }) {
  if (!blockReason) return null;

  const reasonTitles = {
    off_topic: 'Off-Topic Query',
    safety_violation: 'Safety Filter Triggered',
    ungrounded: 'Not Found in Sources',
    stt_failed: 'Transcription Failed',
    empty_query: 'No Speech Detected',
    unsupported_language: 'Unsupported Language',
    generation_failed: 'Generation Error',
  };

  const title = reasonTitles[blockReason] || 'Request Blocked';
  const isNeutral = blockReason === 'ungrounded' || blockReason === 'empty_query';

  return (
    <div
      className={`glass-panel rounded-2xl p-5 border-l-4 ${
        isNeutral
          ? 'border-l-emerald-500 bg-white/75 text-slate-800'
          : 'border-l-rose-500 bg-rose-50/70 text-rose-900'
      }`}
    >
      <div className="space-y-1.5">
        <span className="text-xs font-bold uppercase tracking-wider block">{title}</span>
        {answer && <p className="text-sm leading-relaxed opacity-90">{answer}</p>}
      </div>
    </div>
  );
}
