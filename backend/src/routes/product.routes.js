const express = require('express');
const { validate } = require('../middleware/validate');
const { listProductsQuerySchema } = require('../validators/product.validator');
const controller = require('../controllers/product.controller');

const router = express.Router();

router.get('/', validate(listProductsQuerySchema, 'query'), controller.list);
router.get('/:id', controller.getById);

module.exports = router;