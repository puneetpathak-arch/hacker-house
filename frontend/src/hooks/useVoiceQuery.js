import { useState, useRef, useEffect } from 'react';
import { queryVoiceRAG } from '../api/client';

export function useVoiceQuery() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStage, setCurrentStage] = useState('idle'); // idle, recording, uploading, processing, completed, blocked, failed
  const [pipelineResponse, setPipelineResponse] = useState(null);
  const [error, setError] = useState(null);
  const [generationBackend, setGenerationBackend] = useState('groq'); // groq or sarvam

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Clean up recording stream on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    setPipelineResponse(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Determine supported MIME types
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/ogg';
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/mp4';
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = ''; // Let browser choose default
      }

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        
        // Stop all audio tracks to release microphone
        stream.getTracks().forEach(track => track.stop());

        // Process audio
        await processAudioQuery(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(200); // chunk every 200ms
      setIsRecording(true);
      setCurrentStage('recording');
    } catch (err) {
      console.error('Failed to access microphone:', err);
      setError('Microphone access denied or not supported.');
      setCurrentStage('failed');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processAudioQuery = async (audioBlob) => {
    setIsProcessing(true);
    setCurrentStage('uploading');
    
    try {
      // Transition to processing (waiting for backend response)
      setCurrentStage('processing');
      
      const response = await queryVoiceRAG(audioBlob, generationBackend);
      setPipelineResponse(response);
      
      if (response.is_blocked) {
        setCurrentStage('blocked');
      } else {
        setCurrentStage('completed');
      }
    } catch (err) {
      console.error('RAG pipeline execution failed:', err);
      setError(err.message || 'RAG Pipeline execution failed.');
      setCurrentStage('failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetQuery = () => {
    setIsRecording(false);
    setIsProcessing(false);
    setCurrentStage('idle');
    setPipelineResponse(null);
    setError(null);
  };

  return {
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
  };
}
