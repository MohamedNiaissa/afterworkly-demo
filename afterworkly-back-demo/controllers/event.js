const Event = require('../models/Event');
const Memory = require('../models/Memory');
const { AppError, ErrorMessages, AppException, HttpStatusCodes, logError } = require('../utils/errors');
const { ObjectId } = require("mongodb");
const axios = require("axios");
const {Types} = require("mongoose");
const {sendTemplatedEmail, sendTemplatedEmailForOutsiders} = require("../utils/mailer");
const User = require("../models/User");
const { isDeadlinePassed, formatDeadlineForEmail } = require("../utils/deadlineUtils");
const { notifyWS, notifyWSDelete } = require("../utils/notification");

function buildEventFilter(auth) {
  return auth
      ? { $or: [{ isPublic: true }, { creator: auth.userId }, { 'participants.userId': auth.userId }] }
      : { isPublic: true };
}

function formatEvents(events) {
  return events.map(event => {
    const obj = event.toObject ? event.toObject() : event;
    obj.id = obj._id;
    delete obj._id;
    return obj;
  });
}

async function fetchPaginatedEvents({ filter = {}, page = 1, limit = 10, populateFields = 'participants.userId', selectFields = 'name avatar' }) {
  const skip = (page - 1) * limit;
  const events = await Event.find(filter)
      .populate({ path: populateFields, select: selectFields })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);
  return formatEvents(events);
}

exports.createEvent = async (req, res, next) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) throw new AppException(AppError.UNAUTHENTICATED, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.UNAUTHENTICATED]);
    const { title, date, time, deadline, location, color, isPublic, description, participants, code } = req.body;

    if (!title || !date || !time || !location || !color) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Tous les champs obligatoires doivent être remplis.');
    }

    const eventDateTime = new Date(`${date}T${time}`);
    if (eventDateTime < new Date()) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, "La date de l'événement ne peut pas être dans le passé.");
    }


    const deadlineDateTime = new Date(deadline)

    if (deadlineDateTime < new Date()) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, "La date de deadline ne peut pas être dans le passé.");
    }

    const event = new Event({
      title,
      date,
      time,
      deadline,
      location,
      color,
      participants: JSON.parse(participants).map(userId => ({
        userId: new Types.ObjectId(userId),
        status: 'pending',
        type: 'member'
      })),
      image: req.file ? req.file.location : null,
      creator: userId,
      isPublic: isPublic ?? true,
      description: description ?? "",
      code: code
    });

    const savedEvent = await event.save();

    // Notify dashboard
    await notifyWS(`${process.env.WS_SERVER_URL}/events/list`, {
      page: "dashboard",
      userId
    });


    // Notify all-events
    await notifyWS(`${process.env.WS_SERVER_URL}/events/list`, {
      page: "all-events",
      userId
    });

    const createdEvent = await Event.findById(savedEvent._id).populate({
      path: 'participants.userId',
      select: 'email username',
    });

    let creator = await User.findOne({_id: savedEvent.creator });
    const creatorUsername = creator.username

   /* for (const participant of createdEvent.participants) {
      if (participant.userId.email) {
        await sendTemplatedEmail(
            participant.userId.email,
            participant.userId.username,
            'Vous avez été invité à un événement !',
            parseInt(process.env.MAILJET_TEMPLATE_ID_INVITATION_MEMBER),
            {
              name: participant.userId.username,
              eventDeadline: formatDeadlineForEmail(savedEvent.deadline),
              eventName: savedEvent.title,
              date: savedEvent.date,
              time: savedEvent.time,
              location: savedEvent.location,
              creator: creatorUsername,
              eventId: savedEvent._id
            }
        );
      }
    }*/

    res.status(201).json({ message: 'Événement créé avec succès !', event: savedEvent });
  } catch (error) {
      logError('createEvent', error, error.message);
      return next(error);
  }
};

exports.getEvents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const filter = buildEventFilter(req.auth);

    const events = await fetchPaginatedEvents({ filter, page, limit });
    res.status(200).json(events);
  } catch (error) {
    logError('getEvents', error, error.message);
    res.status(500).json({ error: 'Impossible de récupérer les événements.' });
  }
};

