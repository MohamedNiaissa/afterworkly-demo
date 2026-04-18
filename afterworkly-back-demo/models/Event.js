const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  userId: { type: mongoose.Types.ObjectId , ref: 'User' },
  outsiderId: { type: String, required: false },
  status: { type: String, enum: ['confirmed', 'pending'], default: 'pending' },
  type: { type: String, enum: ['member', 'outsider'], default: 'member' },
  username: { type: String, required: false },
  photo: { type: String, required: false },
}, { _id: false });

const eventSchema = mongoose.Schema({
  title: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  deadline: { type: String, required: false },
  location: { type: String, required: true },
  color: { type: String, required: true },
  image: { type: String, required: false },
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isPublic: { type: Boolean, default: true }, // Nouveau champ pour public/privé
  participants: [participantSchema],
  description: { type: String, required: false },
  code: {type: String, required: true}
  },
    { versionKey: false }, // { timestamps: true })
);



// Ajout d'index pour optimiser les requêtes
eventSchema.index({ creator: 1 });
eventSchema.index({ date: 1 });
eventSchema.index({ deadline: 1 });
eventSchema.index({ isPublic: 1 });

module.exports = mongoose.model('Event', eventSchema);
