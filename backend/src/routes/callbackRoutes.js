import {listTeamFollowUps,updateTeamFollowUp} from '../services/teamFollowUpService.js';
import {Router} from 'express';
import {listCallbacks,editCallback} from '../services/callbackService.js';
const router=Router();
router.get('/team',async(req,res,next)=>{try{res.json(await listTeamFollowUps());}catch(e){next(e);}});
router.post('/team/:id/:action',async(req,res,next)=>{try{res.json(await updateTeamFollowUp(req.params.id,req.params.action));}catch(e){next(e);}});
router.get('/',async(req,res,next)=>{try{res.json(await listCallbacks());}catch(e){next(e);}});
router.post('/:id/:action',async(req,res,next)=>{try{res.json(await editCallback(req.params.id,req.params.action,req.body));}catch(e){next(e);}});
export default router;
