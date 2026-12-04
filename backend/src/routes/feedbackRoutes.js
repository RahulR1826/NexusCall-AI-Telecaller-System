import { Router } from 'express';
import { randomUUID } from 'crypto';
import { listRecords, putRecord } from '../config/database.js';
const router = Router();
router.get('/', async (req,res,next) => { try { res.json((await listRecords('feedback')).sort((a,b) => b.createdAt.localeCompare(a.createdAt))); } catch(e) { next(e); } });
router.post('/', async (req,res,next) => {
  try {
    const { name, role = '', text, stars } = req.body;
    if (!String(name || '').trim() || !String(text || '').trim() || !Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({error:'Name, review and a rating from 1 to 5 are required'});
    const review = { id:randomUUID(), name:String(name).trim().slice(0,100), role:String(role).slice(0,100), text:String(text).trim().slice(0,3000), stars, createdAt:new Date().toISOString(), helpful:0 };
    await putRecord('feedback',review.id,review); res.status(201).json(review);
  } catch(e) { next(e); }
});
export default router;
