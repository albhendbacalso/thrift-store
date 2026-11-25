const authService = require('../services/auth.service');

// Catches errors from async functions and passes them to the error handler
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const register = wrap(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  res.status(201).json({ success: true, data: { user, token }, meta: {} });
});

const login = wrap(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.status(200).json({ success: true, data: { user, token }, meta: {} });
});

const me = wrap(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  res.status(200).json({ success: true, data: { user }, meta: {} });
});

module.exports = { register, login, me };