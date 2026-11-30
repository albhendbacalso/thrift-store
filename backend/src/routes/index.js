const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/products', require('./product.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/checkout', require('./checkout.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/', require('./offer.routes'));
router.use('/ai', require('./ai.routes'));

module.exports = router;