import React from 'react';

export default function PipelineStatus({ currentStage, timing, isBlocked, blockReason, sttEngine = 'tinyasr_wasm' }) {
  if (currentStage === 'idle' || currentStage === 'recording' || currentStage === 'preparing') return null;

  const sttLabel = sttEngine === 'tinyasr_wasm' ? 'Browser WASM STT' : 'Sarvam Cloud STT';

  const stages = [
    {
      id: 'stt',
      name: sttLabel,
      time: timing?.stt_ms,
      isActive: currentStage === 'processing' && !timing?.stt_ms,
      isDone: timing?.stt_ms > 0,
    },
    {
      id: 'guardrails_in',
      name: 'Safety & Topic Check',
      time: (timing?.topic_filter_ms || 0) + (timing?.safety_filter_ms || 0),
      isActive: currentStage === 'processing' && timing?.stt_ms > 0 && !timing?.retrieval_ms,
      isDone: timing?.topic_filter_ms > 0 || timing?.safety_filter_ms > 0,
      isFailed: isBlocked && (blockReason === 'off_topic' || blockReason === 'safety_violation'),
    },
    {
      id: 'retrieval',
      name: 'Vector Retrieval',
      time: timing?.retrieval_ms,
      isActive: currentStage === 'processing' && (timing?.topic_filter_ms > 0 || timing?.safety_filter_ms > 0) && !timing?.generation_ms,
      isDone: timing?.retrieval_ms > 0,
    },
    {
      id: 'generation',
      name: 'Answer Generation',
      time: timing?.generation_ms,
      isActive: currentStage === 'processing' && timing?.retrieval_ms > 0 && !timing?.groundedness_check_ms,
      isDone: timing?.generation_ms > 0,
      isFailed: isBlocked && blockReason === 'generation_failed',
    },
    {
      id: 'groundedness',
      name: 'Groundedness Check',
      time: timing?.groundedness_check_ms,
      isActive: currentStage === 'processing' && timing?.generation_ms > 0 && !timing?.total_ms,
      isDone: timing?.total_ms > 0,
      isFailed: isBlocked && blockReason === 'ungrounded',
    },
  ];

  return (
    <div className="glass-panel rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Pipeline</span>
        {timing?.total_ms > 0 && (
          <span className="text-[11px] font-mono font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-full">
            {timing.total_ms.toFixed(0)} ms
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {stages.map((stage) => (
          <div
            key={stage.id}
            className={`rounded-xl px-2.5 py-2 border text-left transition-all ${
              stage.isFailed
                ? 'bg-rose-50/80 border-rose-200 text-rose-700'
                : stage.isDone
                ? 'bg-emerald-50/70 border-emerald-200/70 text-emerald-900'
                : stage.isActive
                ? 'bg-white/90 border-emerald-400 text-emerald-700 shadow-sm'
                : 'bg-white/40 border-slate-200/60 text-slate-400'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold truncate">{stage.name}</span>
              <span className="text-[10px] font-bold ml-1">
                {stage.isFailed ? '✕' : stage.isDone ? '✓' : stage.isActive ? '•' : ''}
              </span>
            </div>
            <div className="text-[10px] font-mono opacity-75 mt-0.5">
              {stage.time > 0 ? `${stage.time.toFixed(0)} ms` : stage.isActive ? 'running' : '—'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
