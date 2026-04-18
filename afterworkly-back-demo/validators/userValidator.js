const { body, validationResult } = require('express-validator');

const validateSignup = [
  body('username')
    .notEmpty().withMessage('Le nom d’utilisateur est requis.')
    .isLength({ min: 3 }).withMessage('Le nom d’utilisateur doit contenir au moins 2 caractères.'),

  body('email')
    .isEmail().withMessage('L\'email doit être valide.')
    .normalizeEmail(),

  body('password')
    .isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères.'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];


const validateLogin = [
  body('mail')
    .notEmpty().withMessage('L’email est requis.')
    .isEmail().withMessage('L’email doit être valide.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Le mot de passe est requis.')
    .isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères.'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  },
];


module.exports = {
  validateSignup,
  validateLogin
};
