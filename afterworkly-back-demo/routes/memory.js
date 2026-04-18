const express = require('express');
const memoryCtrl = require('../controllers/memory');
const auth = require('../middleware/auth');
const upload = require('../middleware/multer-config');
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

/**
 * @swagger
 * /memories:
 *   post:
 *     summary: Create a new memory
 *     tags: [Memories]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - eventId
 *             properties:
 *               text:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               eventId:
 *                 type: string
 *                 description: ID of the event this memory belongs to
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - eventId
 *             properties:
 *               text:
 *                 type: string
 *               eventId:
 *                 type: string
 *                 description: ID of the event this memory belongs to
 *     responses:
 *       201:
 *         description: Memory created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/',
  auth,
  upload.single('image'),
  memoryCtrl.createMemory
);

/**
 * @swagger
 * /memories/{id}:
 *   get:
 *     summary: Get a memory by its ID
 *     tags: [Memories]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The memory ID
 *     responses:
 *       200:
 *         description: Memory retrieved successfully
 *       404:
 *         description: Memory not found
 *       400:
 *         description: Bad request
 */
router.get('/:id', auth, memoryCtrl.getMemoryById);

/**
 * @swagger
 * /memories/{id}:
 *   put:
 *     summary: Update an existing memory
 *     tags: [Memories]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The memory ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               eventId:
 *                 type: string
 *                 description: ID of the event this memory belongs to
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *               eventId:
 *                 type: string
 *                 description: ID of the event this memory belongs to
 *     responses:
 *       200:
 *         description: Memory updated successfully
 *       404:
 *         description: Memory not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.put('/:id', auth, upload.single('image'), memoryCtrl.updateMemory);

/**
 * @swagger
 * /memories/with-id:
 *   post:
 *     summary: Create a memory with a specific ID
 *     tags: [Memories]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - memoryId
 *               - eventId
 *             properties:
 *               text:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               memoryId:
 *                 type: string
 *                 description: Specific ID for the memory
 *               eventId:
 *                 type: string
 *                 description: ID of the event this memory belongs to
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - memoryId
 *               - eventId
 *             properties:
 *               text:
 *                 type: string
 *               memoryId:
 *                 type: string
 *                 description: Specific ID for the memory
 *               eventId:
 *                 type: string
 *                 description: ID of the event this memory belongs to
 *     responses:
 *       201:
 *         description: Memory created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/with-id',
  auth,
  upload.single('image'),
  memoryCtrl.addMemoryWithId
);

/**
 * @swagger
 * /memories/event/{eventId}:
 *   get:
 *     summary: Get all memories for a specific event
 *     tags: [Memories]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         schema:
 *           type: string
 *         required: true
 *         description: The event ID
 *     responses:
 *       200:
 *         description: Memories retrieved successfully
 *       404:
 *         description: Event not found
 *       400:
 *         description: Bad request
 */
router.get('/event/:eventId', auth, memoryCtrl.getMemoriesByEventId);

/**
 * @swagger
 * /memories/{id}:
 *   delete:
 *     summary: Delete a memory by its ID
 *     tags: [Memories]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The memory ID 
 *     responses:
 *       200:
 *         description: Memory deleted successfully
 *       404:
 *         description: Memory not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.delete('/:id', auth, memoryCtrl.deleteMemory);

module.exports = router;