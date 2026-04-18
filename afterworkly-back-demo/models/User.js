const mongoose = require('mongoose');
const uniqueValidator = require('mongoose-unique-validator');

const userSchema = mongoose.Schema(
    {
        username: { type: String, required: true, unique: true },
        keycloak_id: { type: String, required: true },
        first_name: { type: String, required: true },
        last_name: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        roles: { type: [String], default: [] },
        photo: { type: String, default: process.env.DEFAULT_PROFILE_PHOTO_URL },
        banner: { type: String, default: process.env.DEFAULT_BANNER_URL },
        bio: { type: String, default: '' },
        availability: { type: [String], default: [] }, // Jours de disponibilité
        preferences: { type: [{
                label: { type: String, required: true },
                value: { type: String, required: true },
            },], default: [] }, // Préférences alimentaires
        notifications: { type: Boolean, default: true }, // Notifications activées/désactivées
    },
    { versionKey: false } //  versionKey: false retire la propriété __v du document,
);


/*userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password; // Supprime le mot de passe des réponses
    return ret;
  }
});*/

userSchema.plugin(uniqueValidator);

module.exports = mongoose.model('User', userSchema);
