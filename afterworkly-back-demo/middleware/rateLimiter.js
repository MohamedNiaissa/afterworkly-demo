const rateLimit = require('express-rate-limit');

const joinLinkLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 heure
    max: 5, // 5 requêtes par heure
    message: 'Trop de demandes de génération de liens, veuillez réessayer plus tard',
    standardHeaders: true,
    legacyHeaders: false,
    // Skip rate limiting in development
    skip: () => process.env.NODE_ENV === 'development'
});

module.exports = {
    joinLinkLimiter
};
