const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { addToCartSchema } = require('../validators/cart.validator');
const controller = require('../controllers/cart.controller');

const router = express.Router();

router.use(requireAuth);
router.get('/', controller.getCart);
router.post('/items', validate(addToCartSchema), controller.addItem);
router.delete('/items/:productId', controller.removeItem);

module.exports = router;