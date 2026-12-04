const COLORS = { INFO: '\x1b[36m', WARN: '\x1b[33m', ERROR: '\x1b[31m', RESET: '\x1b[0m' };

function ts() { return new Date().toISOString().replace('T', ' ').substring(0, 19); }

export const logger = {
  info:  (...a) => console.log(`${COLORS.INFO}[${ts()}] INFO${COLORS.RESET}`, ...a),
  warn:  (...a) => console.warn(`${COLORS.WARN}[${ts()}] WARN${COLORS.RESET}`, ...a),
  error: (...a) => console.error(`${COLORS.ERROR}[${ts()}] ERROR${COLORS.RESET}`, ...a),
};
