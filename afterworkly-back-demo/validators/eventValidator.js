const { body, validationResult } = require('express-validator');

const validateCreateEvent = [
  body('title')
    .notEmpty().withMessage('Le titre est requis.')
    .isLength({ min: 3, max: 100 }).withMessage('Le titre doit contenir entre 3 et 100 caractères.'),

  body('date')
    .isISO8601().withMessage('La date doit être au format ISO8601 (YYYY-MM-DD).')
    .custom((value) => {
      const eventDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (eventDate < today) {
        throw new Error('La date de l\'événement ne peut pas être dans le passé.');
      }
      return true;
    }),

  body('time')
    .notEmpty().withMessage('L\'heure est requise.')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('L\'heure doit être au format HH:MM.'),

  body('deadline')
    .optional()
    .isISO8601().withMessage('La deadline doit être au format ISO8601.')
    .custom((value, { req }) => {
      if (!value) return true;
      
      const deadlineDate = new Date(value);
      const currentDate = new Date();
      const eventDateTime = new Date(`${req.body.date}T${req.body.time}`);
      
      // Deadline cannot be in the past
      if (deadlineDate < currentDate) {
        throw new Error('La deadline ne peut pas être dans le passé.');
      }
      
      // Deadline should be before the event date
      if (deadlineDate > eventDateTime) {
        throw new Error('La deadline doit être avant la date de l\'événement.');
      }
      
      return true;
    }),

  body('location')
    .notEmpty().withMessage('Le lieu est requis.')
    .isLength({ min: 3, max: 200 }).withMessage('Le lieu doit contenir entre 3 et 200 caractères.'),

  body('color')
    .notEmpty().withMessage('La couleur est requise.')
    .isHexColor().withMessage('La couleur doit être un code hexadécimal valide.'),

  body('isPublic')
    .optional()
    .isBoolean().withMessage('isPublic doit être un booléen.'),

  body('description')
    .optional()
    .isLength({ max: 1000 }).withMessage('La description ne peut pas dépasser 1000 caractères.'),

  body('code')
    .notEmpty().withMessage('Le code de l\'événement est requis.')
    .isLength({ min: 4, max: 10 }).withMessage('Le code doit contenir entre 4 et 10 caractères.'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];

module.exports = {
  validateCreateEvent,
}; 