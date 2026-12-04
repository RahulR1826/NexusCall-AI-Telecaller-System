import { Router } from 'express';
import { getCallLogs } from '../config/database.js';
import { getAnalyticsData } from '../controllers/analyticsController.js';

const router = Router();
router.get('/calls', async (req,res,next) => { try { res.json(await getCallLogs({ limit: 10000 })); } catch (e) { next(e); } });
router.get('/', getAnalyticsData);
export default router;
