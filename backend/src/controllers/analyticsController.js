import { getAnalytics } from '../config/database.js';
import { logger } from '../utils/logger.js';

export const getAnalyticsData = async (req, res, next) => {
  try {
    const data = await getAnalytics();
    res.json(data);
  } catch (err) {
    next(err);
  }
};
