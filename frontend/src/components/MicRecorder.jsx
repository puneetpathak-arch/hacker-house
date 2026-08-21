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
    <div className="flex flex-col items-center justify-center p-6 space-y-4">
      <div className="relative flex items-center justify-center">
        {/* Animated outer pulse rings when recording */}
        {isRecording && (
          <>
            <span className="absolute inline-flex h-24 w-24 rounded-full bg-red-500 opacity-20 animate-ping"></span>
            <span className="absolute inline-flex h-28 w-28 rounded-full bg-red-400 opacity-10 animate-pulse"></span>
          </>
        )}

        <button
          onClick={handleToggleRecord}
          disabled={isProcessing}
          className={`relative z-10 flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 transform shadow-lg focus:outline-none hover:scale-105 active:scale-95 ${
            isRecording
              ? 'bg-red-500 hover:bg-red-600 text-white ring-4 ring-red-300'
              : isProcessing
              ? 'bg-gray-600 cursor-not-allowed text-gray-300'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-500/50'
          }`}
          title={isRecording ? "Stop recording" : "Click to speak"}
        >
          {isRecording ? (
            // Stop Icon
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
            </svg>
          ) : isProcessing ? (
            // Loading Spinner
            <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            // Mic Icon
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          )}
        </button>
      </div>

      <div className="text-center">
        <p className="text-sm font-semibold text-gray-300">
          {isRecording
            ? 'बोलना जारी रखें... रोकने के लिए बटन दबाएं (Listening... Tap to stop)'
            : isProcessing
            ? 'प्रक्रिया जारी है... (Processing...)'
            : 'प्रश्न पूछने के लिए माइक दबाएं (Tap mic to ask a question)'}
        </p>
        {isRecording && (
          <div className="flex items-center justify-center space-x-1 mt-2">
            <span className="w-1.5 h-4 bg-red-400 rounded animate-bounce [animation-delay:-0.3s]"></span>
            <span className="w-1.5 h-6 bg-red-500 rounded animate-bounce [animation-delay:-0.15s]"></span>
            <span className="w-1.5 h-5 bg-red-400 rounded animate-bounce"></span>
          </div>
        )}
      </div>
    </div>
  );
}
