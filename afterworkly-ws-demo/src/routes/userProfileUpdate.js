const express = require('express');
const userProfileUpdateCtrl = require('../controllers/userProfileUpdate');

const router = express.Router();

router.post('/', userProfileUpdateCtrl.updateUserProfile);

module.exports = router;