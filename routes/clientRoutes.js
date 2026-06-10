const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');

// Views
router.get('/', clientController.getConfigurator);

// API
router.get('/api/client/data', clientController.getRoomsWithProducts);
router.post('/api/client/quotations', clientController.saveQuotation);

module.exports = router;
