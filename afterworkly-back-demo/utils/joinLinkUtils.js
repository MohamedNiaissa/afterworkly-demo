const crypto = require('crypto');

const generateSecureToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

const calculateExpirationDate = (hours = 24) => {
    const date = new Date();
    date.setHours(date.getHours() + hours);
    return date;
};

const validateTokenFormat = (token) => {
    // Validation pour un token format (64 character hex string)
    return /^[a-f0-9]{64}$/.test(token);
};

module.exports = {
    generateSecureToken,
    calculateExpirationDate,
    validateTokenFormat
};
