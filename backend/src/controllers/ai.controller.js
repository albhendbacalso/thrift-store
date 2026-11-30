const aiService = require('../services/ai.service');

async function discover(req, res, next) {
  try {
    const result = await aiService.discover(req.body.query);
    res.status(200).json({
      success: true,
      data: {
        query: req.body.query,
        filters: result.filters,
        results: result.results,
      },
      meta: { mode: result.mode },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { discover };