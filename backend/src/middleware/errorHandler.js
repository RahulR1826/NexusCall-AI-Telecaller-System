export const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  console.error(`[ERROR] ${req.method} ${req.path} →`, err.message);
  res.status(status).json({ error: err.message || 'Internal server error', code });
};
