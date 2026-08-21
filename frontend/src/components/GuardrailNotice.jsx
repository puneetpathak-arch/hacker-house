import React from 'react';

export default function GuardrailNotice({ blockReason, answer }) {
  if (!blockReason) return null;

  const getReasonDetails = (reason) => {
    switch (reason) {
      case 'off_topic':
        return {
          title: 'विषय से बाहर (Off Topic)',
          description: 'आपका प्रश्न सिस्टम के स्वीकार्य विषयों से बाहर पाया गया। कृपया इस RAG सिस्टम से संबंधित प्रश्न ही पूछें।',
          colorClass: 'border-amber-500 bg-amber-950/20 text-amber-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )
        };
      case 'safety_violation':
        return {
          title: 'असुरक्षित सामग्री (Safety Block)',
          description: 'सुरक्षा चिंताओं के कारण इस प्रश्न को ब्लॉक किया गया है। कृपया आपत्तिजनक या हानिकारक भाषा का प्रयोग न करें।',
          colorClass: 'border-red-500 bg-red-950/20 text-red-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          )
        };
      case 'ungrounded':
        return {
          title: 'अनुपलब्ध जानकारी (Ungrounded Response Blocked)',
          description: 'सिस्टम ने पाया कि उत्पन्न उत्तर संदर्भ डेटा द्वारा समर्थित नहीं है (मतिभ्रम/Hallucination से बचाव)। सुरक्षा के लिए उत्तर को रोक दिया गया है।',
          colorClass: 'border-indigo-500 bg-indigo-950/20 text-indigo-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          )
        };
      case 'stt_failed':
        return {
          title: 'ट्रांसक्रिप्शन विफल (Transcription Failed)',
          description: 'ऑडियो ट्रांसक्रिप्शन विफल रहा। कृपया फिर से स्पष्ट रूप से बोलने का प्रयास करें।',
          colorClass: 'border-rose-500 bg-rose-950/20 text-rose-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          )
        };
      case 'empty_query':
        return {
          title: 'आवाज नहीं मिली (No Speech Detected)',
          description: 'कोई आवाज नहीं सुनाई दी। कृपया माइक बटन दबाएं और फिर से बोलें।',
          colorClass: 'border-gray-500 bg-gray-950/20 text-gray-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          )
        };
      case 'unsupported_language':
        return {
          title: 'असमर्थित भाषा (Unsupported Language)',
          description: 'सिस्टम केवल हिंदी (hi), तमिल (ta) और बंगाली (bn) भाषाओं में प्रश्नों का उत्तर दे सकता है। (Only Hindi, Tamil, and Bengali are supported.)',
          colorClass: 'border-purple-500 bg-purple-950/20 text-purple-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
            </svg>
          )
        };
      case 'generation_failed':
        return {
          title: 'उत्तर जनरेशन त्रुटि (Generation Error)',
          description: 'उत्तर तैयार करते समय एक तकनीकी समस्या आई। मॉडल या सर्वर से उत्तर प्राप्त नहीं हो सका।',
          colorClass: 'border-rose-500 bg-rose-950/20 text-rose-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )
        };
      default:
        return {
          title: 'अनुरोध अस्वीकृत (Request Blocked)',
          description: 'सुरक्षा या नीति चिंताओं के कारण आपका अनुरोध अस्वीकृत कर दिया गया है।',
          colorClass: 'border-red-500 bg-red-950/20 text-red-300',
          icon: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          )
        };
    }
  };

  const details = getReasonDetails(blockReason);

  return (
    <div className={`w-full max-w-lg mx-auto border-l-4 rounded-r-2xl p-5 shadow-xl backdrop-blur-md transition-all duration-350 ${details.colorClass}`}>
      <div className="flex space-x-4">
        <div className="flex-shrink-0 mt-0.5">{details.icon}</div>
        <div className="flex-1 space-y-1">
          <h4 className="text-sm font-bold tracking-wide uppercase">{details.title}</h4>
          <p className="text-xs leading-relaxed opacity-90">{details.description}</p>
          {answer && (
            <div className="mt-3 p-3 bg-black/30 rounded-lg text-sm border border-white/5 italic font-sans">
              <strong>संदेश:</strong> {answer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
