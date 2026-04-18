const mongoose = require('mongoose');

const userId = new mongoose.Types.ObjectId();
const eventId = new mongoose.Types.ObjectId();

const mockUser = {
  _id: userId,
  username: 'JohnDoe',
  email: 'john@example.com',
  keycloak_id: 'kc-123',
};

const mockEvent = {
  _id: eventId,
  title: 'Afterwork test',
  date: '2025-04-10',
  time: '18:00',
  location: 'Paris',
  color: '#ff0000',
  creator: new mongoose.Types.ObjectId(), 
  participants: [],
  isPublic: true
};

const mockToken = 'Bearer fake.jwt.token';
const eventIdString = eventId.toString();

module.exports = {
  mockUser,
  mockEvent,
  mockToken,
  eventIdString,
};
