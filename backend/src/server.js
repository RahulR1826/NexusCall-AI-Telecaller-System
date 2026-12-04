import {startCallbackWorker,recoverCallbacks} from './services/callbackWorker.js';
import { bootstrap } from './app.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';
import { startTunnel } from './services/tunnelService.js';
import { startCampaignWorker } from './services/campaignService.js';
import { reconcilePhoneCalls } from './services/phoneCallService.js';

bootstrap().then(async(app) => {
  await recoverCallbacks();
  const server = app.listen(config.port, () => {
    logger.info(`NexusCall backend running on http://localhost:${config.port}`);
    startTunnel(config.port);
    startCampaignWorker();
    startCallbackWorker();
    setInterval(reconcilePhoneCalls, 5000).unref();
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      logger.error(`Port ${config.port} is already in use. Kill the process and try again.`);
    } else {
      logger.error(`Server error: ${err.message}`);
    }
    process.exit(1);
  });
}).catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
