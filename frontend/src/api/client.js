const API_BASE_URL = import.meta.env.VITE_API_URL !== undefined ? import.meta.env.VITE_API_URL : '';

/**
 * Uploads voice query audio bytes and returns the pipeline execution response.
 * 
 * @param {Blob} audioBlob - The recorded audio Blob (WebM or WAV).
 * @param {string} [backend] - Optional backend override ('groq' or 'sarvam').
 * @returns {Promise<Object>} The JSON response matching the QueryResponse schema.
 */
export async function queryVoiceRAG(audioBlob, backend = '') {
  const formData = new FormData();
  
  // Use .webm extension as standard browser recording format
  formData.append('file', audioBlob, 'query_audio.webm');
  
  if (backend) {
    formData.append('backend', backend);
  }
  
  try {
    console.log(`Uploading voice query to ${API_BASE_URL}/query...`);
    const response = await fetch(`${API_BASE_URL}/query`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP Error ${response.status}: ${errorText || response.statusText}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error during API request:', error);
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
  } catch (error) {
    return false;
  }
}
