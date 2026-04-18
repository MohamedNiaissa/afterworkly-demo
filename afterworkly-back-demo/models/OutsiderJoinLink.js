const mongoose = require('mongoose');
const { Schema } = mongoose;

const outsiderJoinLinkSchema = new Schema({
    eventId: {
        type: Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    token: {
        type: String,
        required: true,
        unique: true
    },
    expiresAt: {
        type: Date,
        required: true
    },
    isUsed: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    maxUses: {
        type: Number,
        default: 1
    },
    currentUses: {
        type: Number,
        default: 0
    }
});

// Index pour des queries plus rapide
outsiderJoinLinkSchema.index({ token: 1 });
outsiderJoinLinkSchema.index({ eventId: 1 });
outsiderJoinLinkSchema.index({ expiresAt: 1 });

// method pour check si le lien est valide (elle est appelé dans le controller pour check)
outsiderJoinLinkSchema.methods.isValid = function() {
    return !this.isUsed &&
           this.currentUses < this.maxUses &&
           this.expiresAt > new Date();
};

const OutsiderJoinLink = mongoose.model('OutsiderJoinLink', outsiderJoinLinkSchema);

module.exports = OutsiderJoinLink;