exports.getEventById = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.auth?.userId;
    const event = await Event.findById(eventId).populate({
      path: 'participants.userId',
      select: 'username photo bio availability preferences banner',
    });

    if (!event) {
      throw new AppException(AppError.NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
    }

    // Access control
    const isParticipant = event.participants.some(p => p.type === "member" && p?.userId && p?.userId._id.equals(userId));
    if (!isParticipant && !event.creator.equals(userId) && !event.isPublic) {
      throw new AppException(AppError.USER_CANNOT_ACCESS, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.USER_CANNOT_ACCESS]);
    }

    // Transform participants
    const transformedEvent = event.toObject();

    transformedEvent.participants = transformedEvent.participants.map(participant => {
      if (participant.type === "member") {
        return {
          userId: participant.userId._id.toString(),
          bio: participant.userId?.bio || '',
          availability: participant.userId?.availability || [],
          preferences: participant.userId?.preferences || [],
          banner: participant.userId?.banner || '',
          status: participant.status,
          type: participant.type,
          username: participant.userId?.username || '',
          photo: participant.userId?.photo || ''
        }
      } else {
        return {
          status: participant.status,
          type: participant.type,
          username: participant.username,
          photo: participant.photo
        }
      }
    })

    res.status(200).json(transformedEvent);
  } catch (error) {
    logError('getEventById', error, error.message);
    return next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const editedEvent = {
      ...req.body,
      image: req.file?.location || req.body.image || null
    };
    const oldEvent = await Event.findById(req.params.id);
    const updatedEvent = await Event.findByIdAndUpdate(req.params.id, editedEvent, { new: true }).populate('participants.userId');

    if (!updatedEvent) {
      throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
    }

    // Notification via WS
    const eventData = {
      eventId: updatedEvent._id.toString(),
      eventIsPublic: updatedEvent.isPublic ? 'true' : 'false',
      creator: updatedEvent.creator.toString(),
      eventTitle: updatedEvent.title,
      eventDate: updatedEvent.date,
      eventTime: updatedEvent.time,
      eventDeadline: updatedEvent.deadline,
      eventLocation: updatedEvent.location,
      eventDescription: updatedEvent.description,
      eventImage: updatedEvent.image,
      eventColor: updatedEvent.color,
      participants: updatedEvent.participants,
      timestamp: Date.now().toString(),
      redirect: 'false'
    };

    const payload = {
      isPublic: updatedEvent.isPublic,
      isOldEventPublic: oldEvent.isPublic,
      userId: req.auth?.userId,
      eventData
    };

    await notifyWS(`${process.env.WS_SERVER_URL}/events`, payload, 'put');

    res.status(200).json({ message: 'Événement mis à jour avec succès.', updatedEvent });
  } catch (error) {
    logError('updateEvent', error, error.message);
    return next(error);
  }
};

exports.toggleParticipantStatus = async (req, res, next) => {
  try {
    const userId = req.auth.userId;
    const { isJoining, status } = req.body;

    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
    }

    if (new ObjectId(userId).equals(event.creator)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'L\'organisateur est automatiquement inscrit à son propre événement.');
    }

    // Check deadline using utility function
    if (isJoining === true && isDeadlinePassed(event.deadline)) {
      throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'La date limite pour rejoindre cet événement est dépassée.');
    }

    let shouldRedirect = false;

    const participantIndex = event.participants.findIndex(p => p.type === "member" && p?.userId.equals(userId));
    if (isJoining === true) {
      if (participantIndex > -1) throw new Error('Already participating');
      event.participants.push({ userId, status: status || 'confirmed' });
    } else if (isJoining === false) {
      if (participantIndex === -1) throw new Error('Not participating');
      event.participants.splice(participantIndex, 1);
      shouldRedirect = true;
    } else if (status) {
      // Update status only
      if (participantIndex === -1) throw new Error('Not participating');
      event.participants[participantIndex].status = status;
    }

    const updatedEvent = await event.save();
    const populatedEvent = await updatedEvent.populate({
      path: 'participants.userId',
      select: 'username photo bio availability preferences banner',
    });

    const participantsData = {
      eventId: populatedEvent._id.toString(),
      creator: populatedEvent.creator,
      timestamp: Date.now().toString(),
      participants: JSON.stringify(populatedEvent.participants.map(p => (
        p.type === "member" ? {
        userId: p.userId?._id || "",
        username: p.userId.username || "",
        photo: p.userId.photo,
        banner: p.userId.banner || "",
        availability: p.userId.availability || [],
        preferences: p.userId.preferences || [],
        type: p.type,
        status: p.status || ""
      } : {
        outsiderId: p.outsiderId || "",
        username: p.username || "",
        photo: p.photo || "",
        type: p.type,
        status: p.status || ""
      })))
    };

    await notifyWS(`${process.env.WS_SERVER_URL}/events/participants`, {
      isPublic: updatedEvent.isPublic,
      userId,
      participantsData,
    });

    res.status(200).json({ message: 'Statut de participation mis à jour.', updatedEvent: populatedEvent, redirect: shouldRedirect });
  } catch (error) {
    logError('toggleParticipantStatus', error, error.message);
    return next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.auth.userId;

    const event = await Event.findById(eventId).populate({
      path: 'participants.userId',
      select: 'name avatar',
    });
    if (!event) {
      throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
    }
    if (!event.creator.equals(userId)) {
      return res.status(403).json({ message: 'Vous n\'êtes pas autorisé à supprimer cet événement.' });
    }

    await Event.findByIdAndDelete(eventId);

    // Notify WS about deletion
    try {
      await notifyWSDelete(`${process.env.WS_SERVER_URL}/events`, {
        eventId,
        userId,
        redirectMessage: "Le créateur a supprimé l'événement",
        timestamp: Date.now().toString(),
      });
    } catch (e) {
      console.error(e)
    }

    // Notify dashboard and all-events
    const dashboardEvents = await fetchPaginatedEvents({
      filter: buildEventFilter(req.auth),
      page:  1,
      limit: 3
    });
    await notifyWS(`${process.env.WS_SERVER_URL}/events/list`, {
      events: dashboardEvents,
      userId
    });

    const allEvents = await fetchPaginatedEvents({
      page:  1,
      limit: 10
    });
    await notifyWS(`${process.env.WS_SERVER_URL}/events/list`, {
      events: allEvents,
      userId
    });

    res.status(200).json({ message: 'Événement supprimé avec succès.' });
  } catch (error) {
    logError('deleteEvent', error, error.message);
    return next(error);
  }
};

