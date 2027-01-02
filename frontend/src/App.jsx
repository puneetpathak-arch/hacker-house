import React, { useState, useEffect, useMemo } from 'react';
import { useVoiceQuery } from './hooks/useVoiceQuery';
import MicRecorder from './components/MicRecorder';
import PipelineStatus from './components/PipelineStatus';
import AnswerCard from './components/AnswerCard';
import GuardrailNotice from './components/GuardrailNotice';
import { checkBackendHealth } from './api/client';
import { LANGUAGE_OPTIONS, findPackForLanguage, getLanguageDisplayLabel } from './stt/tinyasrCatalog';

export default function App() {
  const {
    isRecording,
    isPreparingStt,
    isProcessing,
    currentStage,
    pipelineResponse,
    error,
    sttEngine,
    setSttEngine,
    selectedLang,
    setSelectedLang,
    freeRamAfterStop,
    setFreeRamAfterStop,
    generationBackend,
    setGenerationBackend,
    liveTranscript,
    sttStatus,
    downloadProgress,
    cacheSummary,
    clearWasmCache,
    startRecording,
    stopRecording,
    resetQuery,
  } = useVoiceQuery();

  const [isServerHealthy, setIsServerHealthy] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activePack = useMemo(() => findPackForLanguage(selectedLang), [selectedLang]);
  const groupedLanguages = useMemo(() => {
    const groups = {};
    for (const opt of LANGUAGE_OPTIONS) {
      if (!groups[opt.group]) groups[opt.group] = [];
      groups[opt.group].push(opt);
    }
    return Object.entries(groups);
  }, []);

  const cachedSizeMb = useMemo(() => {
    const bytes = (cacheSummary || []).reduce((acc, item) => acc + (item.bytes || 0), 0);
    return (bytes / (1024 * 1024)).toFixed(1);
  }, [cacheSummary]);

  const cachedPacksCount = useMemo(
    () => (cacheSummary || []).filter((item) => !item.isHelper).length,
    [cacheSummary]
  );

  useEffect(() => {
    const verifyHealth = async () => {
      setCheckingHealth(true);
      try {
        setIsServerHealthy(await checkBackendHealth());
      } catch {
        setIsServerHealthy(false);
      } finally {
        setCheckingHealth(false);
      }
    };
    verifyHealth();
  }, []);

  const busyControls = isRecording || isProcessing || isPreparingStt;

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden text-slate-800">
      {/* Soft luminous green ambient blobs for glassmorphism refraction */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-32 -left-24 w-[32rem] h-[32rem] rounded-full bg-emerald-200/45 blur-[110px]" />
        <div className="absolute top-1/3 -right-28 w-[28rem] h-[28rem] rounded-full bg-teal-100/60 blur-[110px]" />
        <div className="absolute -bottom-32 left-1/3 w-[30rem] h-[30rem] rounded-full bg-emerald-100/50 blur-[110px]" />
      </div>

      {/* Minimalist Top Bar */}
      <header className="relative z-10 w-full max-w-3xl mx-auto px-5 pt-6 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">IndicVoice RAG</h1>
            <p className="text-[11px] text-emerald-700 font-medium -mt-0.5">On-Device Speech • Grounded Answers</p>
          </div>
        </div>

        <div className="glass-panel rounded-full px-3 py-1 flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              checkingHealth ? 'bg-amber-400 animate-pulse' : isServerHealthy ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
          />
          <span className="text-[11px] font-medium text-slate-600">
            {checkingHealth ? 'Connecting' : isServerHealthy ? 'Ready' : 'Offline'}
          </span>
        </div>
      </header>

      {/* Main Centered Glass Experience */}
      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-5 py-6 space-y-5">
        {/* Primary Voice Control Glass Card */}
        <section className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
          {/* Language & Quick Settings Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {sttEngine === 'tinyasr_wasm' ? (
              <div className="flex-1">
                <select
                  aria-label="Spoken Language"
                  value={selectedLang}
                  onChange={(e) => setSelectedLang(e.target.value)}
                  disabled={busyControls}
                  className="w-full bg-white/80 hover:bg-white border border-emerald-900/15 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 transition"
                >
                  {groupedLanguages.map(([group, opts]) => (
                    <optgroup key={group} label={group}>
                      {opts.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label} ({opt.code})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            ) : (
              <div className="text-sm font-medium text-slate-700 px-1">
                Sarvam Cloud STT (Hindi, Tamil, Bengali)
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/75 hover:bg-white border border-emerald-900/10 text-xs font-semibold text-emerald-800 transition shrink-0"
            >
              <span>{showAdvanced ? 'Hide Options' : 'Options'}</span>
              <span className="text-[10px] font-mono text-emerald-600">
                {sttEngine === 'tinyasr_wasm' ? `${activePack.mb} MiB` : 'Cloud'}
              </span>
            </button>
          </div>

          {/* Collapsible Minimal Settings Drawer */}
          {showAdvanced && (
            <div className="bg-white/60 border border-emerald-900/10 rounded-2xl p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1.5">
                    Speech Engine
                  </span>
                  <div className="grid grid-cols-2 gap-1 bg-emerald-50/70 p-1 rounded-xl border border-emerald-900/10">
                    <button
                      type="button"
                      onClick={() => setSttEngine('tinyasr_wasm')}
                      disabled={busyControls}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                        sttEngine === 'tinyasr_wasm'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Browser WASM
                    </button>
                    <button
                      type="button"
                      onClick={() => setSttEngine('sarvam_cloud')}
                      disabled={busyControls}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                        sttEngine === 'sarvam_cloud'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sarvam Cloud
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block mb-1.5">
                    Answer LLM
                  </span>
                  <div className="grid grid-cols-2 gap-1 bg-emerald-50/70 p-1 rounded-xl border border-emerald-900/10">
                    <button
                      type="button"
                      onClick={() => setGenerationBackend('groq')}
                      disabled={busyControls}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                        generationBackend === 'groq'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Groq
                    </button>
                    <button
                      type="button"
                      onClick={() => setGenerationBackend('sarvam')}
                      disabled={busyControls}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                        generationBackend === 'sarvam'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sarvam
                    </button>
                  </div>
                </div>
              </div>

              {sttEngine === 'tinyasr_wasm' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-900/10 text-xs text-slate-600">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={freeRamAfterStop}
                      onChange={(e) => setFreeRamAfterStop(e.target.checked)}
                      disabled={busyControls}
                      className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>Free WASM RAM after query</span>
                  </label>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      Cache: {cachedPacksCount}/2 ({cachedSizeMb} MiB)
                    </span>
                    <button
                      type="button"
                      onClick={clearWasmCache}
                      disabled={busyControls || cachedSizeMb === '0.0'}
                      className="text-rose-600 hover:text-rose-700 font-semibold disabled:opacity-40"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Download Progress */}
          {downloadProgress && (
            <div className="bg-white/75 border border-emerald-900/10 rounded-2xl p-3 space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono text-emerald-800">
                <span>Downloading {downloadProgress.file}</span>
                <span>
                  {(downloadProgress.loaded / (1024 * 1024)).toFixed(1)} / {(downloadProgress.total / (1024 * 1024)).toFixed(1)} MiB
                </span>
              </div>
              <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-150"
                  style={{
                    width: `${Math.min(100, Math.round((downloadProgress.loaded / Math.max(1, downloadProgress.total)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Centered Mic Action */}
          <div className="text-center space-y-2">
            <MicRecorder
              isRecording={isRecording}
              isProcessing={isProcessing || isPreparingStt}
              startRecording={startRecording}
              stopRecording={stopRecording}
            />

            {sttStatus && sttEngine === 'tinyasr_wasm' && (
              <p className="text-[11px] font-mono text-emerald-700/80">{sttStatus}</p>
            )}

            {!isRecording && !isProcessing && !pipelineResponse && (
              <p className="text-xs text-slate-400">
                {sttEngine === 'tinyasr_wasm'
                  ? `Speaking in ${getLanguageDisplayLabel(selectedLang)} • runs privately in browser`
                  : 'Audio processed via Sarvam Cloud'}
              </p>
            )}
          </div>

          {/* Live Transcript Pill */}
          {sttEngine === 'tinyasr_wasm' && (isRecording || liveTranscript) && !pipelineResponse && (
            <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-2xl px-4 py-3 text-sm text-emerald-950">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 block mb-0.5">
                Live Transcript
              </span>
              <p className="italic">{liveTranscript || 'Listening…'}</p>
            </div>
          )}

          {(pipelineResponse || error) && (
            <div className="flex justify-center pt-1">
              <button
                onClick={resetQuery}
                className="px-4 py-2 rounded-full bg-white/80 hover:bg-white border border-emerald-900/10 text-xs font-semibold text-slate-600 hover:text-emerald-800 transition"
              >
                Ask Another Question
              </button>
            </div>
          )}
        </section>

        {/* Error Banner */}
        {error && (
          <div className="glass-panel rounded-2xl p-4 border-l-4 border-l-rose-500 text-rose-800 text-xs">
            <strong className="block mb-0.5">Error</strong>
            {error}
          </div>
        )}

        {/* Answer / Guardrail */}
        {pipelineResponse?.is_blocked && (
          <GuardrailNotice
            blockReason={pipelineResponse.block_reason}
            answer={pipelineResponse.answer}
          />
        )}

        {pipelineResponse && !pipelineResponse.is_blocked && (
          <AnswerCard
            query={pipelineResponse.query}
            answer={pipelineResponse.answer}
            citations={pipelineResponse.citations}
            language={pipelineResponse.language}
          />
        )}

        {/* Compact Pipeline Timing Bar */}
        <PipelineStatus
          currentStage={currentStage}
          timing={pipelineResponse?.timing}
          isBlocked={pipelineResponse?.is_blocked}
          blockReason={pipelineResponse?.block_reason}
          sttEngine={sttEngine}
        />
      </main>

      <footer className="relative z-10 text-center py-5 text-[11px] text-slate-400">
        IndicVoice RAG • TinyASR WASM &amp; Qdrant
      </footer>
    </div>
  );
}
