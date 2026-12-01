const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { adminOfferQuerySchema, counterOfferSchema } = require('../validators/offer.validator');
const { createProductSchema, updateProductSchema } = require('../validators/adminProduct.validator');
const controller = require('../controllers/offer.controller');
const productController = require('../controllers/adminProduct.controller');

const router = express.Router();

// Every admin route requires a logged-in admin
router.use(requireAuth, requireRole('admin'));

router.get('/offers', validate(adminOfferQuerySchema, 'query'), controller.adminList);
router.post('/offers/:offerId/accept', controller.adminAccept);
router.post('/offers/:offerId/reject', controller.adminReject);
router.post('/offers/:offerId/counter', validate(counterOfferSchema), controller.adminCounter);

router.get('/products', productController.adminList);
router.post('/products', validate(createProductSchema), productController.adminCreate);
router.patch('/products/:productId', validate(updateProductSchema), productController.adminUpdate);

module.exports = router;