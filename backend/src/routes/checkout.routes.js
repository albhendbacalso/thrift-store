const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { checkoutSchema } = require('../validators/checkout.validator');
const controller = require('../controllers/checkout.controller');

const router = express.Router();

router.use(requireAuth);
router.post('/', validate(checkoutSchema), controller.create);

module.exports = router;