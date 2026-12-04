import { synthesizeSpeech } from '../services/ttsService.js';
import { transcribeAudio } from '../services/sttService.js';
import { logger } from '../utils/logger.js';

// POST /api/voice/tts
export const handleTTS = async (req, res, next) => {
  try {
    const { text, voiceId } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const buffer = await synthesizeSpeech(text, voiceId || null);
    const audioBase64 = buffer.toString('base64');
    res.json({ audio: audioBase64, format: 'mp3' });
  } catch (err) {
    if (err.code === 'TTS_NOT_CONFIGURED' || err.code === 'TTS_NO_VOICE_ID') {
      return res.status(503).json({ error: err.message, code: err.code });
    }
    next(err);
  }
};

// POST /api/voice/stt
export const handleSTT = async (req, res, next) => {
  try {
    const { audioData, contentType = 'audio/webm' } = req.body;
    if (!audioData) return res.status(400).json({ error: 'audioData (base64) is required' });

    const audioBuffer = Buffer.from(audioData, 'base64');
    const transcript = await transcribeAudio(audioBuffer, contentType);
    res.json({ transcript });
  } catch (err) {
    if (err.code === 'STT_NOT_CONFIGURED') {
      return res.status(503).json({ error: err.message, code: err.code });
    }
    next(err);
  }
};
