const express = require('express');
const eventCtrl = require('../controllers/event');
const { validationResult } = require('express-validator');
const { body } = require('express-validator');

const router = express.Router();

const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

router.post('/', eventCtrl.testNotify);

router.put('/', eventCtrl.editEvent);

router.post('/participants', eventCtrl.joinOrLeaveParticipant)

router.post('/list', eventCtrl.eventCreatedOrDeleted)

router.put('/outsider/join', eventCtrl.joinOutsider)

router.put('/outsider/quit', eventCtrl.quitOutsider)

router.delete('/', eventCtrl.deleteEvent)

module.exports = router;