exports.testEmail = async (req, res, next) => {
  await sendTemplatedEmail(
      'mohameddrame907@gmail.com',
      'Mohamed',
      'You have an event update!',
      6976725, // Your Mailjet Template ID
      { name: 'Mohamed', eventName: 'Team Party' }
  );

/*  await sendTemplatedEmail(
      'mohameddrame907@gmail.com',
      'Mohamed receiver',
      {
        name: 'John',
        creator: 'Bob',
        eventName: 'AfterWork Networking',
        //date: 'May 20, 2025'
      }
  );*/

  res.status(200)
}

// 7. Get User Events
exports.getUserEvents = async (req, res, next) => {
  try {
    const userId = req.auth.userId;
    if (!userId) {
      throw new AppException(AppError.UNAUTHENTICATED, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.UNAUTHENTICATED]);
    }

    const createdEvents = await Event.find({ creator: userId }).lean();
    const participatingEvents = await Event.find({ 'participants.userId': userId }).lean();

    // Remove duplicates
    const allEvents = [...createdEvents, ...participatingEvents];
    const uniqueEvents = Array.from(new Map(allEvents.map(event => [event._id.toString(), event])).values());

    res.status(200).json({
      createdEvents,
      participatingEvents,
      uniqueEvents,
    });
  } catch (error) {
    logError('getUserEvents', error, error.message);
    return next(error);
  }
};

exports.removeParticipant = async (req, res, next) => {
    try {
        const eventId = req.params.id;
        const userId = req.auth.userId;
        const { userId: participantId, username, type } = req.body; // eq. const participantId = req.body.userId

        // Find the event and verify creator
        const event = await Event.findById(eventId);

        if (!event) {
            throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
        }

        // Verify that the requester is the creator
        if (!event.creator.equals(userId)) {
            throw new AppException(AppError.UNAUTHORIZED, HttpStatusCodes.FORBIDDEN, 'Only the event creator can remove participants');
        }

        let participantIndex;

        if (type === 'member') {
            if (!participantId) {
                throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'User ID is required for member removal');
            }

            participantIndex = event.participants.findIndex(p =>
                p.type === 'member' && p?.userId && p?.userId.equals(participantId)
            );
        } else if (type === 'outsider') {
            if (!username) {
                throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Username is required for outsider removal');
            }
            participantIndex = event.participants.findIndex(p =>
                p.type === 'outsider' && p.username === username
            );
        } else {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid participant type');
        }

        if (participantIndex === -1) {
            throw new AppException(AppError.NOT_FOUND, HttpStatusCodes.NOT_FOUND, 'Participant not found in event');
        }

        const removedParticipant = event.participants[participantIndex];
        // Remove the participant
        event.participants.splice(participantIndex, 1);
        const updatedEvent = await event.save();
        const populatedEvent = await updatedEvent.populate({
          path: 'participants.userId',
          select: 'username photo bio availability preferences banner',
        });

        // Notify WS about participant removal
        const participantsData = {
            eventId: updatedEvent._id.toString(),
            creator: updatedEvent.creator,
            timestamp: Date.now().toString(),
            participants: JSON.stringify(populatedEvent.participants.map(p => ( p.type === "member" ? {
                userId: p.userId?._id || "",
                username: p.username || p.userId?.username,
                photo: p.photo || p.userId?.photo,
                type: p.type,
                banner: p.userId.banner || "",
                availability: p.userId.availability || [],
                preferences: p.userId.preferences || [],
                status: p.status || ""
            } : {
                outsiderId: p.outsiderId || "",
                username: p.username || "",
                photo: p.photo || "",
                type: p.type,
                status: p.status || ""
            })))
        };

        await notifyWS(`${process.env.WS_SERVER_URL}/events/participants`, {
            isPublic: event.isPublic,
            userId,
            participantsData,
            removedUserId: removedParticipant.userId?._id || removedParticipant.outsiderId || ""
        });

        res.status(200).json({
            message: 'Participant removed successfully',
            event: event
        });
    } catch (error) {
        logError('removeParticipant', error, error.message);
        return next(error);
    }
};
