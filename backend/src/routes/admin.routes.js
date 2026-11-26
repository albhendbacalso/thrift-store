const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { adminOfferQuerySchema, counterOfferSchema } = require('../validators/offer.validator');
const controller = require('../controllers/offer.controller');

const router = express.Router();

// Every admin route requires a logged-in admin
router.use(requireAuth, requireRole('admin'));

router.get('/offers', validate(adminOfferQuerySchema, 'query'), controller.adminList);
router.post('/offers/:offerId/accept', controller.adminAccept);
router.post('/offers/:offerId/reject', controller.adminReject);
router.post('/offers/:offerId/counter', validate(counterOfferSchema), controller.adminCounter);

module.exports = router;