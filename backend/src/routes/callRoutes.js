import { Router } from 'express';
import { startCall, handleCall, getSummary, handleSTT, getCallHistory } from '../controllers/callController.js';

const router = Router();
router.post('/start', startCall);
router.post('/', handleCall);
router.post('/summary', getSummary);
router.post('/stt', handleSTT);
router.get('/history/:sessionId', getCallHistory);
export default router;
