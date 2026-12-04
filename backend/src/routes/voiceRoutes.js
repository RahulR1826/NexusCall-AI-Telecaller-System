import { Router } from 'express';
import { handleTTS, handleSTT } from '../controllers/voiceController.js';

const router = Router();
router.post('/tts', handleTTS);
router.post('/stt', handleSTT);
export default router;
