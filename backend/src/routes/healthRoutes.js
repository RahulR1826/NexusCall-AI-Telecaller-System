import { Router } from 'express';
import { config } from '../config/env.js';
import { getDatabaseStatus } from '../config/database.js';
import { telephonyService } from '../services/telephonyService.js';
import { getTwilioStatus } from '../services/twilioService.js';

const router = Router();

router.get('/', async (req, res) => {
  const telephonyStatus = await telephonyService.getStatus();

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      browserVoice: { engine:config.browserVoiceEngine },
      llm: {
        configured: config.llm.configured,
        provider: config.llm.provider,
        model: config.llm.model,
      },
      stt: {
        configured: config.elevenlabs.sttConfigured,
        provider: 'ElevenLabs',
      },
      tts: {
        configured: config.elevenlabs.ttsConfigured,
        provider: 'ElevenLabs',
        voiceConfigured: Boolean(config.elevenlabs.voiceId && config.elevenlabs.voiceId !== 'your_voice_id_here'),
      },
      database: {
        mode: getDatabaseStatus(),
      },
      twilio: getTwilioStatus(),
      telephony: {
        configured: telephonyStatus.ariConfigured,
        provider: 'Asterisk ARI / PJSIP',
        connected: telephonyStatus.connection?.connected || false,
      },
    },
  });
});

export default router;
