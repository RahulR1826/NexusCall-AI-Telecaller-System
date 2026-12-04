import { ariService } from './ariService.js';
import { logger } from '../utils/logger.js';

/**
 * Telephony Service
 * Manages PBX call sessions, dialing, state transitions, and audio streaming.
 */
class TelephonyService {
  async getStatus() {
    const ariStatus = await ariService.testConnection();
    return {
      enabled: ariService.isConfigured,
      ariConfigured: ariService.isConfigured,
      connection: ariStatus,
      activeCalls: ariService.activeChannels.size,
    };
  }

  async dialPjsip(endpoint, customerInfo = {}, sessionId) {
    if (!ariService.isConfigured) {
      throw Object.assign(
        new Error('Asterisk ARI/PJSIP is not configured. Use Browser Voice Demo mode, or set ARI_URL, ARI_USERNAME, ARI_PASSWORD in .env.'),
        { code: 'TELEPHONY_NOT_CONFIGURED' }
      );
    }

    const channel = await ariService.originateCall(endpoint, {
      sessionId,
      customerName: customerInfo.name || 'Valued Customer',
      customerCompany: customerInfo.company || '',
    });

    return {
      success: true,
      channelId: channel.id,
      endpoint,
      sessionId,
      state: channel.state,
    };
  }

  async endCall(channelId) {
    await ariService.hangupChannel(channelId);
    return { success: true, message: 'Call ended' };
  }
}

export const telephonyService = new TelephonyService();
