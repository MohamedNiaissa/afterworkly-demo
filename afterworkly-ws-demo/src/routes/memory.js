const express = require('express');
const memoryCtrl = require('../controllers/memory');

const router = express.Router();

router.post('/', memoryCtrl.createMemory);

module.exports = router;