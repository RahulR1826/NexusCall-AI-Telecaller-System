import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { initDatabase } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';

import callbackRoutes from './routes/callbackRoutes.js';
import knowledgeGapRoutes from './routes/knowledgeGapRoutes.js';
import callRoutes from './routes/callRoutes.js';
import campaignRoutes from './routes/campaignRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import telephonyRoutes from './routes/telephonyRoutes.js';
import twilioRoutes from './routes/twilioRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import authRoutes, { requireAuth } from './routes/authRoutes.js';
import { restoreSessions } from './services/memoryService.js';
import { recoverCampaigns } from './services/campaignService.js';

const app = express();

// CORS — allow both Vite ports
const allowedOrigins = [
  config.frontendUrl,
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin) || /^https:\/\/[a-z0-9-]+\.ngrok(-free)?\.(app|dev)$/.test(origin)) return cb(null, true);
    cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));

app.use(express.json({ limit: '50mb' })); // Large for audio base64
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth',authRoutes);
app.use('/api',(req,res,next)=>{
  // Twilio cannot sign in: its callback routes retain cryptographic signature validation.
  if(req.path==='/health'||(req.method==='POST'&&['/twilio/voice','/twilio/gather','/twilio/status'].includes(req.path))||(req.method==='GET'&&req.path.startsWith('/twilio/audio/')))return next();
  return requireAuth(req,res,next);
});
app.use('/api/health', healthRoutes);
app.use('/api/call', callRoutes);
app.use('/api/campaign', campaignRoutes);
app.use('/api/knowledge-gaps',knowledgeGapRoutes);
app.use('/api/callbacks',callbackRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/telephony', telephonyRoutes);
app.use('/api/twilio', twilioRoutes);
app.use('/api/feedback', feedbackRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// Error handler
app.use(errorHandler);

// Bootstrap
export async function bootstrap() {
  await initDatabase();
  await restoreSessions();
  await recoverCampaigns();
  logger.info(`LLM: ${config.llm.configured ? `${config.llm.provider} / ${config.llm.model}` : 'NOT CONFIGURED'}`);
  logger.info(`TTS: ${config.elevenlabs.ttsConfigured ? 'ElevenLabs (ready)' : 'NOT CONFIGURED'}`);
  logger.info(`STT: ${config.elevenlabs.sttConfigured ? 'ElevenLabs (ready)' : 'NOT CONFIGURED'}`);
  logger.info(`Twilio: ${config.twilio.configured ? 'configured' : 'NOT CONFIGURED'}`);
  return app;
}

export default app;
