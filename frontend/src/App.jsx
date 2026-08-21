import React, { useState, useEffect } from 'react';
import { useVoiceQuery } from './hooks/useVoiceQuery';
import MicRecorder from './components/MicRecorder';
import PipelineStatus from './components/PipelineStatus';
import AnswerCard from './components/AnswerCard';
import GuardrailNotice from './components/GuardrailNotice';
import { checkBackendHealth } from './api/client';

export default function App() {
  const {
    isRecording,
    isProcessing,
    currentStage,
    pipelineResponse,
    error,
    generationBackend,
    setGenerationBackend,
    startRecording,
    stopRecording,
    resetQuery
  } = useVoiceQuery();

  const [isServerHealthy, setIsServerHealthy] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  // Check backend server health on mount
  useEffect(() => {
    const verifyHealth = async () => {
      setCheckingHealth(true);
      try {
        const healthy = await checkBackendHealth();
        setIsServerHealthy(healthy);
      } catch (err) {
        setIsServerHealthy(false);
      } finally {
        setCheckingHealth(false);
      }
    };
    verifyHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Background gradients */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[40%] -left-[20%] w-[80%] h-[80%] rounded-full bg-indigo-900/10 blur-[120px] animate-pulse"></div>
        <div className="absolute -bottom-[40%] -right-[20%] w-[80%] h-[80%] rounded-full bg-emerald-900/5 blur-[120px]"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-900/80">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-violet-300 to-emerald-400">
              स्वर्ण RAG
            </span>
            <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest block -mt-1 font-mono">IndicVoice-RAG</span>
          </div>
        </div>

        {/* Server Connection Status Indicator */}
        <div className="flex items-center space-x-2 bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
          <span className={`w-2 h-2 rounded-full ${checkingHealth ? 'bg-amber-500 animate-pulse' : isServerHealthy ? 'bg-emerald-500 shadow-lg shadow-emerald-500/50' : 'bg-red-500'}`}></span>
          <span className="text-xs font-medium text-slate-350">
            {checkingHealth ? 'Checking Connection...' : isServerHealthy ? 'Backend Active' : 'Backend Offline'}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left column: Setup & Control */}
        <div className="md:col-span-5 space-y-6">
          <div className="bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-850 p-6 shadow-xl space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-100">RAG Settings</h2>
              <p className="text-xs text-slate-400 mt-1">Configure your speech transcription and generative pipelines.</p>
            </div>

            {/* Pipeline Configuration Options */}
            <div className="space-y-4 pt-1">
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">Speech Language Model</label>
                <div className="bg-slate-950 border border-slate-850 p-3.5 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm">🇮🇳</span>
                    <div className="text-left">
                      <span className="text-sm font-semibold text-slate-200 block">Sarvam STT</span>
                      <span className="text-[10px] text-indigo-400 font-mono">saaras:v3 (Indic optimized)</span>
                    </div>
                  </div>
                  <span className="text-xs bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-900 font-mono font-bold">ACTIVE</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">Generation Backend (LLM)</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-850">
                  <button
                    onClick={() => setGenerationBackend('sarvam')}
                    disabled={isRecording || isProcessing}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                      generationBackend === 'sarvam'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    Sarvam LLM
                  </button>
                  <button
                    onClick={() => setGenerationBackend('groq')}
                    disabled={isRecording || isProcessing}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                      generationBackend === 'groq'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    Groq (Llama)
                  </button>
                </div>
                <span className="text-[10px] text-slate-500 block mt-1.5 text-center leading-relaxed">
                  {generationBackend === 'sarvam' 
                    ? '⚡ Selected based on latency benchmarks (Sarvam-2b Indic-optimized).'
                    : '🔥 Selected for low time-to-first-token inference with Llama.'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 backdrop-blur-md rounded-3xl border border-slate-850 p-6 shadow-xl space-y-6 text-center">
            <div>
              <h3 className="text-md font-bold text-slate-200">Ask a Question</h3>
              <p className="text-xs text-slate-400 mt-1">Speak in Hindi or code-mixed Hindi-English about any solar or capital concepts in the MSMARCO dataset.</p>
            </div>

            <div className="flex justify-center py-2">
              <MicRecorder
                isRecording={isRecording}
                isProcessing={isProcessing}
                startRecording={startRecording}
                stopRecording={stopRecording}
              />
            </div>

            {(pipelineResponse || error) && (
              <button
                onClick={resetQuery}
                className="w-full bg-slate-950 hover:bg-slate-900 text-slate-300 border border-slate-850 py-2.5 rounded-xl text-xs font-bold transition-all duration-200"
              >
                Clear Results & Try Again
              </button>
            )}
          </div>
        </div>

        {/* Right column: Results & Progress */}
        <div className="md:col-span-7 space-y-6">
          {/* Display instructions if idle */}
          {currentStage === 'idle' && (
            <div className="bg-slate-900/20 rounded-3xl border border-slate-850/60 p-8 text-center space-y-4 max-w-lg mx-auto py-16">
              <div className="w-16 h-16 rounded-full bg-indigo-950/40 border border-indigo-900 flex items-center justify-center mx-auto text-indigo-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <div className="space-y-1">
                <h4 className="text-md font-bold text-slate-350">System is Ready</h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Tap the mic icon on the left, speak your query (e.g. "सूर्य क्या है?" or "भारत की राजधानी क्या है?"), and the system will run full RAG validation.
                </p>
              </div>
            </div>
          )}

          {/* Display Error Card if microphone or generic error */}
          {error && (
            <div className="bg-red-950/20 border border-red-900/60 text-red-300 rounded-3xl p-6 max-w-lg mx-auto space-y-3">
              <div className="flex items-center space-x-3">
                <span className="text-red-500 font-bold">⚠️ Connection Error</span>
              </div>
              <p className="text-xs leading-relaxed opacity-95">{error}</p>
            </div>
          )}

          {/* Pipeline Stage Tracker */}
          <PipelineStatus
            currentStage={currentStage}
            timing={pipelineResponse?.timing}
            isBlocked={pipelineResponse?.is_blocked}
            blockReason={pipelineResponse?.block_reason}
          />

          {/* Guardrails notification */}
          {pipelineResponse?.is_blocked && (
            <GuardrailNotice
              blockReason={pipelineResponse?.block_reason}
              answer={pipelineResponse?.answer}
            />
          )}

          {/* Answer details Card */}
          {pipelineResponse && !pipelineResponse.is_blocked && (
            <AnswerCard
              query={pipelineResponse.query}
              answer={pipelineResponse.answer}
              citations={pipelineResponse.citations}
              language={pipelineResponse.language}
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full text-center py-6 text-[11px] text-slate-500 border-t border-slate-900/80 mt-auto">
        <p>© 2026 IndicVoice-RAG System | Built with Qdrant, FastEmbed & Sarvam AI</p>
      </footer>
    </div>
  );
}
