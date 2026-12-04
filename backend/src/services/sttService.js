import axios from 'axios';
import FormData from 'form-data';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Convert audio buffer to text using ElevenLabs STT
 */
export async function transcribeAudio(audioBuffer, contentType = 'audio/webm') {
  if (!config.elevenlabs.sttConfigured) {
    throw Object.assign(new Error('ElevenLabs STT not configured. Set ELEVEN_API_KEY in .env'), { code: 'STT_NOT_CONFIGURED' });
  }

  const formData = new FormData();
  const filename = contentType.includes('webm') ? 'audio.webm' : 'audio.wav';
  formData.append('file', audioBuffer, { filename, contentType });
  // ElevenLabs STT also accepts model_id
  formData.append('model_id', 'scribe_v1');

  try {
    const response = await axios.post(
      'https://api.elevenlabs.io/v1/speech-to-text',
      formData,
      {
        headers: {
          'xi-api-key': config.elevenlabs.apiKey,
          ...formData.getHeaders(),
        },
        timeout: 30000,
      }
    );
    const text = response.data?.text || response.data?.transcript || '';
    logger.info(`STT result: "${text.substring(0, 60)}..."`);
    return text.trim();
  } catch (err) {
    const msg = err.response?.data?.detail || err.message;
    logger.error(`STT error: ${msg}`);
    throw Object.assign(new Error(`STT failed: ${msg}`), { code: 'STT_ERROR' });
  }
}
