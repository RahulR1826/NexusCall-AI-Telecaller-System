export const validate = (schema) => (req, res, next) => {
  const errors = [];
  for (const [field, rule] of Object.entries(schema)) {
    if (rule.required && !req.body[field]) {
      errors.push(`${field} is required`);
    }
  }
  if (errors.length) return res.status(400).json({ error: errors.join(', ') });
  next();
};
