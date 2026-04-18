const Memory = require('../models/Memory');
const { AppError, ErrorMessages, AppException, HttpStatusCodes, logError } = require('../utils/errors');
const { Types } = require('mongoose');
const Event = require('../models/Event');
const { notifyWS } = require('../utils/notification');

// Fonction utilitaire pour notifier les mises à jour de mémoires via WebSocket
const notifyMemoriesUpdate = async (eventId, userId) => {
  const memories = await Memory.find({ eventId }).populate({path: 'issuedBy', select: '_id username'});

  const filteredMemories = memories.filter(memory => {
    const hasText = memory.text !== undefined && memory.text !== null && memory.text !== '';
    const hasImage = memory.image !== undefined && memory.image !== null && memory.image !== '';
    return hasText || hasImage;
  }).map(memory => {
    return {
      _id: memory._id,
      eventId: memory.eventId,
      text: memory.text,
      image: memory.image,
      issuedBy: {
        userId: memory.issuedBy._id,
        username: memory.issuedBy.username
      }
    };
  });

  const event = await Event.findById(eventId);

  await notifyWS(`${process.env.WS_SERVER_URL}/memories`, {
    memories: filteredMemories,
    eventId: eventId,
    userId: userId,
    isPublic: event.isPublic,
    participants: event.participants,
    creator: event.creator
  });
};

exports.createMemory = async (req, res, next) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AppException(AppError.UNAUTHENTICATED, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.UNAUTHENTICATED]);

    const { text, eventId } = req.body;

    if (!eventId) {
      console.log("No eventId found in request body");
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'EventId is required');
    }
    
    if (!Types.ObjectId.isValid(eventId)) {
      console.log("Invalid eventId format:", eventId);
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Valid eventId is required');
    }
    
    const memory = new Memory({
      text: text || null,
      image: req.file ? req.file.location : null,
      eventId: eventId,
      issuedBy: userId
    });

    const savedMemory = await memory.save();

    await notifyMemoriesUpdate(eventId, userId);

    res.status(201).json({ 
      message: 'Memory created successfully!', 
      memory: savedMemory 
    });
  } catch (error) {
    logError('createMemory', error, error.message);
    return next(error);
  }
};

exports.getMemoryById = async (req, res, next) => {
  try {
    const memoryId = req.params.id;
    console.log(req.params);
    
    
    if (!Types.ObjectId.isValid(memoryId)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid memory ID format');
    }
    
    const memory = await Memory.findById(memoryId);

    const filteredDocuments = memory.documents?.filter(doc => 
        doc.text !== undefined && doc.text !== null && doc.text !== '' &&
        doc.image !== undefined && doc.image !== null && doc.image !== ''
      ) || [];

    if (!memory) {
      throw new AppException(AppError.NOT_FOUND, HttpStatusCodes.NOT_FOUND, 'Memory not found');
    }
    
    res.status(200).json(filteredDocuments);
  } catch (error) {
    logError('getMemoryById', error, error.message);
    return next(error);
  }
};

exports.updateMemory = async (req, res, next) => {
  try {
    const memoryId = req.params.id;
    const userId = req.auth?.userId;
    
    if (!userId) throw new AppException(AppError.UNAUTHENTICATED, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.UNAUTHENTICATED]);
    
    if (!Types.ObjectId.isValid(memoryId)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid memory ID format');
    }
    
    const memory = await Memory.findById(memoryId);
    
    if (!memory) {
      throw new AppException(AppError.NOT_FOUND, HttpStatusCodes.NOT_FOUND, 'Memory not found');
    }
    
    if (!memory.issuedBy.equals(userId)) {
      throw new AppException(AppError.UNAUTHORIZED, HttpStatusCodes.FORBIDDEN, 'You are not authorized to update this memory');
    }
    
    const updateData = {
      text: req.body.text !== undefined ? req.body.text : memory.text
    };
    
    // Mise à jour de l'eventId si fourni et valide
    if (req.body.eventId !== undefined) {
      if (!Types.ObjectId.isValid(req.body.eventId)) {
        throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid eventId format');
      }
      updateData.eventId = req.body.eventId;
    }
    
    if (req.file) {
      updateData.image = req.file.location;
    }
    
    const updatedMemory = await Memory.findByIdAndUpdate(
      memoryId,
      updateData,
      { new: true }
    );

    await notifyMemoriesUpdate(updatedMemory.eventId, userId);
    
    res.status(200).json({ 
      message: 'Memory updated successfully', 
      memory: updatedMemory 
    });
  } catch (error) {
    logError('updateMemory', error, error.message);
    return next(error);
  }
};

