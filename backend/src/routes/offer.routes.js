const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createOfferSchema } = require('../validators/offer.validator');
const controller = require('../controllers/offer.controller');

const router = express.Router();

router.post('/products/:productId/offers', requireAuth, validate(createOfferSchema), controller.create);
router.get('/offers/mine', requireAuth, controller.listMine);
router.post('/offers/:offerId/accept-counter', requireAuth, controller.acceptCounter);

module.exports = router;