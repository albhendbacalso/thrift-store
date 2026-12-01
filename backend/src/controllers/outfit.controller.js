const { buildOutfit, STYLES } = require('../services/outfit.service');

// Only the style names in STYLES are accepted. Anything else is rejected.
async function createOutfit(req, res, next) {
  try {
    const style = typeof req.body?.style === 'string' ? req.body.style : '';

    if (!Object.prototype.hasOwnProperty.call(STYLES, style)) {
      return res.status(422).json({
        success: false,
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Request validation failed',
          details: [
            {
              field: 'style',
              message: `Style must be one of: ${Object.keys(STYLES).join(', ')}`,
            },
          ],
        },
        requestId: req.id ?? crypto.randomUUID(),
      });
    }

    const outfit = await buildOutfit(style);

    res.json({
      success: true,
      data: outfit,
      meta: { mode: outfit.mode, aiStatus: outfit.aiStatus },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createOutfit };