exports.addMemoryWithId = async (req, res, next) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AppException(AppError.UNAUTHENTICATED, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.UNAUTHENTICATED]);

    const { text, memoryId, eventId } = req.body;
    
    if (!memoryId || !Types.ObjectId.isValid(memoryId)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid or missing memory ID');
    }
    
    if (!eventId || !Types.ObjectId.isValid(eventId)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Valid eventId is required');
    }
    
    // Vérifie si une memory avec cet ID existe déjà
    const existingMemory = await Memory.findById(memoryId);
    if (existingMemory) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Memory with this ID already exists');
    }
    
    const memory = new Memory({
      _id: memoryId,
      text: text || null,
      image: req.file ? req.file.location : null,
      eventId: eventId,
      issuedBy: userId
    });

    const savedMemory = await memory.save();
    
    res.status(201).json({ 
      message: 'Memory created successfully!', 
      memory: savedMemory 
    });
  } catch (error) {
    logError('addMemoryWithId', error, error.message);
    return next(error);
  }
};

exports.getMemoriesByEventId = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    
    if (!Types.ObjectId.isValid(eventId)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid event ID format');
    }
    
    const memories = await Memory.find({ eventId }).populate({path: 'issuedBy', select: '_id username'});

    const memoriesWithContent = memories.filter(memory => {
      const hasText = memory.text !== undefined && memory.text !== null && memory.text !== '';
      const hasImage = memory.image !== undefined && memory.image !== null && memory.image !== '';
      return hasText || hasImage;
    });
    
    
    const transformedMemories = memoriesWithContent.map(memory => {
      
      const filteredMemory = {
        _id: memory._id,
        eventId: memory.eventId,
        issuedBy: {
          userId: memory.issuedBy._id,
          username: memory.issuedBy.username
        }
      };
      
      
      if (memory.text !== undefined && memory.text !== null && memory.text !== '') {
        filteredMemory.text = memory.text;
      }
      
      
      if (memory.image !== undefined && memory.image !== null && memory.image !== '') {
        filteredMemory.image = memory.image;
      }
      
      return filteredMemory;
    });
    
    res.status(200).json(transformedMemories);
  } catch (error) {
    logError('getMemoriesByEventId', error, error.message);
    return next(error);
  }
};

exports.deleteMemory = async (req, res, next) => {
  try {
    const memoryId = req.params.id;
    const userId = req.auth?.userId;
    
    if (!userId) throw new AppException(AppError.UNAUTHENTICATED, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.UNAUTHENTICATED]);

    if (!Types.ObjectId.isValid(memoryId)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid memory ID format');
    }

    const memory = await Memory.findById(memoryId);
    if (!memory) {
      throw new AppException(AppError.NOT_FOUND, HttpStatusCodes.NOT_FOUND, 'Memory not found');
    }
    
    if (!memory.issuedBy.equals(userId)) {
      throw new AppException(AppError.UNAUTHORIZED, HttpStatusCodes.FORBIDDEN, 'You are not authorized to delete this memory');
    }

    // Récupérer l'eventId avant la suppression pour la notification WebSocket
    const eventId = memory.eventId;

    await Memory.findByIdAndDelete(memoryId);

    await notifyMemoriesUpdate(eventId, userId);

    res.status(200).json({ message: 'Memory deleted successfully' });
    
  } catch (error) {
    logError('deleteMemory', error, error.message);
    return next(error);
  }
}; 