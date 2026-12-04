import {Router} from 'express';
import {listKnowledgeGaps,reviewKnowledgeGap} from '../services/knowledgeGapService.js';
const router=Router();
router.get('/:campaignId',async(req,res,next)=>{try{res.json(await listKnowledgeGaps(req.params.campaignId));}catch(e){next(e);}});
router.post('/:campaignId/:id/:action',async(req,res,next)=>{try{res.json(await reviewKnowledgeGap(req.params.campaignId,req.params.id,req.params.action,req.body.answer));}catch(e){next(e);}});
export default router;
