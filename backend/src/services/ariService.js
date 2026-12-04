import axios from 'axios';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Asterisk ARI (Asterisk REST Interface) Client
 * Connects to Asterisk ARI REST API and manages ARI resources.
 */
class AriService {
  constructor() {
    this.baseUrl = process.env.ARI_URL || 'http://localhost:8088/ari';
    this.username = process.env.ARI_USERNAME || 'asterisk';
    this.password = process.env.ARI_PASSWORD || 'asterisk';
    this.appName = process.env.ARI_APP_NAME || 'voiceiq';
    this.ws = null;
    this.activeChannels = new Map();
  }

  get isConfigured() {
    return Boolean(
      process.env.ARI_URL &&
      process.env.ARI_USERNAME &&
      process.env.ARI_PASSWORD
    );
  }

  get authHeader() {
    const creds = Buffer.from(`${this.username}:${this.password}`).toString('base64');
    return `Basic ${creds}`;
  }

  async testConnection() {
    if (!this.isConfigured) {
      return { connected: false, message: 'ARI credentials not configured in .env' };
    }
    try {
      const res = await axios.get(`${this.baseUrl}/asterisk/info`, {
        headers: { Authorization: this.authHeader },
        timeout: 4000,
      });
      return { connected: true, system: res.data?.system?.version || 'Asterisk' };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  }

  /**
   * Originate a call to a PJSIP endpoint
   * @param {string} endpoint - e.g. "PJSIP/1001" or "PJSIP/provider/phone_number"
   * @param {object} variables - Channel variables (sessionId, customerName, etc.)
   */
  async originateCall(endpoint, variables = {}) {
    if (!this.isConfigured) {
      throw Object.assign(
        new Error('Asterisk ARI is not configured. Set ARI_URL, ARI_USERNAME, ARI_PASSWORD in backend/.env'),
        { code: 'ARI_NOT_CONFIGURED' }
      );
    }

    try {
      logger.info(`Originating ARI call to ${endpoint} with app ${this.appName}...`);
      const res = await axios.post(
        `${this.baseUrl}/channels`,
        null,
        {
          params: {
            endpoint,
            app: this.appName,
            appArgs: variables.sessionId || 'voiceiq-call',
            callerId: 'NexusCall AI <1000>',
            variables: JSON.stringify(variables),
          },
          headers: { Authorization: this.authHeader },
          timeout: 10000,
        }
      );
      const channel = res.data;
      this.activeChannels.set(channel.id, {
        channelId: channel.id,
        endpoint,
        state: channel.state,
        sessionId: variables.sessionId,
        startedAt: new Date(),
      });
      return channel;
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      logger.error(`ARI originate error: ${msg}`);
      throw Object.assign(new Error(`ARI call failed: ${msg}`), { code: 'ARI_ORIGINATE_FAILED' });
    }
  }

  /**
   * Hang up an active channel
   */
  async hangupChannel(channelId, reason = 'normal') {
    if (!this.isConfigured) return;
    try {
      await axios.delete(`${this.baseUrl}/channels/${channelId}`, {
        params: { reason },
        headers: { Authorization: this.authHeader },
        timeout: 5000,
      });
      this.activeChannels.delete(channelId);
      logger.info(`Channel ${channelId} hung up`);
    } catch (err) {
      logger.warn(`Failed to hang up channel ${channelId}: ${err.message}`);
    }
  }

  /**
   * Play audio file or sound URL to channel
   */
  async playAudioToChannel(channelId, mediaUri) {
    if (!this.isConfigured) return;
    try {
      const res = await axios.post(
        `${this.baseUrl}/channels/${channelId}/play`,
        null,
        {
          params: { media: mediaUri },
          headers: { Authorization: this.authHeader },
        }
      );
      return res.data;
    } catch (err) {
      logger.error(`Failed to play audio on channel ${channelId}: ${err.message}`);
      throw err;
    }
  }
}

export const ariService = new AriService();
