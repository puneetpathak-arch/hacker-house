import React from 'react';

export default function PipelineStatus({ currentStage, timing, isBlocked, blockReason }) {
  if (currentStage === 'idle' || currentStage === 'recording') return null;

  const stages = [
    {
      id: 'stt',
      name: 'Speech-to-Text (Sarvam STT)',
      time: timing?.stt_ms,
      isActive: currentStage === 'processing' && !timing?.stt_ms,
      isDone: timing?.stt_ms > 0
    },
    {
      id: 'guardrails_in',
      name: 'Input Guardrails (Topic & Safety)',
      time: (timing?.topic_filter_ms || 0) + (timing?.safety_filter_ms || 0),
      isActive: currentStage === 'processing' && timing?.stt_ms > 0 && !timing?.retrieval_ms,
      isDone: timing?.topic_filter_ms > 0 || timing?.safety_filter_ms > 0,
      isFailed: isBlocked && (blockReason === 'off_topic' || blockReason === 'safety_violation')
    },
    {
      id: 'retrieval',
      name: 'Retrieval (Qdrant + FastEmbed)',
      time: timing?.retrieval_ms,
      isActive: currentStage === 'processing' && (timing?.topic_filter_ms > 0 || timing?.safety_filter_ms > 0) && !timing?.generation_ms,
      isDone: timing?.retrieval_ms > 0,
    },
    {
      id: 'generation',
      name: 'Generation (LLM Engine)',
      time: timing?.generation_ms,
      isActive: currentStage === 'processing' && timing?.retrieval_ms > 0 && !timing?.groundedness_check_ms,
      isDone: timing?.generation_ms > 0,
      isFailed: isBlocked && blockReason === 'generation_failed'
    },
    {
      id: 'groundedness',
      name: 'Groundedness Check (Anti-Hallucination)',
      time: timing?.groundedness_check_ms,
      isActive: currentStage === 'processing' && timing?.generation_ms > 0 && !timing?.total_ms,
      isDone: timing?.total_ms > 0,
      isFailed: isBlocked && blockReason === 'ungrounded'
    }
  ];

  const getStatusIcon = (stage) => {
    if (stage.isFailed) {
      return (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-900/50 text-red-400 ring-2 ring-red-500">
          ✕
        </span>
      );
    }
    if (stage.isDone) {
      return (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-900/50 text-emerald-400 ring-2 ring-emerald-500">
          ✓
        </span>
      );
    }
    if (stage.isActive || (currentStage === 'uploading' && stage.id === 'stt')) {
      return (
        <span className="relative flex h-6 w-6 items-center justify-center">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
        </span>
      );
    }
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-800 text-gray-500 ring-1 ring-gray-700">
        •
      </span>
    );
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-gray-900/60 backdrop-blur-md rounded-2xl border border-gray-800/80 p-6 shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-gray-850 pb-3">
        <h3 className="text-md font-bold text-gray-150 tracking-wide uppercase">Pipeline Execution Stages</h3>
        {timing?.total_ms > 0 && (
          <span className="text-xs bg-indigo-950/60 text-indigo-300 border border-indigo-850 px-2 py-0.5 rounded-full font-mono">
            Total: {timing.total_ms.toFixed(1)} ms
          </span>
        )}
      </div>

      <div className="space-y-4 font-sans text-sm">
        {stages.map((stage) => (
          <div key={stage.id} className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {getStatusIcon(stage)}
              <span className={`transition-colors duration-200 ${stage.isDone ? 'text-gray-300' : stage.isActive ? 'text-indigo-400 font-medium' : stage.isFailed ? 'text-red-400' : 'text-gray-550'}`}>
                {stage.name}
              </span>
            </div>
            {stage.time > 0 && (
              <span className="font-mono text-xs text-gray-500">
                {stage.time.toFixed(1)} ms
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
