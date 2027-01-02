import React from 'react';

export default function MicRecorder({
  isRecording,
  isProcessing,
  startRecording,
  stopRecording
}) {
  const handleToggleRecord = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-3 space-y-3">
      <div className="relative flex items-center justify-center">
        {isRecording && (
          <>
            <span className="absolute inline-flex h-24 w-24 rounded-full bg-emerald-400/30 animate-ping"></span>
            <span className="absolute inline-flex h-28 w-28 rounded-full bg-emerald-300/20 animate-pulse"></span>
          </>
        )}

        <button
          onClick={handleToggleRecord}
          disabled={isProcessing}
          className={`relative z-10 flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 transform focus:outline-none hover:scale-105 active:scale-95 ${
            isRecording
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white ring-4 ring-emerald-200 shadow-xl shadow-emerald-600/30'
              : isProcessing
              ? 'bg-slate-200 cursor-not-allowed text-slate-400 border border-slate-300/60'
              : 'bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-xl shadow-emerald-500/30 ring-4 ring-white/80'
          }`}
          title={isRecording ? 'Stop recording' : 'Tap to speak'}
        >
          {isRecording ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
            </svg>
          ) : isProcessing ? (
            <svg className="animate-spin h-7 w-7 text-emerald-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          )}
        </button>
      </div>

      <p className="text-xs font-medium text-slate-600">
        {isRecording
          ? 'Listening… tap to stop'
          : isProcessing
          ? 'Processing…'
          : 'Tap microphone to speak'}
      </p>
    </div>
  );
}
