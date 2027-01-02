const API_BASE_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : '';

/**
 * Uploads voice query audio bytes (Sarvam cloud STT) and returns the pipeline execution response.
 */
export async function queryVoiceRAG(audioBlob, backend = '') {
  const formData = new FormData();
  formData.append('file', audioBlob, 'query_audio.webm');

  if (backend) {
    formData.append('backend', backend);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/query`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP Error ${response.status}: ${errorText || response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error during audio API request:', error);
    throw error;
  }
}

/**
 * Sends client-transcribed text (from TinyASR Browser WASM) to the backend RAG pipeline.
 */
export async function queryTextRAG({ query, language = 'hi', backend = '', sttMs = 0 }) {
  try {
    const response = await fetch(`${API_BASE_URL}/query/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        language,
        backend: backend || null,
        stt_ms: sttMs || 0,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP Error ${response.status}: ${errorText || response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error during text RAG API request:', error);
    throw error;
  }
}

/**
 * Hits the backend health endpoint to check connection.
 */
export async function checkBackendHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (response.ok) {
      const data = await response.json();
      return data.status === 'healthy';
    }
    return false;
  } catch {
    return false;
  }
}
