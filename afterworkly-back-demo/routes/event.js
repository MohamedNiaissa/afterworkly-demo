const express = require('express');
const eventCtrl = require('../controllers/event');
const auth = require('../middleware/auth');
const upload = require('../middleware/multer-config');
const { validationResult } = require('express-validator');
const { body } = require('express-validator');
const { validateCreateEvent } = require('../validators/eventValidator');

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

/**
 * @swagger
 * /events:
 *   get:
 *     summary: Get a list of events with pagination (public and private based on access)
 *     tags: [Events]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: The page number to retrieve
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: The number of events per page
 *     responses:
 *       200:
 *         description: A list of events
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Event'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/', auth, eventCtrl.getEvents);

/**
 * @swagger
 * /events:
 *   post:
 *     summary: Create a new event
 *     tags: [Events]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               time:
 *                 type: string
 *                 pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$'
 *               deadline:
 *                 type: string
 *                 format: date-time
 *                 description: Optional deadline for joining the event
 *               location:
 *                 type: string
 *               color:
 *                 type: string
 *                 pattern: '^#[0-9A-Fa-f]{6}$'
 *               image:
 *                 type: binary
 *               isPublic:
 *                 type: boolean
 *                 description: Whether the event is public or private
 *               description:
 *                 type: string
 *               code:
 *                 type: string
 *     responses:
 *       201:
 *         description: Event created successfully
 *       400:
 *         description: Bad request - validation errors
 */
router.post(
  '/',
  auth,
  upload.single('image'),
  validateCreateEvent,
  eventCtrl.createEvent
);

/**
 * @swagger
 * /events/{id}:
 *   put:
 *     summary: Update an existing event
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
 *             $ref: '#/components/schemas/Event'
 *     responses:
 *       200:
 *         description: Event updated successfully
 *       404:
 *         description: Event not found
 *       400:
 *         description: Bad request
 */
router.put('/:id', auth, upload.single('image'), eventCtrl.updateEvent);

/**
 * @swagger
 * /events/{id}/participants:
 *   post:
 *     summary: Join or leave an event as a participant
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
 *             required:
 *               - userId
 *               - isJoining
 *             properties:
 *               userId:
 *                 type: string
 *                 description: The ID of the user who is joining or leaving
 *               isJoining:
 *                 type: boolean
 *                 description: Set to `true` to join the event, `false` to leave
 *     responses:
 *       200:
 *         description: Participation status updated successfully
 *       400:
 *         description: Bad request (e.g. already joined, creator cannot join)
 *       404:
 *         description: Event not found
 */
router.post('/:id/participants', auth, eventCtrl.toggleParticipantStatus);

/**
 * @swagger
 * /events/{id}:
 *   get:
 *     summary: Get an event by its ID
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
 *         description: Event retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Event'
 *       404:
 *         description: Event not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', auth, eventCtrl.getEventById);

/**
 * @swagger
 * /events/{id}:
 *   delete:
 *     summary: Delete an event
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
 *         description: Event deleted successfully
 *       403:
 *         description: Unauthorized to delete this event
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.delete('/:id', auth, eventCtrl.deleteEvent);

/**
 * @swagger
 * /api/user-events:
 *   get:
 *     summary: Récupère les événements liés à un utilisateur
 *     description: Retourne les événements créés par l'utilisateur ou auxquels il participe.
 *     tags:
 *       - Événements
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des événements liés à l'utilisateur.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 createdEvents:
 *                   type: array
 *                   description: Événements créés par l'utilisateur.
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *                 participatingEvents:
 *                   type: array
 *                   description: Événements auxquels l'utilisateur participe.
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *                 uniqueEvents:
 *                   type: array
 *                   description: Liste combinée des événements uniques liés à l'utilisateur.
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       401:
 *         description: Utilisateur non authentifié.
 *       500:
 *         description: Erreur serveur.
 */
router.get('/user-events', auth, eventCtrl.getUserEvents);

/**
 * @swagger
 * /events/{id}/remove-participant:
 *   post:
 *     summary: Remove a participant from an event (creator only)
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
 *               userId:
 *                 type: string
 *                 description: The user ID (for members)
 *               username:
 *                 type: string
 *                 description: The username (for outsiders)
 *               type:
 *                 type: string
 *                 enum: [member, outsider]
 *                 description: The type of participant to remove
 *     responses:
 *       200:
 *         description: Participant removed successfully
 *       400:
 *         description: Bad request
 *       403:
 *         description: Unauthorized - only creator can remove participants
 *       404:
 *         description: Event or participant not found
 */
router.post('/:id/remove-participant', auth, eventCtrl.removeParticipant);

module.exports = router;
