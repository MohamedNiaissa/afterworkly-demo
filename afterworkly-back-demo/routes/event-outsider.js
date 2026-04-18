const express = require('express');
const router = express.Router();
const { getEventByIdFromOutsider, addOutsiderParticipation, quitEvent, generateJoinLink, validateJoinLink, useJoinLink, sendInvitation } = require('../controllers/event-outsider');
const { joinLinkLimiter } = require('../middleware/rateLimiter');
const upload = require('../middleware/multer-config');
const authMiddleware = require('../middleware/auth');

/**
 * @swagger
 * /events/outsider/{id}:
 *   get:
 *     summary: Get event details for outsiders
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     responses:
 *       200:
 *         description: Event details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 event:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                     title:
 *                       type: string
 *                     participants:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           username:
 *                             type: string
 *                           photo:
 *                             type: string
 *                           type:
 *                             type: string
 *                           status:
 *                             type: string
 *       404:
 *         description: Event not found
 */
router.get('/:id', getEventByIdFromOutsider);

/**
 * @swagger
 * /events/outsider/{id}/toggle-participation:
 *   post:
 *     summary: Add outsider participation to an event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 required: true
 *                 description: Username of the outsider
 *               photo:
 *                 type: string
 *                 format: binary
 *                 description: Profile photo (optional)
 *     responses:
 *       200:
 *         description: Outsider added successfully
 *       400:
 *         description: Bad request (username already taken)
 *       404:
 *         description: Event not found
 */
router.post('/:id/toggle-participation', upload.single('photo'), addOutsiderParticipation);

/**
 * @swagger
 * /events/outsider/{id}/quit:
 *   post:
 *     summary: Remove outsider from an event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *                 required: true
 *                 description: Username of the outsider to remove
 *     responses:
 *       200:
 *         description: Outsider removed successfully
 *       404:
 *         description: Event not found or outsider not participating
 */
router.post("/:id/quit", quitEvent);

/**
 * @swagger
 * /events/outsider/{eventId}/join-link:
 *   post:
 *     summary: Generate a join link for an event
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     responses:
 *       201:
 *         description: Join link generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 link:
 *                   type: string
 *                 expiresAt:
 *                   type: string
 *                   format: date-time
 *       404:
 *         description: Event not found
 */
router.post('/:eventId/join-link', generateJoinLink);

/**
 * @swagger
 * /events/outsider/{eventId}/join-link/validate:
 *   get:
 *     summary: Validate a join link
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *       - in: query
 *         name: token
 *         schema:
 *           type: string
 *         required: true
 *         description: The join link token
 *     responses:
 *       200:
 *         description: Link is valid
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 valid:
 *                   type: boolean
 *       400:
 *         description: Invalid token format
 *       404:
 *         description: Link not found
 */
router.get('/:eventId/join-link/validate', validateJoinLink);

/**
 * @swagger
 * /events/outsider/{eventId}/join-link/use:
 *   post:
 *     summary: Use a join link
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               token:
 *                 type: string
 *                 required: true
 *                 description: The join link token
 *     responses:
 *       200:
 *         description: Join link used successfully
 *       400:
 *         description: Invalid token format or link expired
 *       404:
 *         description: Link not found
 */
router.post('/:eventId/join-link/use', useJoinLink);

/**
 * @swagger
 * /events/outsider/{eventId}/invite:
 *   post:
 *     summary: Send an invitation to an outsider
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 required: true
 *                 description: Email address of the recipient
 *               name:
 *                 type: string
 *                 description: Name of the recipient (optional)
 *     responses:
 *       200:
 *         description: Invitation sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 joinUrl:
 *                   type: string
 *       400:
 *         description: Invalid email format
 *       404:
 *         description: Event not found
 */
router.post('/:eventId/invite', authMiddleware, sendInvitation);

module.exports = router;
