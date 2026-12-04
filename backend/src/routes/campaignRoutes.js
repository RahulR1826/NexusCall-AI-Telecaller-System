import { Router } from 'express';
import { createCampaign, listCampaigns, getCampaignById, updateCampaignById, startCampaign, pauseCampaign, stopCampaign, uploadContacts } from '../controllers/campaignController.js';

const router = Router();
router.post('/', createCampaign);
router.post('/:id/contacts', uploadContacts);
router.get('/', listCampaigns);
router.get('/:id', getCampaignById);
router.put('/:id', updateCampaignById);
router.post('/:id/start', startCampaign);
router.post('/:id/pause', pauseCampaign);
router.post('/:id/stop', stopCampaign);
export default router;
