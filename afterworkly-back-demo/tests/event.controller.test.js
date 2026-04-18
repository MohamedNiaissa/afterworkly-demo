const mockingoose = require('mockingoose');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const eventController = require('../controllers/event');
const httpMocks = require('node-mocks-http');
const { AppException, HttpStatusCodes } = require('../utils/errors');

process.env.NODE_ENV = 'test';

describe('Event Controller - Integration tests', () => {
  afterEach(() => {
    mockingoose.resetAll();
  });

  // Bloc de test : Création d'événement
  describe('createEvent', () => {

    // Test : Création d’un événement avec données valides
    it('should create a new event and return 201 status', async () => {
      const mockUserId = new mongoose.Types.ObjectId();

      // Requête simulée avec utilisateur authentifié et image jointe
      const mockReq = httpMocks.createRequest({
        method: 'POST',
        url: '/events',
        body: {
          title: 'Test Event',
          date: '2099-12-31',
          time: '18:00',
          location: 'Paris',
          color: '#FF5733',
          isPublic: true,
        },
        auth: {
          userId: mockUserId,
        },
        file: {
          location: 'https://example.com/image.jpg',
        },
      });

      const mockRes = httpMocks.createResponse();
      const mockNext = jest.fn();

      // Événement simulé retourné par la base
      const mockEvent = {
        ...mockReq.body,
        _id: 'some-event-id',
        creator: mockUserId,
        image: 'https://example.com/image.jpg',
      };

      mockingoose(Event).toReturn(mockEvent, 'save');

      await eventController.createEvent(mockReq, mockRes, mockNext);

      // Vérifications de la réponse
      expect(mockRes.statusCode).toBe(201);
      const data = mockRes._getJSONData();
      expect(data.message).toBe('Événement créé avec succès !');
      expect(data.event.title).toBe('Test Event');
      expect(data.event.creator.toString()).toEqual(mockUserId.toString());
      expect(mockNext).not.toHaveBeenCalled();
    });

    // Test : Refuser la création d’un événement dans le passé
    it('should not allow creating an event in the past', async () => {
      const mockReq = httpMocks.createRequest({
        method: 'POST',
        url: '/events',
        body: {
          title: 'Past Event',
          date: '2000-01-01',
          time: '10:00',
          location: 'Old City',
          color: '#FF0000',
          isPublic: false,
        },
        auth: {
          userId: 'test-user',
        },
      });

      const mockRes = httpMocks.createResponse();
      const mockNext = jest.fn();

      await eventController.createEvent(mockReq, mockRes, mockNext);

      // Vérifie que l'erreur levée est une AppException avec code 400
      expect(mockNext).toHaveBeenCalled();
      const error = mockNext.mock.calls[0][0];
      expect(error).toBeInstanceOf(AppException);
      expect(error.status).toBe(HttpStatusCodes.BAD_REQUEST);
      expect(error.message).toBe("La date de l'événement ne peut pas être dans le passé.");
    });

    // Test : Utilisateur non authentifié
    it('should return 401 if user is not authenticated', async () => {
      const mockReq = httpMocks.createRequest({
        method: 'POST',
        url: '/events',
        body: {
          title: 'No Auth Event',
          date: '2099-01-01',
          time: '12:00',
          location: 'NoAuthCity',
          color: '#123456',
        },
      });

      const mockRes = httpMocks.createResponse();
      const mockNext = jest.fn();

      await eventController.createEvent(mockReq, mockRes, mockNext);

      // Vérifie que l'erreur est bien liée à l'authentification
      const error = mockNext.mock.calls[0][0];
      expect(error).toBeInstanceOf(AppException);
      expect(error.status).toBe(HttpStatusCodes.UNAUTHORIZED);
      expect(error.message).toBe("Vous devez être authentifié pour accéder à cette ressource.");
    });
  });

  // Bloc de test : Mise à jour d’événement
  describe('updateEvent', () => {

    // Test : Un participant ne peut pas modifier un événement qu’il n’a pas créé
    it('should not allow a participant (non-creator) to update the event', async () => {
      const creatorId = new mongoose.Types.ObjectId();
      const participantId = new mongoose.Types.ObjectId();
      const eventId = new mongoose.Types.ObjectId();

      const mockEvent = {
        _id: eventId,
        creator: creatorId,
        participants: [{ userId: participantId }],
      };

      mockingoose(Event).toReturn(mockEvent, 'findOne');
      mockingoose(Event).toReturn(null, 'findByIdAndUpdate');

      const req = httpMocks.createRequest({
        method: 'PUT',
        url: `/events/${eventId}`,
        params: { id: eventId.toString() },
        auth: { userId: participantId },
        body: {
          title: 'Tentative de mise à jour',
        },
      });

      const res = httpMocks.createResponse();
      const next = jest.fn();

      await eventController.updateEvent(req, res, next);

      expect(next).toHaveBeenCalled();
      const error = next.mock.calls[0][0];
      expect(error).toBeInstanceOf(AppException);
    });
  });

  // Bloc de test : Suppression d’événement
  describe('deleteEvent', () => {

    // Test : Refuser la suppression si l'utilisateur n’est pas le créateur
    it('should not allow non-creator to delete the event', async () => {
      const creatorId = new mongoose.Types.ObjectId();
      const attackerId = new mongoose.Types.ObjectId();
      const eventId = new mongoose.Types.ObjectId();

      const mockEvent = {
        _id: eventId,
        creator: creatorId,
        participants: [],
      };

      mockingoose(Event).toReturn(mockEvent, 'findOne');

      const req = httpMocks.createRequest({
        method: 'DELETE',
        url: `/events/${eventId}`,
        params: { id: eventId.toString() },
        auth: { userId: attackerId },
      });

      const res = httpMocks.createResponse();
      const next = jest.fn();

      await eventController.deleteEvent(req, res, next);

      expect(res.statusCode).toBe(403);
      const data = res._getJSONData();
      expect(data.message).toMatch(/autorisé/i);
    });

    // Test : Autoriser la suppression si l'utilisateur est le créateur
    it('should delete the event if the user is the creator', async () => {
      const creatorId = new mongoose.Types.ObjectId();
      const eventId = new mongoose.Types.ObjectId();

      const mockEvent = {
        _id: eventId,
        creator: creatorId,
        participants: [],
        populate: jest.fn().mockResolvedValue(this),
      };

      mockingoose(Event).toReturn(mockEvent, 'findOne');
      mockingoose(Event).toReturn({}, 'findOneAndDelete');

      const req = httpMocks.createRequest({
        method: 'DELETE',
        url: `/events/${eventId}`,
        params: { id: eventId.toString() },
        auth: { userId: creatorId },
      });

      const res = httpMocks.createResponse();
      const next = jest.fn();

      await eventController.deleteEvent(req, res, next);

      expect(res.statusCode).toBe(200);
      const data = res._getJSONData();
      expect(data.message).toMatch(/supprimé avec succès/i);
    });
  });

});
