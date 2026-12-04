import { Router } from 'express';
import { telephonyService } from '../services/telephonyService.js';
import { v4 as uuid } from 'uuid';

const router = Router();

// GET /api/telephony/status
router.get('/status', async (req, res, next) => {
  try {
    const status = await telephonyService.getStatus();
    res.json(status);
  } catch (err) {
    next(err);
  }
});

// POST /api/telephony/dial
router.post('/dial', async (req, res, next) => {
  try {
    const { endpoint, customerInfo = {}, sessionId = uuid() } = req.body;
    if (!endpoint) {
      return res.status(400).json({ error: 'endpoint is required (e.g., PJSIP/1001)' });
    }
    const result = await telephonyService.dialPjsip(endpoint, customerInfo, sessionId);
    res.json(result);
  } catch (err) {
    if (err.code === 'TELEPHONY_NOT_CONFIGURED' || err.code === 'ARI_NOT_CONFIGURED') {
      return res.status(503).json({ error: err.message, code: err.code });
    }
    next(err);
  }
});

// POST /api/telephony/hangup
router.post('/hangup', async (req, res, next) => {
  try {
    const { channelId } = req.body;
    if (!channelId) return res.status(400).json({ error: 'channelId is required' });
    const result = await telephonyService.endCall(channelId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
