import { useState, useRef, useEffect } from 'react';
import { queryVoiceRAG, queryTextRAG } from '../api/client';
import { TinyAsrBrowserClient } from '../stt/tinyasrClient';

export function useVoiceQuery() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPreparingStt, setIsPreparingStt] = useState(false);
  const [currentStage, setCurrentStage] = useState('idle'); // idle, preparing, recording, uploading, processing, completed, blocked, failed
  const [pipelineResponse, setPipelineResponse] = useState(null);
  const [error, setError] = useState(null);

  const [sttEngine, setSttEngine] = useState('tinyasr_wasm'); // 'tinyasr_wasm' | 'sarvam_cloud'
  const [selectedLang, setSelectedLang] = useState(() => {
    try {
      return localStorage.getItem('indic_voice_rag.lang') || 'hi';
    } catch {
      return 'hi';
    }
  });
  const [freeRamAfterStop, setFreeRamAfterStop] = useState(true);
  const [generationBackend, setGenerationBackend] = useState('groq'); // groq or sarvam

  const [liveTranscript, setLiveTranscript] = useState('');
  const [sttStatus, setSttStatus] = useState('');
  const [downloadProgress, setDownloadProgress] = useState(null); // { file, loaded, total } | null
  const [cacheSummary, setCacheSummary] = useState([]);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const wasmClientRef = useRef(null);

  const getWasmClient = () => {
    if (!wasmClientRef.current) {
      wasmClientRef.current = new TinyAsrBrowserClient();
    }
    return wasmClientRef.current;
  };

  const refreshCacheSummary = async () => {
    try {
      const summary = await getWasmClient().getCacheSummary();
      setCacheSummary(summary);
    } catch {
      // Ignore if worker not initialized yet
    }
  };

  const updateSelectedLang = (lang) => {
    setSelectedLang(lang);
    try {
      localStorage.setItem('indic_voice_rag.lang', lang);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    refreshCacheSummary();
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      wasmClientRef.current?.dispose();
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    setPipelineResponse(null);
    setLiveTranscript('');
    setDownloadProgress(null);

    if (sttEngine === 'tinyasr_wasm') {
      setIsPreparingStt(true);
      setCurrentStage('preparing');
      setSttStatus('Initializing TinyASR WASM...');
      try {
        const client = getWasmClient();
        await client.startRecording({
          lang: selectedLang,
          freeAfterStop: freeRamAfterStop,
          onDownloadProgress: (prog) => setDownloadProgress(prog),
          onStatus: (text) => setSttStatus(text),
          onTranscriptUpdate: ({ fullText }) => setLiveTranscript(fullText),
          onError: (err) => setError(err.message),
        });
        setDownloadProgress(null);
        setSttStatus(freeRamAfterStop ? 'Listening on-device (RAM will free after stop)...' : 'Listening on-device...');
        setIsPreparingStt(false);
        setIsRecording(true);
        setCurrentStage('recording');
        refreshCacheSummary();
      } catch (err) {
        console.error('Failed to start TinyASR WASM recording:', err);
        setError(err.message || 'Failed to initialize TinyASR browser WASM.');
        setIsPreparingStt(false);
        setIsRecording(false);
        setDownloadProgress(null);
        setCurrentStage('failed');
      }
      return;
    }

    // Fallback: Sarvam Cloud STT via MediaRecorder WebM upload
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'audio/ogg';
      if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'audio/mp4';
      if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = '';

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop());
        await processAudioQuery(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(200);
      setIsRecording(true);
      setCurrentStage('recording');
    } catch (err) {
      console.error('Failed to access microphone:', err);
      setError('Microphone access denied or not supported.');
      setCurrentStage('failed');
    }
  };

  const stopRecording = async () => {
    if (sttEngine === 'tinyasr_wasm') {
      setIsRecording(false);
      setIsProcessing(true);
      setCurrentStage('processing');
      setSttStatus('Finalizing on-device transcript...');
      try {
        const { transcript, sttMs, modelFreed } = await getWasmClient().stopRecording();
        setLiveTranscript(transcript);
        setSttStatus(modelFreed ? 'WASM model freed (0 MiB idle RAM)' : 'Model kept warm in tab RAM');
        await processTextQuery(transcript, selectedLang, sttMs);
      } catch (err) {
        console.error('TinyASR stop/RAG failed:', err);
        setError(err.message || 'TinyASR transcription failed.');
        setCurrentStage('failed');
        setIsProcessing(false);
      }
      return;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processTextQuery = async (transcript, language, sttMs) => {
    setIsProcessing(true);
    setCurrentStage('processing');
    try {
      const response = await queryTextRAG({
        query: transcript,
        language,
        backend: generationBackend,
        sttMs,
      });
      setPipelineResponse(response);
      setCurrentStage(response.is_blocked ? 'blocked' : 'completed');
    } catch (err) {
      console.error('Text RAG pipeline execution failed:', err);
      setError(err.message || 'RAG Pipeline execution failed.');
      setCurrentStage('failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const processAudioQuery = async (audioBlob) => {
    setIsProcessing(true);
    setCurrentStage('uploading');

    try {
      setCurrentStage('processing');
      const response = await queryVoiceRAG(audioBlob, generationBackend);
      setPipelineResponse(response);
      setCurrentStage(response.is_blocked ? 'blocked' : 'completed');
    } catch (err) {
      console.error('RAG pipeline execution failed:', err);
      setError(err.message || 'RAG Pipeline execution failed.');
      setCurrentStage('failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const clearWasmCache = async () => {
    await getWasmClient().clearCache();
    setCacheSummary([]);
    setSttStatus('Browser model cache cleared.');
  };

  const resetQuery = () => {
    setIsRecording(false);
    setIsPreparingStt(false);
    setIsProcessing(false);
    setCurrentStage('idle');
    setPipelineResponse(null);
    setLiveTranscript('');
    setDownloadProgress(null);
    setError(null);
  };

  return {
    isRecording,
    isPreparingStt,
    isProcessing,
    currentStage,
    pipelineResponse,
    error,
    sttEngine,
    setSttEngine,
    selectedLang,
    setSelectedLang: updateSelectedLang,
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
  };
}
