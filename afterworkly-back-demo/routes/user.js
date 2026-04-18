const express = require('express')
const userCtrl = require('../controllers/user')
const router = express.Router()
const auth = require('../middleware/auth');
const upload = require('../middleware/multer-config');
// const { validateSignup, validateLogin } = require('../validators/userValidator')


const { body } = require('express-validator')

/**
 * @swagger
 * /signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 description: Full name of the user
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 description: Email address of the user
 *                 example: john.doe@example.com
 *               password:
 *                 type: string
 *                 description: Password for the account
 *                 example: password123
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Bad request
 */
router.post('/signup',userCtrl.signup)

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Login a user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 description: Email address of the user
 *                 example: john.doe@example.com
 *               password:
 *                 type: string
 *                 description: Password for the account
 *                 example: password123
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Unauthorized
 */
router.post('/login', userCtrl.login)


router.get('/', userCtrl.getUsers)

/**
 * @swagger
 * /refresh:
 *   post:
 *     summary: Refresh user authentication tokens
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refresh_token
 *             properties:
 *               refresh_token:
 *                 type: string
 *                 description: Refresh token to obtain new access and refresh tokens
 *                 example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHBpcmVkIjoiaGFja2F0YWsuY29tIiwib3JpZ2luYWwiOiJleHBpcmVkQG1haWwuY29tIn0.VkxxLB8GBwMlPdMRhTxIleq7cOZBdxfLjsfZBFflQnE"
 *     responses:
 *       200:
 *         description: New tokens generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 access_token:
 *                   type: string
 *                   description: The new access token
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHBpcmVkIjoiaGFja2F0YWsuY29tIiwib3JpZ2luYWwiOiJleHBpcmVkQG1haWwuY29tIn0.VkxxLB8GBwMlPdMRhTxIleq7cOZBdxfLjsfZBFflQnE"
 *                 refresh_token:
 *                   type: string
 *                   description: The new refresh token
 *                   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHBpcmVkIjoiaGFja2F0YWsuY29tIiwib3JpZ2luYWwiOiJleHBpcmVkQG1haWwuY29tIn0.VkxxLB8GBwMlPdMRhTxIleq7cOZBdxfLjsfZBFflQnE"
 *                 expires_in:
 *                   type: integer
 *                   description: The expiration time of the access token in seconds
 *                   example: 3600
 *       400:
 *         description: Bad request, missing refresh token
 *       401:
 *         description: Unauthorized, invalid refresh token
 *       500:
 *         description: Internal server error
 */
router.post('/refresh', userCtrl.refresh)
/**
 * @swagger
 * /:
 *   get:
 *     summary: Test endpoint
 *     tags: [Test]
 *     responses:
 *       200:
 *         description: Successful response
 *         content:
 *           text/plain:
 *             schema:
 *               type: string
 *               example: test text
 */
router.get('/test', userCtrl.test)


/**
 * @swagger
 * /user/profile:
 *   get:
 *     summary: Récupère le profil utilisateur et ses événements associés.
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil utilisateur récupéré avec succès.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 eventsCreated:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *                 eventsParticipating:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       401:
 *         description: Non authentifié.
 *       500:
 *         description: Erreur serveur.
 */
router.get('/profile', auth, userCtrl.getUserProfile);



/**
 * @swagger
 * /user/profile:
 *   put:
 *     summary: Met à jour le profil utilisateur.
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               bio:
 *                 type: string
 *               photo:
 *                 type: string
 *               availability:
 *                 type: array
 *                 items:
 *                   type: string
 *               preferences:
 *                 type: array
 *                 items:
 *                   type: string
 *               notifications:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Profil utilisateur mis à jour avec succès.
 *       400:
 *         description: Erreur dans les données envoyées.
 *       401:
 *         description: Non authentifié.
 *       500:
 *         description: Erreur serveur.
 */
router.put('/profile', (req, res, next) => {
  next();
}, auth, userCtrl.updateUserProfile);


/**
 * @swagger
 * /user/profile/avatar:
 *   post:
 *     summary: Met à jour l'avatar ou banner utilisateur.
 *     tags: [User]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar:
 *                 type: string
 *                 format: binary
 *                 description: Avatar image file
 *               banner:
 *                 type: string
 *                 format: binary
 *                 description: Banner image file
 *               type:
 *                 type: string
 *                 enum: [photo, banner]
 *                 description: Type of upload (photo for avatar, banner for banner)
 *     responses:
 *       200:
 *         description: Avatar ou banner mis à jour avec succès.
 *       400:
 *         description: Erreur dans les données envoyées.
 *       401:
 *         description: Non authentifié.
 *       500:
 *         description: Erreur serveur.
 */

router.post('/profile/avatar', auth, upload.fields([{ name: 'avatar' }, { name: 'banner' }]), userCtrl.updateAvatar);


module.exports = router;
